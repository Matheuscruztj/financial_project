import { Transaction } from '../models/Transaction';
import { ITransaction } from '../models/Transaction';

export interface TransactionFactoryData {
  accountId: string;
  type: 'deposit' | 'withdraw' | 'transfer';
  amount: number;
  description: string;
  targetAccountId?: string;
  currency?: string;
}

export abstract class TransactionCreator {
  abstract createTransaction(data: TransactionFactoryData): Promise<ITransaction>;
  abstract validateTransaction(data: TransactionFactoryData): Promise<boolean>;
}

export class DepositTransactionCreator extends TransactionCreator {
  async createTransaction(data: TransactionFactoryData): Promise<ITransaction> {
    const transaction = new Transaction({
      accountId: data.accountId,
      type: 'deposit',
      amount: data.amount,
      description: data.description,
      currency: data.currency || 'BRL',
      status: 'completed'
    });
    
    return transaction;
  }

  async validateTransaction(data: TransactionFactoryData): Promise<boolean> {
    return data.amount > 0 && data.type === 'deposit';
  }
}

export class WithdrawTransactionCreator extends TransactionCreator {
  async createTransaction(data: TransactionFactoryData): Promise<ITransaction> {
    const transaction = new Transaction({
      accountId: data.accountId,
      type: 'withdraw',
      amount: data.amount,
      description: data.description,
      currency: data.currency || 'BRL',
      status: 'completed'
    });
    
    return transaction;
  }

  async validateTransaction(data: TransactionFactoryData): Promise<boolean> {
    return data.amount > 0 && data.type === 'withdraw';
  }
}

export class TransferTransactionCreator extends TransactionCreator {
  async createTransaction(data: TransactionFactoryData): Promise<ITransaction> {
    if (!data.targetAccountId) {
      throw new Error('Target account ID is required for transfers');
    }

    const transaction = new Transaction({
      accountId: data.accountId,
      type: 'transfer',
      amount: data.amount,
      description: data.description,
      currency: data.currency || 'BRL',
      status: 'completed'
    });
    
    return transaction;
  }

  async validateTransaction(data: TransactionFactoryData): Promise<boolean> {
    return data.amount > 0 && 
           data.type === 'transfer' && 
           !!data.targetAccountId;
  }
}

export class TransactionFactory {
  private static creators: Map<string, TransactionCreator> = new Map([
    ['deposit', new DepositTransactionCreator()],
    ['withdraw', new WithdrawTransactionCreator()],
    ['transfer', new TransferTransactionCreator()]
  ]);

  static getCreator(type: string): TransactionCreator {
    const creator = this.creators.get(type);
    if (!creator) {
      throw new Error(`Unsupported transaction type: ${type}`);
    }
    return creator;
  }

  static async createTransaction(data: TransactionFactoryData): Promise<ITransaction> {
    const creator = this.getCreator(data.type);
    
    if (!(await creator.validateTransaction(data))) {
      throw new Error(`Invalid transaction data for type: ${data.type}`);
    }
    
    return creator.createTransaction(data);
  }

  static registerCreator(type: string, creator: TransactionCreator): void {
    this.creators.set(type, creator);
  }
} 