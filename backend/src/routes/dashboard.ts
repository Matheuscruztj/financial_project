import { Router, Request, Response } from 'express';
import { Account } from '../models/Account';
import { Transaction } from '../models/Transaction';
import { Investment } from '../models/Investment';
import logger from '../config/logger';

interface AuthRequest extends Request {
  user?: any;
}

const router = Router();

// Get dashboard summary
router.get('/summary', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user._id;

    // Get all user accounts
    const accounts = await Account.find({ userId });

    // Calculate total balance
    const totalBalance = accounts.reduce((sum: number, account: any) => sum + account.balance, 0);

    // Get recent transactions (last 10)
    const recentTransactions = await Transaction.aggregate([
      {
        $lookup: {
          from: 'accounts',
          localField: 'accountId',
          foreignField: '_id',
          as: 'account'
        }
      },
      {
        $match: {
          'account.userId': userId
        }
      },
      {
        $sort: { createdAt: -1 }
      },
      {
        $limit: 10
      },
      {
        $project: {
          _id: 1,
          type: 1,
          amount: 1,
          description: 1,
          status: 1,
          createdAt: 1,
          accountType: { $arrayElemAt: ['$account.type', 0] }
        }
      }
    ]);

    // Get investment summary
    const investmentAccounts = accounts.filter((acc: any) => acc.type === 'investment');
    const investmentSummary = await Investment.aggregate([
      {
        $lookup: {
          from: 'accounts',
          localField: 'accountId',
          foreignField: '_id',
          as: 'account'
        }
      },
      {
        $match: {
          'account.userId': userId
        }
      },
      {
        $group: {
          _id: '$assetType',
          totalInvested: { $sum: '$amountInvested' },
          count: { $sum: 1 },
          avgReturn: {
            $avg: {
              $cond: [
                { $gt: ['$currentPrice', 0] },
                { $multiply: [{ $divide: [{ $subtract: ['$currentPrice', '$purchasePrice'] }, '$purchasePrice'] }, 100] },
                0
              ]
            }
          }
        }
      }
    ]);

    // Get account type distribution
    const accountDistribution = accounts.reduce((acc: Record<string, number>, account: any) => {
      acc[account.type] = (acc[account.type] || 0) + account.balance;
      return acc;
    }, {} as Record<string, number>);

    res.json({
      totalBalance,
      accountCount: accounts.length,
      accountDistribution,
      recentTransactions,
      investmentSummary,
      accounts: accounts.map((acc: any) => ({
        id: acc._id,
        type: acc.type,
        balance: acc.balance,
        currency: acc.currency
      }))
    });
  } catch (error) {
    logger.error('Error fetching dashboard summary:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get account performance
router.get('/performance/:accountId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { accountId } = req.params;

    // Verify account belongs to user
    const account = await Account.findOne({
      _id: accountId,
      userId: req.user._id
    });

    if (!account) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }

    // Get transaction history for the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const transactions = await Transaction.find({
      accountId,
      createdAt: { $gte: thirtyDaysAgo },
      status: 'completed'
    }).sort({ createdAt: 1 });

    // Calculate daily balance changes
    const dailyBalances = [];
    let runningBalance = account.balance;

    // Start from 30 days ago
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const dayTransactions = transactions.filter((t: any) => {
        const transactionDate = new Date(t.createdAt);
        transactionDate.setHours(0, 0, 0, 0);
        return transactionDate.getTime() === date.getTime();
      });

      // Subtract transactions that happened after this date
      const futureTransactions = transactions.filter((t: any) => {
        const transactionDate = new Date(t.createdAt);
        transactionDate.setHours(0, 0, 0, 0);
        return transactionDate.getTime() > date.getTime();
      });

      let dayBalance = runningBalance;
      futureTransactions.forEach((t: any) => {
        if (t.type === 'deposit') {
          dayBalance -= t.amount;
        } else if (t.type === 'withdraw') {
          dayBalance += t.amount;
        }
      });

      dailyBalances.push({
        date: date.toISOString().split('T')[0],
        balance: dayBalance,
        transactions: dayTransactions.length
      });
    }

    // Calculate performance metrics
    const totalDeposits = transactions
      .filter((t: any) => t.type === 'deposit')
      .reduce((sum: number, t: any) => sum + t.amount, 0);

    const totalWithdrawals = transactions
      .filter((t: any) => t.type === 'withdraw')
      .reduce((sum: number, t: any) => sum + t.amount, 0);

    const netFlow = totalDeposits - totalWithdrawals;

    res.json({
      account,
      dailyBalances,
      performance: {
        totalDeposits,
        totalWithdrawals,
        netFlow,
        transactionCount: transactions.length,
        averageDailyBalance: dailyBalances.reduce((sum: number, day: any) => sum + day.balance, 0) / dailyBalances.length
      }
    });
  } catch (error) {
    logger.error('Error fetching account performance:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router; 