import { Router, Request, Response } from 'express';
import { query, validationResult } from 'express-validator';
import mongoose from 'mongoose';
import { Account } from '../models/Account';
import logger from '../config/logger';
import { auditMiddleware } from '../middleware/audit';
import { AggregationService } from '../services/aggregationService';

interface AuthRequest extends Request {
  user?: any;
}

const router = Router();

/**
 * @route GET /api/aggregation/balance/:accountId
 * @desc Calculates the real account balance based on transactions
 * @access Private
 */
router.get('/balance/:accountId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { accountId } = req.params;

    // Verify account belongs to the user
    const account = await Account.findOne({
      _id: accountId,
      userId: req.user._id
    });

    if (!account) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }

    const balanceCalculation = await AggregationService.calculateAccountBalance(
      new mongoose.Types.ObjectId(accountId)
    );

    res.json({
      message: 'Balance calculated successfully',
      data: balanceCalculation
    });
  } catch (error) {
    logger.error('Error calculating balance:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @route GET /api/aggregation/statement/:accountId
 * @desc Generates a detailed account statement
 * @access Private
 */
router.get('/statement/:accountId', [
  query('startDate').isISO8601().withMessage('Start date must be a valid ISO date'),
  query('endDate').isISO8601().withMessage('End date must be a valid ISO date')
], async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { accountId } = req.params;
    const { startDate, endDate } = req.query;

    // Verify account belongs to the user
    const account = await Account.findOne({
      _id: accountId,
      userId: req.user._id
    });

    if (!account) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }

    const statement = await AggregationService.generateAccountStatement(
      new mongoose.Types.ObjectId(accountId),
      new Date(startDate as string),
      new Date(endDate as string)
    );

    res.json({
      message: 'Statement generated successfully',
      data: statement
    });
  } catch (error) {
    logger.error('Error generating statement:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @route GET /api/aggregation/summary
 * @desc Generates financial summary of all user accounts
 * @access Private
 */
router.get('/summary', [
  query('startDate').isISO8601().withMessage('Start date must be a valid ISO date'),
  query('endDate').isISO8601().withMessage('End date must be a valid ISO date')
], async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { startDate, endDate } = req.query;

    const summary = await AggregationService.generateFinancialSummary(
      req.user._id,
      new Date(startDate as string),
      new Date(endDate as string)
    );

    res.json({
      message: 'Financial summary generated successfully',
      data: summary
    });
  } catch (error) {
    logger.error('Error generating financial summary:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @route GET /api/aggregation/statistics/:accountId
 * @desc Calculates transaction statistics by period
 * @access Private
 */
router.get('/statistics/:accountId', [
  query('period').isIn(['day', 'week', 'month', 'year']).withMessage('Period must be day, week, month, or year')
], async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { accountId } = req.params;
    const { period } = req.query;

    // Verify account belongs to the user
    const account = await Account.findOne({
      _id: accountId,
      userId: req.user._id
    });

    if (!account) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }

    const statistics = await AggregationService.getTransactionStatistics(
      new mongoose.Types.ObjectId(accountId),
      period as 'day' | 'week' | 'month' | 'year'
    );

    res.json({
      message: 'Transaction statistics calculated successfully',
      data: {
        accountId,
        period,
        statistics
      }
    });
  } catch (error) {
    logger.error('Error getting transaction statistics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @route GET /api/aggregation/inconsistencies
 * @desc Checks balance inconsistencies across all user accounts
 * @access Private
 */
router.get('/inconsistencies', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const inconsistencies = await AggregationService.checkBalanceInconsistencies(req.user._id);

    res.json({
      message: 'Balance inconsistencies checked successfully',
      data: {
        inconsistencies,
        count: inconsistencies.length,
        hasInconsistencies: inconsistencies.length > 0
      }
    });
  } catch (error) {
    logger.error('Error checking balance inconsistencies:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @route GET /api/aggregation/balance-all
 * @desc Calculates balance for all user accounts
 * @access Private
 */
router.get('/balance-all', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const accounts = await Account.find({ userId: req.user._id });
    const balanceCalculations = [];

    for (const account of accounts) {
      const calculation = await AggregationService.calculateAccountBalance(account._id);
      balanceCalculations.push({
        ...calculation,
        accountType: account.type,
        accountName: `${account.type} account`
      });
    }

    res.json({
      message: 'All account balances calculated successfully',
      data: {
        accounts: balanceCalculations,
        totalAccounts: accounts.length,
        totalCurrentBalance: balanceCalculations.reduce((sum, acc) => sum + acc.currentBalance, 0),
        totalCalculatedBalance: balanceCalculations.reduce((sum, acc) => sum + acc.calculatedBalance, 0)
      }
    });
  } catch (error) {
    logger.error('Error calculating all account balances:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @route GET /api/aggregation/statement-summary/:accountId
 * @desc Gera resumo do extrato (sem transações detalhadas)
 * @access Private
 */
router.get('/statement-summary/:accountId', [
  query('startDate').isISO8601().withMessage('Start date must be a valid ISO date'),
  query('endDate').isISO8601().withMessage('End date must be a valid ISO date')
], async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { accountId } = req.params;
    const { startDate, endDate } = req.query;

    // Verify account belongs to the user
    const account = await Account.findOne({
      _id: accountId,
      userId: req.user._id
    });

    if (!account) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }

    const statement = await AggregationService.generateAccountStatement(
      new mongoose.Types.ObjectId(accountId),
      new Date(startDate as string),
      new Date(endDate as string)
    );

    // Return only the summary, without detailed transactions
    const { transactions, ...summary } = statement;

    res.json({
      message: 'Statement summary generated successfully',
      data: summary
    });
  } catch (error) {
    logger.error('Error generating statement summary:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router; 
