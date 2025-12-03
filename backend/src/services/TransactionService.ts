import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction';
import { Account } from '../models/Account';
import { ScheduledTransaction } from '../models/ScheduledTransaction';
import logger from '../config/logger';
import { TransactionFactory, TransactionFactoryData } from '../factories/TransactionFactory';
import { TransactionSubject } from '../observers/TransactionObserver';
import { SimpleTransactionProcessor, ScheduledTransactionProcessor, HighValueTransactionProcessor } from '../templates/TransactionProcessor';
import { BalanceCalculationContext, TransactionBasedBalanceStrategy, BalanceCalculationParams } from '../strategies/BalanceCalculationStrategy';

export interface TransactionData {
  accountId: string;
  type: 'deposit' | 'withdraw' | 'transfer';
  amount: number;
  description: string;
  targetAccountId?: string;
}

export interface TransferResult {
  sourceTransaction: any;
  targetTransaction: any;
  sourceAccount: any;
  targetAccount: any;
}

export class TransactionService {
  private static transactionSubject: TransactionSubject;

  static initialize(io?: any): void {
    this.transactionSubject = new TransactionSubject();
    
    // Registrar observadores
    if (io) {
      const { WebSocketNotificationObserver, AuditLogObserver, EmailNotificationObserver } = require('../observers/TransactionObserver');
      this.transactionSubject.attach(new WebSocketNotificationObserver(io));
      this.transactionSubject.attach(new AuditLogObserver());
      this.transactionSubject.attach(new EmailNotificationObserver());
    }
  }

  /**
   * Executa uma transação simples (depósito ou saque) usando Design Patterns
   */
  static async executeSimpleTransaction(
    transactionData: TransactionData,
    session: mongoose.ClientSession,
    userId: string
  ): Promise<{ transaction: any; account: any }> {
    try {
      if (!this.transactionSubject) {
        this.transactionSubject = new TransactionSubject();
      }
      // Converter para formato da Factory
      const factoryData: TransactionFactoryData = {
        accountId: transactionData.accountId,
        type: transactionData.type,
        amount: transactionData.amount,
        description: transactionData.description
      };

      // Escolher processor baseado no valor da transação
      let processor: SimpleTransactionProcessor | HighValueTransactionProcessor;
      
      if (transactionData.amount >= 10000) {
        processor = new HighValueTransactionProcessor(session, this.transactionSubject);
      } else {
        processor = new SimpleTransactionProcessor(session, this.transactionSubject);
      }

      // Processar transação usando Template Method
      const result = await processor.processTransaction(factoryData, userId);
      
      return result;
    } catch (error) {
      logger.error('Error executing simple transaction:', error);
      throw error;
    }
  }

  /**
   * Executa uma transferência entre contas usando Design Patterns
   */
  static async executeTransfer(
    transactionData: TransactionData,
    session: mongoose.ClientSession,
    userId: string
  ): Promise<TransferResult> {
    try {
      if (!this.transactionSubject) {
        this.transactionSubject = new TransactionSubject();
      }
      if (!transactionData.targetAccountId) {
        throw new Error('Target account ID is required for transfers');
      }

      // Converter para formato da Factory
      const factoryData: TransactionFactoryData = {
        accountId: transactionData.accountId,
        type: 'transfer',
        amount: transactionData.amount,
        description: transactionData.description,
        targetAccountId: transactionData.targetAccountId
      };

      // Usar processor apropriado
      let processor: SimpleTransactionProcessor | HighValueTransactionProcessor;
      
      if (transactionData.amount >= 10000) {
        processor = new HighValueTransactionProcessor(session, this.transactionSubject);
      } else {
        processor = new SimpleTransactionProcessor(session, this.transactionSubject);
      }

      // Processar transferência
      const result = await processor.processTransaction(factoryData, userId);
      
      return result;
    } catch (error) {
      logger.error('Error executing transfer:', error);
      throw error;
    }
  }

  /**
   * Executa uma transação agendada usando Design Patterns
   */
  static async executeScheduledTransaction(
    scheduledTx: any,
    session: mongoose.ClientSession,
    userId: string
  ): Promise<{ transaction: any; account: any; scheduledTransaction: any }> {
    try {
      if (!this.transactionSubject) {
        this.transactionSubject = new TransactionSubject();
      }
      // Converter para formato da Factory
      const factoryData: TransactionFactoryData = {
        accountId: scheduledTx.accountId,
        type: scheduledTx.type,
        amount: scheduledTx.amount,
        description: scheduledTx.description
      };

      // Usar processor específico para transações agendadas
      const processor = new ScheduledTransactionProcessor(session, this.transactionSubject);
      
      // Processar transação agendada
      const result = await processor.processTransaction(factoryData, userId);
      
      // Marcar transação agendada como executada
      scheduledTx.executed = true;
      scheduledTx.executedAt = new Date();
      await scheduledTx.save({ session });

      return {
        ...result,
        scheduledTransaction: scheduledTx
      };
    } catch (error) {
      logger.error('Error executing scheduled transaction:', error);
      throw error;
    }
  }

  /**
   * Verifica se uma conta pertence ao usuário
   */
  static async verifyAccountOwnership(
    accountId: string,
    userId: string,
    session?: mongoose.ClientSession
  ): Promise<any> {
    const query = Account.findOne({
      _id: accountId,
      userId
    });

    const s: any = session;
    if (s && typeof s.inTransaction === 'function' && s.inTransaction()) {
      query.session(session!);
    }

    return query.exec();
  }

  /**
   * Verifica se múltiplas contas pertencem ao usuário
   */
  static async verifyMultipleAccountOwnership(
    accountIds: string[],
    userId: string,
    session?: mongoose.ClientSession
  ): Promise<any[]> {
    const query = Account.find({
      _id: { $in: accountIds },
      userId
    });

    const s: any = session;
    if (s && typeof s.inTransaction === 'function' && s.inTransaction()) {
      query.session(session!);
    }

    return query.exec();
  }

  /**
   * Calcula saldo usando Strategy Pattern
   */
  static async calculateBalance(
    accountId: string,
    strategy: 'simple' | 'transaction-based' | 'running-balance' = 'transaction-based',
    startDate?: Date,
    endDate?: Date
  ): Promise<any> {
    try {
      const balanceStrategy = new TransactionBasedBalanceStrategy();
      const context = new BalanceCalculationContext(balanceStrategy);
      
      const calculationContext: BalanceCalculationParams = {
        accountId: new mongoose.Types.ObjectId(accountId),
        startDate,
        endDate
      };

      return await context.executeCalculation(calculationContext);
    } catch (error) {
      logger.error('Error calculating balance:', error);
      throw error;
    }
  }

  /**
   * Cria uma transação usando Factory Pattern
   */
  static async createTransaction(data: TransactionFactoryData): Promise<any> {
    try {
      return await TransactionFactory.createTransaction(data);
    } catch (error) {
      logger.error('Error creating transaction:', error);
      throw error;
    }
  }

  /**
   * Obtém o TransactionSubject para configuração de observadores
   */
  static getTransactionSubject(): TransactionSubject {
    return this.transactionSubject;
  }

  /**
   * Inicia uma sessão do MongoDB para transações
   */
  static async startSession(): Promise<mongoose.ClientSession> {
    return await mongoose.startSession();
  }
} 
