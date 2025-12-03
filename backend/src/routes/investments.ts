import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { Investment } from '../models/Investment';
import { Account } from '../models/Account';
import logger from '../config/logger';
import { auditMiddleware } from '../middleware/audit';

interface AuthRequest extends Request {
  user?: any;
}

const router = Router();

// Get account investments
router.get('/account/:accountId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { accountId } = req.params;

    // Validate ObjectId format
    if (!accountId.match(/^[0-9a-fA-F]{24}$/)) {
      res.status(400).json({ message: 'Invalid account ID format' });
      return;
    }

    // Verify account exists
    const account = await Account.findById(accountId);
    if (!account) {
      res.status(404).json({ message: 'Investment account not found' });
      return;
    }
    // Verify account belongs to user and is investment type
    if (account.userId.toString() !== req.user._id.toString()) {
      res.status(403).json({ message: 'Access denied' });
      return;
    }
    if (account.type !== 'investment') {
      res.status(404).json({ message: 'Investment account not found' });
      return;
    }

    const investments = await Investment.find({ accountId }).sort({ purchaseDate: -1 });

    res.json({ investments });
  } catch (error) {
    logger.error('Error fetching investments:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create investment
router.post('/', [
  body('accountId').isMongoId().withMessage('Valid account ID is required'),
  body('assetType').isIn(['stock', 'cdb', 'fund']).withMessage('Invalid asset type'),
  body('symbol').trim().isLength({ min: 1, max: 20 }).withMessage('Symbol is required and must be less than 20 characters'),
  body('amountInvested').isFloat({ min: 0.01 }).withMessage('Amount invested must be greater than 0'),
  body('quantity').isFloat({ min: 0.01 }).withMessage('Quantity must be greater than 0'),
  body('purchasePrice').isFloat({ min: 0.01 }).withMessage('Purchase price must be greater than 0'),
  body('currentPrice').optional().isFloat({ min: 0 }).withMessage('Current price cannot be negative')
], auditMiddleware('CREATE', 'INVESTMENT'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ message: 'Validation failed', errors: errors.array() });
      return;
    }

    const { accountId, assetType, symbol, amountInvested, quantity, purchasePrice, currentPrice } = req.body;

    // Verify account exists
    const account = await Account.findById(accountId);
    if (!account) {
      res.status(404).json({ message: 'Investment account not found' });
      return;
    }
    // Verify account belongs to user and is investment type
    if (account.userId.toString() !== req.user._id.toString()) {
      res.status(403).json({ message: 'Access denied' });
      return;
    }
    if (account.type !== 'investment') {
      res.status(404).json({ message: 'Investment account not found' });
      return;
    }

    // Check if user has sufficient balance
    if (account.balance < amountInvested) {
      res.status(400).json({ message: 'Insufficient balance for investment' });
      return;
    }

    const investment = new Investment({
      accountId,
      assetType,
      symbol: symbol.toUpperCase(),
      amountInvested,
      quantity,
      purchasePrice,
      currentPrice,
      purchaseDate: new Date()
    });

    await investment.save();

    // Update account balance
    account.balance -= amountInvested;
    await account.save();

    logger.info('Investment created:', { 
      investmentId: investment._id, 
      userId: req.user._id, 
      assetType, 
      symbol, 
      amountInvested 
    });

    res.status(201).json({ 
      message: 'Investment created successfully',
      investment 
    });
  } catch (error) {
    logger.error('Error creating investment:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update investment current price
router.put('/:id', [
  body('currentPrice').isFloat({ min: 0 }).withMessage('Current price must be positive')
], auditMiddleware('UPDATE', 'INVESTMENT'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Validate ObjectId format
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      res.status(400).json({ message: 'Invalid investment ID format' });
      return;
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ message: 'Validation failed', errors: errors.array() });
      return;
    }

    const { currentPrice } = req.body;

    const investment = await Investment.findById(req.params.id);
    if (!investment) {
      res.status(404).json({ message: 'Investment not found' });
      return;
    }

    // Verify account exists
    const account = await Account.findById(investment.accountId);
    if (!account) {
      res.status(404).json({ message: 'Investment account not found' });
      return;
    }
    // Verify account belongs to user
    if (account.userId.toString() !== req.user._id.toString()) {
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    investment.currentPrice = currentPrice;
    await investment.save();

    logger.info('Investment updated:', { 
      investmentId: investment._id, 
      userId: req.user._id, 
      currentPrice 
    });

    res.json({ 
      message: 'Investment updated successfully',
      investment 
    });
  } catch (error) {
    logger.error('Error updating investment:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get investment by ID
router.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Validate ObjectId format
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      res.status(400).json({ message: 'Invalid investment ID format' });
      return;
    }

    const investment = await Investment.findById(req.params.id);
    if (!investment) {
      res.status(404).json({ message: 'Investment not found' });
      return;
    }

    // Verify account exists
    const account = await Account.findById(investment.accountId);
    if (!account) {
      res.status(404).json({ message: 'Investment account not found' });
      return;
    }
    // Verify account belongs to user
    if (account.userId.toString() !== req.user._id.toString()) {
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    res.json({ 
      message: 'Investment retrieved successfully',
      investment 
    });
  } catch (error) {
    logger.error('Error fetching investment:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete investment
router.delete('/:id', auditMiddleware('DELETE', 'INVESTMENT'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Validate ObjectId format
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      res.status(400).json({ message: 'Invalid investment ID format' });
      return;
    }

    const investment = await Investment.findById(req.params.id);
    if (!investment) {
      res.status(404).json({ message: 'Investment not found' });
      return;
    }

    // Verify account exists
    const account = await Account.findById(investment.accountId);
    if (!account) {
      res.status(404).json({ message: 'Investment account not found' });
      return;
    }
    // Verify account belongs to user
    if (account.userId.toString() !== req.user._id.toString()) {
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    // Return investment amount to account balance
    account.balance += investment.amountInvested;
    await account.save();

    await Investment.deleteOne({ _id: req.params.id });

    logger.info('Investment deleted:', { 
      investmentId: req.params.id, 
      userId: req.user._id 
    });

    res.json({ message: 'Investment deleted successfully' });
  } catch (error) {
    logger.error('Error deleting investment:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router; 