import mongoose from 'mongoose';
import { TransactionFactoryData } from '../factories/TransactionFactory';
import { TransactionSubject } from '../observers/TransactionObserver';
import { TransactionCommandInvoker, DepositCommand, WithdrawCommand, TransferCommand } from '../commands/TransactionCommands';
import { TransactionService } from '../services/TransactionService';

export abstract class TransactionProcessor {
  protected session: mongoose.ClientSession | undefined;
  protected transactionSubject: TransactionSubject;
  protected commandInvoker: TransactionCommandInvoker;

  constructor(session: mongoose.ClientSession | undefined, transactionSubject: TransactionSubject) {
    this.session = session;
    this.transactionSubject = transactionSubject;
    this.commandInvoker = new TransactionCommandInvoker();
  }

  // Template Method - define o algoritmo
  async processTransaction(transactionData: TransactionFactoryData, userId: string): Promise<any> {
    try {
      // 1. Validar dados
      await this.validateTransaction(transactionData, userId);

      // 2. Pré-processar
      await this.preProcess(transactionData);

      // 3. Executar transação
      const result = await this.executeTransaction(transactionData, userId);

      // 4. Pós-processar
      await this.postProcess(result, transactionData);
      return result;
    } catch (error) {
      throw error;
    }
  }

  // Métodos abstratos que devem ser implementados pelas subclasses
  protected abstract validateTransaction(transactionData: TransactionFactoryData, userId: string): Promise<void>;
  protected abstract executeTransaction(transactionData: TransactionFactoryData, userId: string): Promise<any>;

  // Métodos concretos com implementação padrão
  protected async preProcess(transactionData: TransactionFactoryData): Promise<void> {
    // Log da transação
    console.log(`[PRE-PROCESS] Processing ${transactionData.type} transaction for account ${transactionData.accountId}`);
  }

  protected async postProcess(result: any, transactionData: TransactionFactoryData): Promise<void> {
    // Log do resultado
    console.log(`[POST-PROCESS] ${transactionData.type} transaction completed successfully`);
  }
}

export class SimpleTransactionProcessor extends TransactionProcessor {
  public override async validateTransaction(transactionData: TransactionFactoryData, userId: string): Promise<void> {
    if (!transactionData.accountId || !transactionData.amount || transactionData.amount <= 0) {
      throw new Error('Invalid transaction data');
    }
    const account = await TransactionService.verifyAccountOwnership(transactionData.accountId, userId, this.session);
    if (!account) {
      throw new Error('Account not found');
    }
    if (transactionData.type === 'transfer') {
      if (!transactionData.targetAccountId) {
        throw new Error('Target account ID is required for transfers');
      }
      const targetAccount = await TransactionService.verifyAccountOwnership(transactionData.targetAccountId, userId, this.session);
      if (!targetAccount) {
        throw new Error('Account not found');
      }
    }
  }

  public override async executeTransaction(transactionData: TransactionFactoryData, userId: string): Promise<any> {
    let command;
    switch (transactionData.type) {
      case 'deposit':
        command = new DepositCommand(transactionData, userId, this.session, this.transactionSubject);
        break;
      case 'withdraw':
        command = new WithdrawCommand(transactionData, userId, this.session, this.transactionSubject);
        break;
      case 'transfer':
        command = new TransferCommand(transactionData, userId, this.session, this.transactionSubject);
        break;
      default:
        throw new Error(`Unsupported transaction type: ${transactionData.type}`);
    }
    const result = await this.commandInvoker.executeCommand(command);
    if (!result.success) {
      throw new Error(result.error);
    }
    return result.data;
  }
}

export class ScheduledTransactionProcessor extends TransactionProcessor {
  protected override async validateTransaction(transactionData: TransactionFactoryData, userId: string): Promise<void> {
    // Validação específica para transações agendadas
    await new SimpleTransactionProcessor(this.session, this.transactionSubject).validateTransaction(transactionData, userId);
    // Verificações adicionais para transações agendadas
    if (transactionData.type === 'withdraw') {
      // Check balance is sufficient at execution time
      // Implementação seria feita aqui
    }
  }

  protected override async executeTransaction(transactionData: TransactionFactoryData, userId: string): Promise<any> {
    // Execução similar à transação simples, mas com logs específicos
    const result = await new SimpleTransactionProcessor(this.session, this.transactionSubject).executeTransaction(transactionData, userId);
    // Marcar como executada
    console.log(`[SCHEDULED] Transaction executed at ${new Date().toISOString()}`);
    return result;
  }

  protected override async postProcess(result: any, transactionData: TransactionFactoryData): Promise<void> {
    await super.postProcess(result, transactionData);
    // Notificações específicas para transações agendadas
    console.log(`[SCHEDULED] Scheduled transaction completed and logged`);
  }
}

export class HighValueTransactionProcessor extends TransactionProcessor {
  private readonly HIGH_VALUE_THRESHOLD = 10000;

  protected override async validateTransaction(transactionData: TransactionFactoryData, userId: string): Promise<void> {
    await new SimpleTransactionProcessor(this.session, this.transactionSubject).validateTransaction(transactionData, userId);
    // Validações específicas para transações de alto valor
    if (transactionData.amount >= this.HIGH_VALUE_THRESHOLD) {
      // Verificações adicionais de segurança
      console.log(`[HIGH-VALUE] Processing high-value transaction: ${transactionData.amount}`);
    }
  }

  protected override async executeTransaction(transactionData: TransactionFactoryData, userId: string): Promise<any> {
    const result = await new SimpleTransactionProcessor(this.session, this.transactionSubject).executeTransaction(transactionData, userId);
    // Logs for high-value transactions
    if (transactionData.amount >= this.HIGH_VALUE_THRESHOLD) {
      console.log(`[HIGH-VALUE] High-value transaction completed: ${transactionData.amount}`);
    }
    return result;
  }

  protected override async postProcess(result: any, transactionData: TransactionFactoryData): Promise<void> {
    await super.postProcess(result, transactionData);
    // Notificações específicas para transações de alto valor
    if (transactionData.amount >= this.HIGH_VALUE_THRESHOLD) {
      console.log(`[HIGH-VALUE] High-value transaction notification sent`);
    }
  }
} 
