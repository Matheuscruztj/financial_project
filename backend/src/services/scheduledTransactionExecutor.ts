import { ScheduledTransaction } from '../models/ScheduledTransaction';
import { Transaction } from '../models/Transaction';
import { Account } from '../models/Account';
import logger from '../config/logger';
import { publishMessage } from './messageQueue';
import { notifyScheduledTransactionExecuted, notifyScheduledTransactionFailed, notifyBalanceUpdate } from './websocket';
import { withTransaction } from '../config/database';
import { TransactionService } from './TransactionService';

export class ScheduledTransactionExecutor {
  private intervalId: NodeJS.Timeout | null = null;
  private isRunning = false;
  private io: any = null;

  constructor() {
    this.start();
  }

  public setIO(io: any): void {
    this.io = io;
  }

  private async start(): Promise<void> {
    // Check every minute for scheduled transactions to execute
    this.intervalId = setInterval(async () => {
      if (!this.isRunning) {
        await this.executeScheduledTransactions();
      }
    }, 60000); // 1 minute

    logger.info('Scheduled transaction executor started');
  }

  private async executeScheduledTransactions(): Promise<void> {
    this.isRunning = true;

    try {
      const now = new Date();
      
      // Find scheduled transactions that should be executed
      const scheduledTransactions = await ScheduledTransaction.find({
        scheduledDate: { $lte: now },
        executed: false
      }).populate('accountId');

      logger.info(`Found ${scheduledTransactions.length} scheduled transactions to execute`);

      for (const scheduledTx of scheduledTransactions) {
        try {
          await this.executeTransaction(scheduledTx);
        } catch (error) {
          logger.error(`Failed to execute scheduled transaction ${scheduledTx._id}:`, error);
          
          // Marcar como falhou usando transação MongoDB
          await this.markTransactionAsFailed(scheduledTx, error instanceof Error ? error.message : 'Execution failed');
        }
      }
    } catch (error) {
      logger.error('Error in scheduled transaction executor:', error);
    } finally {
      this.isRunning = false;
    }
  }

  private async executeTransaction(scheduledTx: any): Promise<void> {
    // Executar transação agendada com transação MongoDB
    const result = await withTransaction(async (session) => {
      return await TransactionService.executeScheduledTransaction(scheduledTx, session, scheduledTx.userId || (scheduledTx.accountId && scheduledTx.accountId.userId));
    });

    const { transaction, account, scheduledTransaction } = result;

    // Notificações e WebSocket (fora da transação)
    await this.handleTransactionNotifications(transaction, account, scheduledTransaction);
  }

  private async markTransactionAsFailed(scheduledTx: any, reason: string): Promise<void> {
    try {
      await withTransaction(async (session) => {
        // Buscar transação agendada com sessão
        const scheduledTransaction = await ScheduledTransaction.findById(scheduledTx._id).session(session);
        if (scheduledTransaction) {
          scheduledTransaction.executed = true;
          scheduledTransaction.executedAt = new Date();
          await scheduledTransaction.save({ session });
        }
      });

      // Buscar conta para notificações
      const account = await Account.findById(scheduledTx.accountId);
      if (account && this.io) {
        notifyScheduledTransactionFailed(this.io, account.userId.toString(), scheduledTx, reason);
      }

      // Publicar notificação de falha
      await publishMessage('notifications', {
        userId: account?.userId,
        type: 'scheduled_transaction_failed',
        accountId: scheduledTx.accountId,
        scheduledTransactionId: scheduledTx._id,
        reason
      });

    } catch (error) {
      logger.error('Error marking transaction as failed:', error);
    }
  }

  private async handleTransactionNotifications(transaction: any, account: any, scheduledTransaction: any): Promise<void> {
    // Publicar notificação
    await publishMessage('notifications', {
      userId: account.userId,
      type: 'scheduled_transaction_executed',
      accountId: account._id,
      transactionId: transaction._id,
      scheduledTransactionId: scheduledTransaction._id,
      amount: scheduledTransaction.amount
    });

    // Notify via WebSocket if available
    if (this.io) {
      notifyScheduledTransactionExecuted(this.io, account.userId.toString(), scheduledTransaction, transaction);
      notifyBalanceUpdate(this.io, account.userId.toString(), account._id.toString(), account.balance);
    }

    logger.info(`Scheduled transaction executed successfully: ${scheduledTransaction._id}`);
  }

  public stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    logger.info('Scheduled transaction executor stopped');
  }

  public async executeNow(): Promise<void> {
    await this.executeScheduledTransactions();
  }
}

// Export singleton instance
export const scheduledTransactionExecutor = new ScheduledTransactionExecutor(); 
