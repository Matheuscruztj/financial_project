import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction';
import { Account } from '../models/Account';

export interface BalanceCalculationResult {
  accountId: mongoose.Types.ObjectId;
  calculatedBalance: number;
  transactionCount: number;
  lastTransactionDate?: Date;
  method: string;
}

export interface BalanceCalculationParams {
  accountId: mongoose.Types.ObjectId;
  startDate?: Date;
  endDate?: Date;
  includePending?: boolean;
}

export abstract class BalanceCalculationStrategy {
  abstract calculate(context: BalanceCalculationParams): Promise<BalanceCalculationResult>;
  abstract getName(): string;
}

export class SimpleBalanceStrategy extends BalanceCalculationStrategy {
  getName(): string {
    return 'simple';
  }

  async calculate(context: BalanceCalculationParams): Promise<BalanceCalculationResult> {
    const account = await Account.findById(context.accountId);
    if (!account) {
      throw new Error('Account not found');
    }

    return {
      accountId: context.accountId,
      calculatedBalance: account.balance,
      transactionCount: 0,
      method: this.getName()
    };
  }
}

export class TransactionBasedBalanceStrategy extends BalanceCalculationStrategy {
  getName(): string {
    return 'transaction-based';
  }

  async calculate(context: BalanceCalculationParams): Promise<BalanceCalculationResult> {
    const matchStage: any = {
      accountId: new mongoose.Types.ObjectId(context.accountId.toString()),
      status: 'completed'
    };

    if (context.startDate || context.endDate) {
      matchStage.createdAt = {};
      if (context.startDate) matchStage.createdAt.$gte = context.startDate;
      if (context.endDate) matchStage.createdAt.$lte = context.endDate;
    }

    const result = await Transaction.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalDeposits: {
            $sum: {
              $cond: [
                { $eq: ['$type', 'deposit'] },
                '$amount',
                0
              ]
            }
          },
          totalWithdrawals: {
            $sum: {
              $cond: [
                { $eq: ['$type', 'withdraw'] },
                '$amount',
                0
              ]
            }
          },
          totalTransfersOut: {
            $sum: {
              $cond: [
                { $eq: ['$type', 'transfer'] },
                '$amount',
                0
              ]
            }
          },
          transactionCount: { $sum: 1 },
          lastTransactionDate: { $max: '$createdAt' }
        }
      },
      {
        $project: {
          _id: 0,
          calculatedBalance: {
            $subtract: [
              '$totalDeposits',
              { $add: ['$totalWithdrawals', '$totalTransfersOut'] }
            ]
          },
          transactionCount: 1,
          lastTransactionDate: 1
        }
      }
    ]);

    return {
      accountId: context.accountId,
      calculatedBalance: result[0]?.calculatedBalance || 0,
      transactionCount: result[0]?.transactionCount || 0,
      lastTransactionDate: result[0]?.lastTransactionDate,
      method: this.getName()
    };
  }
}

export class RunningBalanceStrategy extends BalanceCalculationStrategy {
  getName(): string {
    return 'running-balance';
  }

  async calculate(context: BalanceCalculationParams): Promise<BalanceCalculationResult> {
    const matchStage: any = {
      accountId: new mongoose.Types.ObjectId(context.accountId.toString()),
      status: 'completed'
    };

    if (context.startDate || context.endDate) {
      matchStage.createdAt = {};
      if (context.startDate) matchStage.createdAt.$gte = context.startDate;
      if (context.endDate) matchStage.createdAt.$lte = context.endDate;
    }

    const transactions = await Transaction.aggregate([
      { $match: matchStage },
      { $sort: { createdAt: 1 } },
      {
        $addFields: {
          balanceImpact: {
            $cond: [
              { $eq: ['$type', 'deposit'] },
              '$amount',
              { $multiply: ['$amount', -1] }
            ]
          }
        }
      },
      {
        $group: {
          _id: null,
          runningBalance: { $sum: '$balanceImpact' },
          transactionCount: { $sum: 1 },
          lastTransactionDate: { $max: '$createdAt' }
        }
      }
    ]);

    return {
      accountId: context.accountId,
      calculatedBalance: transactions[0]?.runningBalance || 0,
      transactionCount: transactions[0]?.transactionCount || 0,
      lastTransactionDate: transactions[0]?.lastTransactionDate,
      method: this.getName()
    };
  }
}

export class BalanceCalculationContext {
  private strategy: BalanceCalculationStrategy;

  constructor(strategy: BalanceCalculationStrategy) {
    this.strategy = strategy;
  }

  setStrategy(strategy: BalanceCalculationStrategy): void {
    this.strategy = strategy;
  }

  async executeCalculation(context: BalanceCalculationParams): Promise<BalanceCalculationResult> {
    return this.strategy.calculate(context);
  }

  getStrategyName(): string {
    return this.strategy.getName();
  }
} 