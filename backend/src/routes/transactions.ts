import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction';
import { Account } from '../models/Account';
import logger from '../config/logger';
import { auditMiddleware } from '../middleware/audit';
import { publishMessage } from '../services/messageQueue';
import { notifyBalanceUpdate, notifyNewTransaction } from '../services/websocket';
import { withTransaction } from '../config/database';
import { TransactionService, TransactionData } from '../services/TransactionService';

interface AuthRequest extends Request {
  user?: any;
}

const router = Router();

// Get account transactions
router.get('/account/:accountId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { accountId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    // Verify account belongs to user
    const account = await Account.findOne({
      _id: accountId,
      userId: req.user._id
    });

    if (!account) {
      res.status(404).json({
        extra: null,
        message: 'Account not found',
        messageId: 'transactions.account_not_found',
        statusCode: 404,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    const transactions = await Transaction.find({ accountId })
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await Transaction.countDocuments({ accountId });

    res.json({
      transactions,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    logger.error('Error fetching transactions:', error);
    res.status(500).json({
      extra: null,
      message: 'Internal server error',
      messageId: 'transactions.fetch_error',
      statusCode: 500,
      traceID: req.headers['x-trace-id'] || ''
    });
  }
});

// Create transaction with MongoDB transaction
router.post('/', [
  body('accountId').optional().isMongoId().withMessage('Valid account ID is required for banking transactions'),
  body('type').isIn(['deposit', 'withdraw', 'transfer', 'buy', 'sell']).withMessage('Invalid transaction type'),
  // Only require amount and description for banking transactions
  body('amount').if(body('type').isIn(['deposit', 'withdraw', 'transfer'])).isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('description').if(body('type').isIn(['deposit', 'withdraw', 'transfer'])).trim().isLength({ min: 1, max: 200 }).withMessage('Description is required and must be less than 200 characters'),
  body('targetAccountId').optional().isMongoId().withMessage('Valid target account ID is required for transfers'),
  // Investment transaction fields
  body('asset').optional().trim().isLength({ min: 1, max: 20 }).withMessage('Asset symbol is required for investment transactions'),
  body('quantity').optional().isFloat({ min: 0.01 }).withMessage('Quantity must be greater than 0 for investment transactions'),
  body('price').optional().isFloat({ min: 0.01 }).withMessage('Price must be greater than 0 for investment transactions'),
  body('date').optional().isISO8601().withMessage('Date must be a valid ISO date')
], auditMiddleware('CREATE', 'TRANSACTION'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        extra: errors.array(),
        message: "Validation failed",
        messageId: "transactions.validation_error",
        statusCode: 400,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    const { accountId, type, amount, description, targetAccountId, asset, quantity, price, date } = req.body;

    // Validate investment transaction fields
    if (['buy', 'sell'].includes(type)) {
      if (!asset || !quantity || !price) {
        res.status(400).json({
          extra: null,
          message: "Asset, quantity, and price are required for investment transactions",
          messageId: "transactions.invalid_investment_data",
          statusCode: 400,
          traceID: req.headers['x-trace-id'] || ''
        });
        return;
      }
    }

    // For investment transactions, we don't need accountId validation since they're simpler
    if (['buy', 'sell'].includes(type)) {
      // Create investment transaction
      const transaction = new Transaction({
        type,
        amount: quantity * price, // Calculate total amount
        description: `${type.toUpperCase()} ${quantity} ${asset} @ $${price}`,
        asset,
        quantity,
        price,
        date: date ? new Date(date) : new Date(),
        status: 'completed' // Investment transactions are typically completed immediately
      });

      await transaction.save();

      res.status(201).json(transaction);
      return;
    }

    // Handle banking transactions (existing logic)
    if (!accountId) {
      res.status(400).json({
        extra: null,
        message: "Account ID is required for banking transactions",
        messageId: "transactions.missing_account_id",
        statusCode: 400,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    // Executar operação sem transação (compatível com memória/ambientes sem suporte a transações)
    const session = await mongoose.startSession();
    let result: any;
    try {
      // Verify account ownership
      await TransactionService.verifyAccountOwnership(accountId, req.user._id, session);

      const transactionData: TransactionData = {
        accountId,
        type,
        amount,
        description,
        targetAccountId
      };

      if (type === 'transfer') {
        // Verify ownership of destination account
        await TransactionService.verifyAccountOwnership(targetAccountId!, req.user._id, session);
        
        // Executar transferência
        result = await TransactionService.executeTransfer(transactionData, session, req.user._id);
      } else {
        // Executar transação simples
        result = await TransactionService.executeSimpleTransaction(transactionData, session, req.user._id);
      }
    } finally {
      await session.endSession();
    }

    // Notificações e WebSocket (fora da transação)
    if (type === 'transfer') {
      const { sourceTransaction, targetTransaction, sourceAccount, targetAccount } = result as any;
      
      try {
        await publishMessage('notifications', {
          userId: req.user._id,
          type: 'transfer',
          sourceAccountId: accountId,
          targetAccountId,
          amount
        });
      } catch (e) {
        logger.warn('Failed to publish transfer notification, continuing:', e);
      }

      const io = req.app.get('io');
      if (io) {
        notifyBalanceUpdate(io, req.user._id.toString(), sourceAccount._id.toString(), sourceAccount.balance);
        notifyBalanceUpdate(io, req.user._id.toString(), targetAccount._id.toString(), targetAccount.balance);
        notifyNewTransaction(io, req.user._id.toString(), sourceTransaction);
        notifyNewTransaction(io, req.user._id.toString(), targetTransaction);
      }

      res.status(201).json({
        message: 'Transfer completed successfully',
        sourceTransaction,
        targetTransaction
      });
    } else {
      const { transaction, account } = result as any;
      
      try {
        await publishMessage('notifications', {
          userId: req.user._id,
          type,
          accountId,
          amount
        });
      } catch (e) {
        logger.warn('Failed to publish transaction notification, continuing:', e);
      }

      const io = req.app.get('io');
      if (io) {
        notifyBalanceUpdate(io, req.user._id.toString(), account._id.toString(), account.balance);
        notifyNewTransaction(io, req.user._id.toString(), transaction);
      }

      res.status(201).json({
        message: `${type} completed successfully`,
        transaction
      });
    }

    logger.info('Transaction created with MongoDB transaction:', { 
      transactionId: type === 'transfer' ? 'multiple' : 'single',
      userId: req.user._id,
      type,
      amount 
    });

  } catch (error) {
    logger.error('Error creating transaction:', error);
    
    // Tratar erros específicos
    if (error instanceof Error) {
      if (error.message.includes('Insufficient balance')) {
        res.status(400).json({
          extra: null,
          message: 'Insufficient balance',
          messageId: 'transactions.insufficient_balance',
          statusCode: 400,
          traceID: req.headers['x-trace-id'] || ''
        });
        return;
      }
      if (error.message.includes('Account not found')) {
        res.status(404).json({
          extra: null,
          message: 'Account not found',
          messageId: 'transactions.account_not_found',
          statusCode: 404,
          traceID: req.headers['x-trace-id'] || ''
        });
        return;
      }
    }
    
    res.status(500).json({
      extra: null,
      message: 'Internal server error',
      messageId: 'transactions.internal_error',
      statusCode: 500,
      traceID: req.headers['x-trace-id'] || ''
    });
  }
});

// Get transaction by ID
router.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const transaction = await Transaction.findById(req.params.id);
    
    if (!transaction) {
      res.status(404).json({
        extra: null,
        message: 'Transaction not found',
        messageId: 'transactions.not_found',
        statusCode: 404,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    // Verify account belongs to user (only for banking transactions)
    if (['deposit', 'withdraw', 'transfer'].includes(transaction.type)) {
      const account = await Account.findOne({
        _id: transaction.accountId,
        userId: req.user._id
      });

      if (!account) {
        res.status(404).json({
          extra: null,
          message: 'Transaction not found',
          messageId: 'transactions.not_found',
          statusCode: 404,
          traceID: req.headers['x-trace-id'] || ''
        });
        return;
      }
    }

    res.json(transaction);
  } catch (error) {
    logger.error('Error fetching transaction:', error);
    res.status(500).json({
      extra: null,
      message: 'Internal server error',
      messageId: 'transactions.fetch_error',
      statusCode: 500,
      traceID: req.headers['x-trace-id'] || ''
    });
  }
});

// Get all user transactions
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { type, asset, page = 1, limit = 10 } = req.query;

    // Build query to get all accounts for the user
    const userAccounts = await Account.find({ userId: req.user._id });
    const accountIds = userAccounts.map(account => account._id);

    // Build filter - handle both banking and investment transactions
    const filter: any = {
      $or: [
        // Banking transactions that belong to user accounts
        ...(accountIds.length > 0 ? [{ accountId: { $in: accountIds } }] : []),
        // Investment transactions (buy/sell) - these don't have accountId
        { type: { $in: ['buy', 'sell'] } }
      ]
    };
    
    // If no accounts and no investment transactions, return empty array
    if (accountIds.length === 0) {
      filter.$or = [{ type: { $in: ['buy', 'sell'] } }];
    }
    
    if (type) {
      filter.type = type;
    }
    
    if (asset) {
      filter.asset = asset;
    }

    const transactions = await Transaction.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await Transaction.countDocuments(filter);

    res.json(transactions);
  } catch (error) {
    logger.error('Error fetching transactions:', error);
    res.status(500).json({
      extra: null,
      message: 'Internal server error',
      messageId: 'transactions.fetch_error',
      statusCode: 500,
      traceID: req.headers['x-trace-id'] || ''
    });
  }
});

// Update transaction
router.put('/:id', [
  body('amount').optional().isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('description').optional().trim().isLength({ min: 1, max: 200 }).withMessage('Description must be less than 200 characters'),
  body('quantity').optional().isFloat({ min: 0.01 }).withMessage('Quantity must be greater than 0'),
  body('price').optional().isFloat({ min: 0.01 }).withMessage('Price must be greater than 0')
], auditMiddleware('UPDATE', 'TRANSACTION'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        extra: errors.array(),
        message: 'Validation failed',
        messageId: 'transactions.validation_error',
        statusCode: 400,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    const transaction = await Transaction.findById(req.params.id);
    
    if (!transaction) {
      res.status(404).json({
        extra: null,
        message: 'Transaction not found',
        messageId: 'transactions.not_found',
        statusCode: 404,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    // Verify account belongs to user (only for banking transactions)
    if (['deposit', 'withdraw', 'transfer'].includes(transaction.type)) {
      const account = await Account.findOne({
        _id: transaction.accountId,
        userId: req.user._id
      });

      if (!account) {
        res.status(404).json({
          extra: null,
          message: 'Transaction not found',
          messageId: 'transactions.not_found',
          statusCode: 404,
          traceID: req.headers['x-trace-id'] || ''
        });
        return;
      }
    }

    // Update transaction
    const updateData = req.body;
    Object.assign(transaction, updateData);
    await transaction.save();

    res.json(transaction);
  } catch (error) {
    logger.error('Error updating transaction:', error);
    res.status(500).json({
      extra: null,
      message: 'Internal server error',
      messageId: 'transactions.update_error',
      statusCode: 500,
      traceID: req.headers['x-trace-id'] || ''
    });
  }
});

// Delete transaction
router.delete('/:id', auditMiddleware('DELETE', 'TRANSACTION'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const transaction = await Transaction.findById(req.params.id);
    
    if (!transaction) {
      res.status(404).json({
        extra: null,
        message: 'Transaction not found',
        messageId: 'transactions.not_found',
        statusCode: 404,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    // Verify account belongs to user (only for banking transactions)
    if (['deposit', 'withdraw', 'transfer'].includes(transaction.type)) {
      const account = await Account.findOne({
        _id: transaction.accountId,
        userId: req.user._id
      });

      if (!account) {
        res.status(404).json({
          extra: null,
          message: 'Transaction not found',
          messageId: 'transactions.not_found',
          statusCode: 404,
          traceID: req.headers['x-trace-id'] || ''
        });
        return;
      }
    }

    await Transaction.findByIdAndDelete(req.params.id);

    res.json({ message: 'Transaction deleted successfully' });
  } catch (error) {
    logger.error('Error deleting transaction:', error);
    res.status(500).json({
      extra: null,
      message: 'Internal server error',
      messageId: 'transactions.delete_error',
      statusCode: 500,
      traceID: req.headers['x-trace-id'] || ''
    });
  }
});

export default router; 
