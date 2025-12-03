import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction';
import { Account } from '../models/Account';
import { TransactionFactory, TransactionFactoryData } from '../factories/TransactionFactory';
import { TransactionSubject } from '../observers/TransactionObserver';

export interface CommandResult {
  success: boolean;
  data?: any;
  error?: string;
}

export abstract class TransactionCommand {
  protected session: mongoose.ClientSession | undefined;
  protected transactionSubject: TransactionSubject;

  constructor(session: mongoose.ClientSession | undefined, transactionSubject: TransactionSubject) {
    this.session = session;
    this.transactionSubject = transactionSubject;
  }

  abstract execute(): Promise<CommandResult>;
  abstract undo(): Promise<CommandResult>;

  protected isInTransaction(): boolean {
    const s: any = this.session;
    if (!s) return false;
    return typeof s.inTransaction === 'function' ? s.inTransaction() : s.inTransaction === true;
  }

  protected getSessionOptions() {
    return this.isInTransaction() && this.session ? { session: this.session } : {};
  }

  protected getSessionNullable(): mongoose.ClientSession | null {
    return this.session ?? null;
  }
}

export class DepositCommand extends TransactionCommand {
  private transactionData: TransactionFactoryData;
  private userId: string;

  constructor(
    transactionData: TransactionFactoryData,
    userId: string,
    session: mongoose.ClientSession | undefined,
    transactionSubject: TransactionSubject
  ) {
    super(session, transactionSubject);
    this.transactionData = transactionData;
    this.userId = userId;
  }

  async execute(): Promise<CommandResult> {
    try {
      // Buscar conta
      const accountQuery = Account.findById(this.transactionData.accountId);
      const account = this.isInTransaction() ? await accountQuery.session(this.getSessionNullable()) : await accountQuery;
      if (!account) {
        return { success: false, error: 'Account not found' };
      }

      // Criar transação usando Factory
      const transaction = await TransactionFactory.createTransaction(this.transactionData);
      await transaction.save(this.getSessionOptions());

      // Atualizar saldo
      account.balance += this.transactionData.amount;
      await account.save(this.getSessionOptions());

      // Notificar observadores
      await this.transactionSubject.notifyTransactionCompleted(transaction, account, this.userId);
      await this.transactionSubject.notifyBalanceUpdated(account, this.userId);

      return {
        success: true,
        data: { transaction, account }
      };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async undo(): Promise<CommandResult> {
    try {
      // Implementar lógica de reversão
      const accountQuery = Account.findById(this.transactionData.accountId);
      const account = this.isInTransaction() ? await accountQuery.session(this.getSessionNullable()) : await accountQuery;
      if (account) {
        account.balance -= this.transactionData.amount;
        await account.save(this.getSessionOptions());
      }
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
}

export class WithdrawCommand extends TransactionCommand {
  private transactionData: TransactionFactoryData;
  private userId: string;

  constructor(
    transactionData: TransactionFactoryData,
    userId: string,
    session: mongoose.ClientSession | undefined,
    transactionSubject: TransactionSubject
  ) {
    super(session, transactionSubject);
    this.transactionData = transactionData;
    this.userId = userId;
  }

  async execute(): Promise<CommandResult> {
    try {
      // Buscar conta
      const accountQuery = Account.findById(this.transactionData.accountId);
      const account = this.isInTransaction() ? await accountQuery.session(this.getSessionNullable()) : await accountQuery;
      if (!account) {
        return { success: false, error: 'Account not found' };
      }

      // Check balance
      if (account.balance < this.transactionData.amount) {
        return { success: false, error: 'Insufficient balance' };
      }

      // Criar transação usando Factory
      const transaction = await TransactionFactory.createTransaction(this.transactionData);
      await transaction.save(this.getSessionOptions());

      // Atualizar saldo
      account.balance -= this.transactionData.amount;
      await account.save(this.getSessionOptions());

      // Notificar observadores
      await this.transactionSubject.notifyTransactionCompleted(transaction, account, this.userId);
      await this.transactionSubject.notifyBalanceUpdated(account, this.userId);

      return {
        success: true,
        data: { transaction, account }
      };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async undo(): Promise<CommandResult> {
    try {
      const account = await Account.findById(this.transactionData.accountId).session(this.getSessionNullable());
      if (account) {
        account.balance += this.transactionData.amount;
        await account.save({ session: this.session });
      }
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
}

export class TransferCommand extends TransactionCommand {
  private transactionData: TransactionFactoryData;
  private userId: string;

  constructor(
    transactionData: TransactionFactoryData,
    userId: string,
    session: mongoose.ClientSession | undefined,
    transactionSubject: TransactionSubject
  ) {
    super(session, transactionSubject);
    this.transactionData = transactionData;
    this.userId = userId;
  }

  async execute(): Promise<CommandResult> {
    try {
      if (!this.transactionData.targetAccountId) {
        return { success: false, error: 'Target account ID is required' };
      }

      // Buscar contas
      const sourceQuery = Account.findById(this.transactionData.accountId);
      const targetQuery = Account.findById(this.transactionData.targetAccountId);
      const sourceAccount = this.isInTransaction() ? await sourceQuery.session(this.getSessionNullable()) : await sourceQuery;
      const targetAccount = this.isInTransaction() ? await targetQuery.session(this.getSessionNullable()) : await targetQuery;

      if (!sourceAccount || !targetAccount) {
        return { success: false, error: 'Source or target account not found' };
      }

      // Check balance
      if (sourceAccount.balance < this.transactionData.amount) {
        return { success: false, error: 'Insufficient balance' };
      }

      // Criar transações usando Factory
      const sourceTransaction = await TransactionFactory.createTransaction({
        ...this.transactionData,
        type: 'withdraw',
        description: `Transfer to ${targetAccount.type} account: ${this.transactionData.description}`
      });

      const targetTransaction = await TransactionFactory.createTransaction({
        ...this.transactionData,
        accountId: this.transactionData.targetAccountId,
        type: 'deposit',
        description: `Transfer from ${sourceAccount.type} account: ${this.transactionData.description}`
      });

      // Relacionar transações
      sourceTransaction.relatedTransactionId = targetTransaction._id;
      targetTransaction.relatedTransactionId = sourceTransaction._id;

      // Salvar transações
      await sourceTransaction.save(this.getSessionOptions());
      await targetTransaction.save(this.getSessionOptions());

      // Atualizar saldos
      sourceAccount.balance -= this.transactionData.amount;
      targetAccount.balance += this.transactionData.amount;

      await sourceAccount.save(this.getSessionOptions());
      await targetAccount.save(this.getSessionOptions());

      // Notificar observadores
      await this.transactionSubject.notifyTransactionCompleted(sourceTransaction, sourceAccount, this.userId);
      await this.transactionSubject.notifyTransactionCompleted(targetTransaction, targetAccount, this.userId);
      await this.transactionSubject.notifyBalanceUpdated(sourceAccount, this.userId);
      await this.transactionSubject.notifyBalanceUpdated(targetAccount, this.userId);

      return {
        success: true,
        data: {
          sourceTransaction,
          targetTransaction,
          sourceAccount,
          targetAccount
        }
      };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async undo(): Promise<CommandResult> {
    try {
      // Implementar lógica de reversão de transferência
      const sourceQuery = Account.findById(this.transactionData.accountId);
      const targetQuery = Account.findById(this.transactionData.targetAccountId);
      const sourceAccount = this.isInTransaction() ? await sourceQuery.session(this.getSessionNullable()) : await sourceQuery;
      const targetAccount = this.isInTransaction() ? await targetQuery.session(this.getSessionNullable()) : await targetQuery;

      if (sourceAccount && targetAccount) {
        sourceAccount.balance += this.transactionData.amount;
        targetAccount.balance -= this.transactionData.amount;
        await sourceAccount.save(this.getSessionOptions());
        await targetAccount.save(this.getSessionOptions());
      }
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
}

export class TransactionCommandInvoker {
  private commands: TransactionCommand[] = [];

  async executeCommand(command: TransactionCommand): Promise<CommandResult> {
    try {
      const result = await command.execute();
      if (result.success) {
        this.commands.push(command);
      }
      return result;
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async undoLastCommand(): Promise<CommandResult> {
    const command = this.commands.pop();
    if (!command) {
      return { success: false, error: 'No commands to undo' };
    }

    try {
      return await command.undo();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  getCommandHistory(): TransactionCommand[] {
    return [...this.commands];
  }

  clearHistory(): void {
    this.commands = [];
  }
} 
