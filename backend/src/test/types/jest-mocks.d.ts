// Jest Mock Type Definitions
import { jest } from '@jest/globals';

// Extend Jest Mock interface
declare global {
  namespace jest {
    interface Mock<T = any, Y extends any[] = any> {
      mockResolvedValue(value: T): Mock<Promise<T>, Y>;
      mockRejectedValue(value: any): Mock<Promise<never>, Y>;
      mockImplementation(fn: (...args: Y) => T): Mock<T, Y>;
      mockImplementationOnce(fn: (...args: Y) => T): Mock<T, Y>;
      mockReturnValue(value: T): Mock<T, Y>;
      mockReturnValueOnce(value: T): Mock<T, Y>;
      mockReturnThis(): Mock<T, Y>;
      mockRestore(): void;
      mockClear(): Mock<T, Y>;
      mockReset(): Mock<T, Y>;
    }
  }
}

// Mongoose Mock Types
export interface MockMongooseModel {
  find: jest.Mock;
  findOne: jest.Mock;
  findById: jest.Mock;
  create: jest.Mock;
  save: jest.Mock;
  exec: jest.Mock;
  aggregate: jest.Mock;
  updateOne: jest.Mock;
  deleteOne: jest.Mock;
  countDocuments: jest.Mock;
  select: jest.Mock;
  mockImplementation?: jest.Mock;
}

// Mock Data Types
export interface MockTransactionData {
  _id: string;
  accountId: string;
  type: string;
  amount: number;
  description: string;
  status: string;
  save?: jest.Mock;
}

export interface MockAccountData {
  _id: string;
  userId: string;
  balance: number;
  save?: jest.Mock;
}

export interface MockUserData {
  _id: string;
  name: string;
  email: string;
  createdAt?: Date;
  comparePassword?: jest.Mock;
  save?: jest.Mock;
}

export interface MockTokenData {
  accessToken: string;
  refreshToken: string;
}

// Mock Result Types
export interface MockBalanceResult {
  accountId: string;
  calculatedBalance: number;
  transactionCount: number;
  lastTransactionDate: Date;
  method: string;
}

export interface MockStrategy {
  calculate: jest.Mock;
  getName: jest.Mock;
}

export interface MockTransactionFactoryData {
  accountId: string;
  type: 'deposit' | 'withdraw' | 'transfer';
  amount: number;
  description: string;
  targetAccountId?: string;
  currency?: string;
}

export interface MockCommandResult {
  success: boolean;
  data?: any;
  error?: string;
}

// Helper function to create typed mocks
export function createMock<T = any>(implementation?: (...args: any[]) => T): jest.Mock<T> {
  return jest.fn(implementation) as jest.Mock<T>;
}

// Helper function to create async mocks
export function createAsyncMock<T = any>(implementation?: (...args: any[]) => Promise<T>): jest.Mock<Promise<T>> {
  return jest.fn(implementation) as jest.Mock<Promise<T>>;
} 