import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { ScheduledTransaction } from '../models/ScheduledTransaction';
import { Account } from '../models/Account';
import { Transaction } from '../models/Transaction';
import logger from '../config/logger';
import { auditMiddleware } from '../middleware/audit';
import { publishMessage } from '../services/messageQueue';
import { withTransaction } from '../config/database';
import { TransactionService } from '../services/TransactionService';

interface AuthRequest extends Request {
  user?: any;
}

const router = Router();

// Get scheduled transactions for an account
router.get('/account/:accountId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { accountId } = req.params;
    const { page = 1, limit = 10, executed } = req.query;

    // Verify account belongs to user
    const account = await Account.findOne({
      _id: accountId,
      userId: req.user._id
    });

    if (!account) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }

    const filter: any = { accountId };
    if (executed !== undefined) {
      filter.executed = executed === 'true';
    }

    const scheduledTransactions = await ScheduledTransaction.find(filter)
      .sort({ scheduledDate: 1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await ScheduledTransaction.countDocuments(filter);

    res.json({
      scheduledTransactions,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    logger.error('Error fetching scheduled transactions:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create scheduled transaction with MongoDB transaction
router.post('/', [
  body('accountId').isMongoId().withMessage('Valid account ID is required'),
  body('type').isIn(['deposit', 'withdraw', 'transfer']).withMessage('Invalid transaction type'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('description').trim().isLength({ min: 1, max: 200 }).withMessage('Description is required and must be less than 200 characters'),
  body('scheduledDate').isISO8601().withMessage('Valid scheduled date is required'),
  body('targetAccountId').optional().isMongoId().withMessage('Valid target account ID is required for transfers')
], auditMiddleware('CREATE', 'SCHEDULED_TRANSACTION'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { accountId, type, amount, description, scheduledDate, targetAccountId } = req.body;

    // Verify scheduled date is in the future
    const scheduledDateTime = new Date(scheduledDate);
    if (scheduledDateTime <= new Date()) {
      res.status(400).json({ error: 'Scheduled date must be in the future' });
      return;
    }

    // Executar operação com transação MongoDB
    const scheduledTransaction = await withTransaction(async (session) => {
      // Verify account ownership
      await TransactionService.verifyAccountOwnership(accountId.toString(), req.user._id.toString(), session);

      // Verify ownership of destination account for transfers
      if (type === 'transfer') {
        if (!targetAccountId) {
          throw new Error('Target account ID is required for transfers');
        }
        await TransactionService.verifyAccountOwnership(targetAccountId.toString(), req.user._id.toString(), session);
      }

      // Create scheduled transaction
      const scheduledTx = new ScheduledTransaction({
        accountId,
        type,
        amount,
        description,
        scheduledDate: scheduledDateTime
      });

      // Save with session
      await scheduledTx.save({ session });

      return scheduledTx;
    });

    logger.info('Scheduled transaction created with MongoDB transaction:', { 
      scheduledTransactionId: scheduledTransaction._id,
      userId: req.user._id,
      type,
      amount,
      scheduledDate: scheduledDateTime
    });

    res.status(201).json({
      message: 'Scheduled transaction created successfully',
      scheduledTransaction
    });

  } catch (error) {
    logger.error('Error creating scheduled transaction:', error);
    
    // Handle specific errors
    if (error instanceof Error) {
      if (error.message.includes('Target account ID is required')) {
        res.status(400).json({ error: 'Target account ID is required for transfers' });
        return;
      }
      if (error.message.includes('Account not found')) {
        res.status(404).json({ error: 'Account not found' });
        return;
      }
    }
    
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get scheduled transaction by ID
router.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const scheduledTransaction = await ScheduledTransaction.findById(req.params.id);
    
    if (!scheduledTransaction) {
      res.status(404).json({ error: 'Scheduled transaction not found' });
      return;
    }

    // Verify account belongs to user
    const account = await Account.findOne({
      _id: scheduledTransaction.accountId,
      userId: req.user._id
    });

    if (!account) {
      res.status(404).json({ error: 'Scheduled transaction not found' });
      return;
    }

    res.json(scheduledTransaction);
  } catch (error) {
    logger.error('Error fetching scheduled transaction:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update scheduled transaction with MongoDB transaction
router.put('/:id', [
  body('description').optional().trim().isLength({ min: 1, max: 200 }).withMessage('Description must be less than 200 characters'),
  body('scheduledDate').optional().isISO8601().withMessage('Valid scheduled date is required'),
  body('amount').optional().isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0')
], auditMiddleware('UPDATE', 'SCHEDULED_TRANSACTION'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { description, scheduledDate, amount } = req.body;

    // Execute operation with MongoDB transaction
    const updatedTransaction = await withTransaction(async (session) => {
      const scheduledTransaction = await ScheduledTransaction.findById(req.params.id).session(session);
      
      if (!scheduledTransaction) {
        throw new Error('Scheduled transaction not found');
      }

      // Verify account ownership
      await TransactionService.verifyAccountOwnership(scheduledTransaction.accountId.toString(), req.user._id.toString(), session);

      // Verify it has not been executed yet
      if (scheduledTransaction.executed) {
        throw new Error('Cannot update executed scheduled transaction');
      }

      // Update fields
      if (description) scheduledTransaction.description = description;
      if (amount) scheduledTransaction.amount = amount;
      if (scheduledDate) {
        const newScheduledDate = new Date(scheduledDate);
        if (newScheduledDate <= new Date()) {
          throw new Error('Scheduled date must be in the future');
        }
        scheduledTransaction.scheduledDate = newScheduledDate;
      }

      // Save with session
      await scheduledTransaction.save({ session });

      return scheduledTransaction;
    });

    logger.info('Scheduled transaction updated with MongoDB transaction:', { 
      scheduledTransactionId: updatedTransaction._id,
      userId: req.user._id
    });

    res.json({
      message: 'Scheduled transaction updated successfully',
      scheduledTransaction: updatedTransaction
    });

  } catch (error) {
    logger.error('Error updating scheduled transaction:', error);
    
    // Handle specific errors
    if (error instanceof Error) {
      if (error.message.includes('Scheduled transaction not found')) {
        res.status(404).json({ error: 'Scheduled transaction not found' });
        return;
      }
      if (error.message.includes('Cannot update executed')) {
        res.status(400).json({ error: 'Cannot update executed scheduled transaction' });
        return;
      }
      if (error.message.includes('Scheduled date must be in the future')) {
        res.status(400).json({ error: 'Scheduled date must be in the future' });
        return;
      }
      if (error.message.includes('Account not found')) {
        res.status(404).json({ error: 'Scheduled transaction not found' });
        return;
      }
    }
    
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete scheduled transaction with MongoDB transaction
router.delete('/:id', auditMiddleware('DELETE', 'SCHEDULED_TRANSACTION'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Execute operation with MongoDB transaction
    await withTransaction(async (session) => {
      const scheduledTransaction = await ScheduledTransaction.findById(req.params.id).session(session);
      
      if (!scheduledTransaction) {
        throw new Error('Scheduled transaction not found');
      }

      // Verify account ownership
      await TransactionService.verifyAccountOwnership(scheduledTransaction.accountId.toString(), req.user._id.toString(), session);

      // Verify it has not been executed yet
      if (scheduledTransaction.executed) {
        throw new Error('Cannot delete executed scheduled transaction');
      }

      // Delete with session
      await ScheduledTransaction.findByIdAndDelete(req.params.id).session(session);
    });

    logger.info('Scheduled transaction deleted with MongoDB transaction:', { 
      scheduledTransactionId: req.params.id,
      userId: req.user._id
    });

    res.json({ message: 'Scheduled transaction deleted successfully' });

  } catch (error) {
    logger.error('Error deleting scheduled transaction:', error);
    
    // Handle specific errors
    if (error instanceof Error) {
      if (error.message.includes('Scheduled transaction not found')) {
        res.status(404).json({ error: 'Scheduled transaction not found' });
        return;
      }
      if (error.message.includes('Cannot delete executed')) {
        res.status(400).json({ error: 'Cannot delete executed scheduled transaction' });
        return;
      }
      if (error.message.includes('Account not found')) {
        res.status(404).json({ error: 'Scheduled transaction not found' });
        return;
      }
    }
    
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router; 
