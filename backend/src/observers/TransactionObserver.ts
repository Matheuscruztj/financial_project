import { ITransaction } from '../models/Transaction';
import { Account } from '../models/Account';

export interface TransactionEvent {
  type: 'transaction_created' | 'transaction_completed' | 'transaction_failed' | 'balance_updated';
  transaction: ITransaction;
  account?: any;
  userId?: string;
  timestamp: Date;
  metadata?: any;
}

export interface TransactionObserver {
  update(event: TransactionEvent): Promise<void>;
  getObserverId(): string;
}

export abstract class BaseTransactionObserver implements TransactionObserver {
  protected observerId: string;

  constructor(observerId: string) {
    this.observerId = observerId;
  }

  getObserverId(): string {
    return this.observerId;
  }

  abstract update(event: TransactionEvent): Promise<void>;
}

export class WebSocketNotificationObserver extends BaseTransactionObserver {
  private io: any;

  constructor(io: any) {
    super('websocket-notification');
    this.io = io;
  }

  async update(event: TransactionEvent): Promise<void> {
    try {
      if (event.userId) {
        // Send notification to the specific user
        this.io.to(`user-${event.userId}`).emit('transaction-event', {
          type: event.type,
          transaction: event.transaction,
          account: event.account,
          timestamp: event.timestamp
        });

        // Se for atualização de saldo, enviar evento específico
        if (event.type === 'balance_updated' && event.account) {
          this.io.to(`user-${event.userId}`).emit('balance-changed', {
            accountId: event.account._id,
            newBalance: event.account.balance,
            timestamp: event.timestamp
          });
        }
      }
    } catch (error) {
      console.error('WebSocket notification failed:', error);
    }
  }
}

export class AuditLogObserver extends BaseTransactionObserver {
  constructor() {
    super('audit-log');
  }

  async update(event: TransactionEvent): Promise<void> {
    try {
      // Aqui você pode implementar o logging para auditoria
      console.log(`[AUDIT] ${event.type}: Transaction ${event.transaction._id} for account ${event.transaction.accountId}`);
      
      // Em uma implementação real, você salvaria no banco de dados
      // await AuditLog.create({
      //   action: event.type,
      //   userId: event.userId,
      //   resourceType: 'Transaction',
      //   resourceId: event.transaction._id,
      //   payload: event
      // });
    } catch (error) {
      console.error('Audit logging failed:', error);
    }
  }
}

export class EmailNotificationObserver extends BaseTransactionObserver {
  constructor() {
    super('email-notification');
  }

  async update(event: TransactionEvent): Promise<void> {
    try {
      // Implementar envio de email baseado no tipo de evento
      if (event.type === 'transaction_completed' && event.transaction.amount > 1000) {
        console.log(`[EMAIL] Large transaction notification: ${event.transaction.amount} for account ${event.transaction.accountId}`);
      }
    } catch (error) {
      console.error('Email notification failed:', error);
    }
  }
}

export class TransactionSubject {
  private observers: TransactionObserver[] = [];

  attach(observer: TransactionObserver): void {
    const exists = this.observers.find(obs => obs.getObserverId() === observer.getObserverId());
    if (!exists) {
      this.observers.push(observer);
    }
  }

  detach(observer: TransactionObserver): void {
    this.observers = this.observers.filter(obs => obs.getObserverId() !== observer.getObserverId());
  }

  async notify(event: TransactionEvent): Promise<void> {
    const promises = this.observers.map(observer => observer.update(event));
    await Promise.allSettled(promises);
  }

  async notifyTransactionCreated(transaction: ITransaction, account?: any, userId?: string): Promise<void> {
    const event: TransactionEvent = {
      type: 'transaction_created',
      transaction,
      account,
      userId,
      timestamp: new Date()
    };
    await this.notify(event);
  }

  async notifyTransactionCompleted(transaction: ITransaction, account?: any, userId?: string): Promise<void> {
    const event: TransactionEvent = {
      type: 'transaction_completed',
      transaction,
      account,
      userId,
      timestamp: new Date()
    };
    await this.notify(event);
  }

  async notifyBalanceUpdated(account: any, userId?: string): Promise<void> {
    const event: TransactionEvent = {
      type: 'balance_updated',
      transaction: {} as ITransaction, // Placeholder
      account,
      userId,
      timestamp: new Date()
    };
    await this.notify(event);
  }
} 
