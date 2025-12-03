import { Router, Request, Response, NextFunction } from 'express';
import { body, validationResult } from 'express-validator';
import { Account } from '../models/Account';
import logger from '../config/logger';
import { auditMiddleware } from '../middleware/audit';
import { accountCreateLimiter } from '../utils/rateLimit';

interface AuthRequest extends Request {
  user?: any;
  accountType?: string;
  account?: any;
}

const router = Router();

// Get user accounts
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const accounts = await Account.find({ userId: req.user._id });
    res.json({ accounts });
  } catch (error) {
    logger.error('Error fetching accounts:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Create new account
router.post('/', accountCreateLimiter, [
  body('type').isIn(['checking', 'investment', 'credit']).withMessage('Invalid account type'),
  body('currency').optional().isLength({ min: 3, max: 3 }).withMessage('Currency must be 3 characters'),
  body('creditLimit').optional().isFloat({ min: 0 }).withMessage('Credit limit must be positive'),
  body('balance').optional().isFloat({ min: 0 }).withMessage('Balance must be positive')
], auditMiddleware('CREATE', 'ACCOUNT'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ message: 'Validation failed', errors: errors.array() });
      return;
    }

    const { type, currency = 'BRL', creditLimit, balance = 0 } = req.body;

    // Validate credit limit for credit accounts
    if (type === 'credit' && !creditLimit) {
      res.status(400).json({ message: 'Credit limit is required for credit accounts' });
      return;
    }

    const account = new Account({
      userId: req.user._id,
      type,
      currency,
      balance,
      creditLimit: type === 'credit' ? creditLimit : undefined
    });

    await account.save();

    logger.info('Account created:', { accountId: account._id, userId: req.user._id, type });

    res.status(201).json({
      message: 'Account created successfully',
      account: account
    });
  } catch (error) {
    logger.error('Error creating account:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get account by ID
router.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Validate ObjectId format
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      res.status(400).json({ message: 'Invalid account ID format' });
      return;
    }

    const account = await Account.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!account) {
      res.status(404).json({ message: 'Account not found' });
      return;
    }

    res.json({ 
      message: 'Account retrieved successfully',
      account 
    });
  } catch (error) {
    logger.error('Error fetching account:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Update account
router.put('/:id', 
  // Middleware to fetch account and set req.accountType before validation
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    // Validate ObjectId format
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      res.status(400).json({ message: 'Invalid account ID format' });
      return;
    }
    const account = await Account.findOne({ _id: req.params.id, userId: req.user._id });
    if (!account) {
      res.status(404).json({ message: 'Account not found' });
      return;
    }
    req.accountType = account.type;
    req.account = account;
    next();
    return;
  },
  [
    body('creditLimit').optional().isFloat({ min: 0 }).withMessage('Credit limit must be positive'),
    body('balance').custom((value, { req }) => {
      if (value === undefined) return true;
      if (req.accountType === 'credit') return true;
      if (value < 0) throw new Error('Balance must be positive');
      return true;
    })
  ],
  auditMiddleware('UPDATE', 'ACCOUNT'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.account) {
        res.status(500).json({ message: 'Account context missing in request' });
        return;
      }
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ message: 'Validation failed', errors: errors.array() });
        return;
      }
      if (req.body.balance !== undefined) {
        req.account.balance = req.body.balance;
      }
      if (req.account.type === 'credit' && req.body.creditLimit !== undefined) {
        req.account.creditLimit = req.body.creditLimit;
      }
      await req.account.save();
      logger.info('Account updated:', { accountId: req.account._id, userId: req.user._id });
      res.json({
        message: 'Account updated successfully',
        account: req.account
      });
    } catch (error) {
      logger.error('Error updating account:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  }
);

// Delete account
router.delete('/:id', auditMiddleware('DELETE', 'ACCOUNT'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Validate ObjectId format
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      res.status(400).json({ message: 'Invalid account ID format' });
      return;
    }

    const account = await Account.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!account) {
      res.status(404).json({ message: 'Account not found' });
      return;
    }

    // Check if account has balance
    if (account.balance > 0) {
      res.status(400).json({ message: 'Cannot delete account with positive balance' });
      return;
    }

    await Account.deleteOne({ _id: req.params.id });

    logger.info('Account deleted:', { accountId: req.params.id, userId: req.user._id });

    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    logger.error('Error deleting account:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router; 