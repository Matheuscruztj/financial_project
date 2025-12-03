import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction';
import { Account } from '../models/Account';
import logger from '../config/logger';

export interface BalanceCalculation {
  accountId: mongoose.Types.ObjectId;
  currentBalance: number;
  calculatedBalance: number;
  difference: number;
  transactionCount: number;
  lastTransactionDate?: Date;
}

export interface StatementEntry {
  date: Date;
  type: 'deposit' | 'withdraw' | 'transfer';
  amount: number;
  description: string;
  balance: number;
  status: string;
}

export interface AccountStatement {
  accountId: mongoose.Types.ObjectId;
  accountType: string;
  currency: string;
  startDate: Date;
  endDate: Date;
  openingBalance: number;
  closingBalance: number;
  totalDeposits: number;
  totalWithdrawals: number;
  netFlow: number;
  transactions: StatementEntry[];
  summary: {
    transactionCount: number;
    averageTransactionAmount: number;
    largestTransaction: number;
    smallestTransaction: number;
  };
}

export interface FinancialSummary {
  userId: mongoose.Types.ObjectId;
  period: {
    startDate: Date;
    endDate: Date;
  };
  accounts: {
    accountId: mongoose.Types.ObjectId;
    accountType: string;
    openingBalance: number;
    closingBalance: number;
    netFlow: number;
    transactionCount: number;
  }[];
  totals: {
    totalOpeningBalance: number;
    totalClosingBalance: number;
    totalNetFlow: number;
    totalTransactions: number;
  };
  categoryBreakdown: {
    deposits: number;
    withdrawals: number;
    transfers: number;
  };
}

export class AggregationService {
  /**
   * Calcula o saldo real de uma conta baseado nas transações usando Aggregation Pipeline
   */
  static async calculateAccountBalance(accountId: mongoose.Types.ObjectId): Promise<BalanceCalculation> {
    try {
      const result = await Transaction.aggregate([
        {
          $match: {
            accountId: new mongoose.Types.ObjectId(accountId.toString()),
            status: 'completed'
          }
        },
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

      // Buscar saldo atual da conta
      const account = await Account.findById(accountId);
      const currentBalance = account?.balance || 0;
      
      const calculatedBalance = result[0]?.calculatedBalance || 0;
      const difference = currentBalance - calculatedBalance;

      return {
        accountId,
        currentBalance,
        calculatedBalance,
        difference,
        transactionCount: result[0]?.transactionCount || 0,
        lastTransactionDate: result[0]?.lastTransactionDate
      };
    } catch (error) {
      logger.error('Error calculating account balance:', error);
      throw new Error('Failed to calculate account balance');
    }
  }

  /**
   * Gera extrato detalhado de uma conta usando Aggregation Pipeline
   */
  static async generateAccountStatement(
    accountId: mongoose.Types.ObjectId,
    startDate: Date,
    endDate: Date
  ): Promise<AccountStatement> {
    try {
      // Buscar informações da conta
      const account = await Account.findById(accountId);
      if (!account) {
        throw new Error('Account not found');
      }

      // Calcular saldo de abertura (saldo antes do período)
      const openingBalanceResult = await Transaction.aggregate([
        {
          $match: {
            accountId: new mongoose.Types.ObjectId(accountId.toString()),
            status: 'completed',
            createdAt: { $lt: startDate }
          }
        },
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
            }
          }
        }
      ]);

      const openingBalance = (openingBalanceResult[0]?.totalDeposits || 0) - 
                           ((openingBalanceResult[0]?.totalWithdrawals || 0) + 
                            (openingBalanceResult[0]?.totalTransfersOut || 0));

      // Buscar transações do período
      const transactions = await Transaction.aggregate([
        {
          $match: {
            accountId: new mongoose.Types.ObjectId(accountId.toString()),
            status: 'completed',
            createdAt: { $gte: startDate, $lte: endDate }
          }
        },
        {
          $sort: { createdAt: 1 }
        },
        {
          $project: {
            _id: 1,
            type: 1,
            amount: 1,
            description: 1,
            status: 1,
            createdAt: 1
          }
        }
      ]);

      // Calcular saldo de fechamento e construir extrato
      let runningBalance = openingBalance;
      const statementEntries: StatementEntry[] = [];

      for (const transaction of transactions) {
        let balanceChange = 0;
        
        if (transaction.type === 'deposit') {
          balanceChange = transaction.amount;
        } else if (transaction.type === 'withdraw' || transaction.type === 'transfer') {
          balanceChange = -transaction.amount;
        }

        runningBalance += balanceChange;

        statementEntries.push({
          date: transaction.createdAt,
          type: transaction.type,
          amount: transaction.amount,
          description: transaction.description,
          balance: runningBalance,
          status: transaction.status
        });
      }

      // Calcular totais
      const totalDeposits = transactions
        .filter(t => t.type === 'deposit')
        .reduce((sum, t) => sum + t.amount, 0);

      const totalWithdrawals = transactions
        .filter(t => t.type === 'withdraw')
        .reduce((sum, t) => sum + t.amount, 0);

      const totalTransfers = transactions
        .filter(t => t.type === 'transfer')
        .reduce((sum, t) => sum + t.amount, 0);

      const netFlow = totalDeposits - totalWithdrawals - totalTransfers;

      // Calcular estatísticas
      const amounts = transactions.map(t => t.amount);
      const averageTransactionAmount = amounts.length > 0 ? 
        amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length : 0;

      return {
        accountId,
        accountType: account.type,
        currency: account.currency,
        startDate,
        endDate,
        openingBalance,
        closingBalance: runningBalance,
        totalDeposits,
        totalWithdrawals,
        netFlow,
        transactions: statementEntries,
        summary: {
          transactionCount: transactions.length,
          averageTransactionAmount,
          largestTransaction: amounts.length > 0 ? Math.max(...amounts) : 0,
          smallestTransaction: amounts.length > 0 ? Math.min(...amounts) : 0
        }
      };
    } catch (error) {
      logger.error('Error generating account statement:', error);
      throw new Error('Failed to generate account statement');
    }
  }

  /**
   * Gera resumo financeiro de todas as contas do usuário usando Aggregation Pipeline
   */
  static async generateFinancialSummary(
    userId: mongoose.Types.ObjectId,
    startDate: Date,
    endDate: Date
  ): Promise<FinancialSummary> {
    try {
      // Fetch all accounts for the user
      const accounts = await Account.find({ userId });
      const accountIds = accounts.map(acc => acc._id);

      // Calcular resumo por conta usando Aggregation
      const accountSummaries = await Transaction.aggregate([
        {
          $match: {
            accountId: { $in: accountIds },
            status: 'completed',
            createdAt: { $gte: startDate, $lte: endDate }
          }
        },
        {
          $group: {
            _id: '$accountId',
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
            totalTransfers: {
              $sum: {
                $cond: [
                  { $eq: ['$type', 'transfer'] },
                  '$amount',
                  0
                ]
              }
            },
            transactionCount: { $sum: 1 }
          }
        },
        {
          $lookup: {
            from: 'accounts',
            localField: '_id',
            foreignField: '_id',
            as: 'account'
          }
        },
        {
          $unwind: '$account'
        },
        {
          $project: {
            accountId: '$_id',
            accountType: '$account.type',
            openingBalance: '$account.balance', // Simplificado - em produção seria calculado
            closingBalance: '$account.balance', // Simplificado - em produção seria calculado
            netFlow: {
              $subtract: [
                '$totalDeposits',
                { $add: ['$totalWithdrawals', '$totalTransfers'] }
              ]
            },
            transactionCount: 1
          }
        }
      ]);

      // Calcular totais gerais
      const totals = accountSummaries.reduce((acc, summary) => ({
        totalOpeningBalance: acc.totalOpeningBalance + summary.openingBalance,
        totalClosingBalance: acc.totalClosingBalance + summary.closingBalance,
        totalNetFlow: acc.totalNetFlow + summary.netFlow,
        totalTransactions: acc.totalTransactions + summary.transactionCount
      }), {
        totalOpeningBalance: 0,
        totalClosingBalance: 0,
        totalNetFlow: 0,
        totalTransactions: 0
      });

      // Calcular breakdown por categoria
      const categoryBreakdown = await Transaction.aggregate([
        {
          $match: {
            accountId: { $in: accountIds },
            status: 'completed',
            createdAt: { $gte: startDate, $lte: endDate }
          }
        },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$amount' }
          }
        }
      ]);

      const breakdown = {
        deposits: categoryBreakdown.find(c => c._id === 'deposit')?.total || 0,
        withdrawals: categoryBreakdown.find(c => c._id === 'withdraw')?.total || 0,
        transfers: categoryBreakdown.find(c => c._id === 'transfer')?.total || 0
      };

      return {
        userId,
        period: { startDate, endDate },
        accounts: accountSummaries,
        totals,
        categoryBreakdown: breakdown
      };
    } catch (error) {
      logger.error('Error generating financial summary:', error);
      throw new Error('Failed to generate financial summary');
    }
  }

  /**
   * Calcula estatísticas de transações por período usando Aggregation Pipeline
   */
  static async getTransactionStatistics(
    accountId: mongoose.Types.ObjectId,
    period: 'day' | 'week' | 'month' | 'year'
  ) {
    try {
      const now = new Date();
      let startDate: Date;

      switch (period) {
        case 'day':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      }

      const result = await Transaction.aggregate([
        {
          $match: {
            accountId: new mongoose.Types.ObjectId(accountId.toString()),
            status: 'completed',
            createdAt: { $gte: startDate, $lte: now }
          }
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: period === 'day' ? '%Y-%m-%d %H' : '%Y-%m-%d',
                date: '$createdAt'
              }
            },
            totalAmount: { $sum: '$amount' },
            transactionCount: { $sum: 1 },
            deposits: {
              $sum: {
                $cond: [
                  { $eq: ['$type', 'deposit'] },
                  '$amount',
                  0
                ]
              }
            },
            withdrawals: {
              $sum: {
                $cond: [
                  { $eq: ['$type', 'withdraw'] },
                  '$amount',
                  0
                ]
              }
            },
            transfers: {
              $sum: {
                $cond: [
                  { $eq: ['$type', 'transfer'] },
                  '$amount',
                  0
                ]
              }
            }
          }
        },
        {
          $sort: { _id: 1 }
        }
      ]);

      return result;
    } catch (error) {
      logger.error('Error getting transaction statistics:', error);
      throw new Error('Failed to get transaction statistics');
    }
  }

  /**
   * Verifica inconsistências de saldo usando Aggregation Pipeline
   */
  static async checkBalanceInconsistencies(userId: mongoose.Types.ObjectId) {
    try {
      const accounts = await Account.find({ userId });
      const inconsistencies: BalanceCalculation[] = [];

      for (const account of accounts) {
        const calculatedBalance = await this.calculateAccountBalance(account._id);
        
        if (Math.abs(calculatedBalance.difference) > 0.01) { // Tolerância de 1 centavo
          inconsistencies.push(calculatedBalance);
        }
      }

      return inconsistencies;
    } catch (error) {
      logger.error('Error checking balance inconsistencies:', error);
      throw new Error('Failed to check balance inconsistencies');
    }
  }
} 
