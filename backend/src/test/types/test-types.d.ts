// Test-specific types
declare global {
  namespace jest {
    interface Matchers<R> {
      toBeValidTransaction(): R;
      toBeValidAccount(): R;
      toBeValidUser(): R;
    }
  }
}

// Extensions for Jest mocks
declare module '@jest/globals' {
  interface Mock<T = any, Y extends any[] = any> {
    mockResolvedValue(value: T): Mock<Promise<T>, Y>;
    mockRejectedValue(value: any): Mock<Promise<never>, Y>;
    mockImplementation(fn: (...args: Y) => T): Mock<T, Y>;
    mockImplementationOnce(fn: (...args: Y) => T): Mock<T, Y>;
    mockReturnValue(value: T): Mock<T, Y>;
    mockReturnValueOnce(value: T): Mock<T, Y>;
  }
}

// Global extensions for Jest
declare global {
  namespace jest {
    interface Mock<T = any, Y extends any[] = any> {
      mockResolvedValue(value: T): Mock<Promise<T>, Y>;
      mockRejectedValue(value: any): Mock<Promise<never>, Y>;
      mockImplementation(fn: (...args: Y) => T): Mock<T, Y>;
      mockImplementationOnce(fn: (...args: Y) => T): Mock<T, Y>;
      mockReturnValue(value: T): Mock<T, Y>;
      mockReturnValueOnce(value: T): Mock<T, Y>;
    }
  }
}

// Types for Mongoose mocks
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
  mockImplementation?: jest.Mock;
}

// Types for test data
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

// Types for calculation results
export interface MockBalanceResult {
  accountId: string;
  calculatedBalance: number;
  transactionCount: number;
  lastTransactionDate: Date;
  method: string;
}

// Types for strategy objects
export interface MockStrategy {
  calculate: jest.Mock;
  getName: jest.Mock;
}

// Types for transaction factory data
export interface MockTransactionFactoryData {
  accountId: string;
  type: 'deposit' | 'withdraw' | 'transfer';
  amount: number;
  description: string;
  targetAccountId?: string;
  currency?: string;
}

// Types for command results
export interface MockCommandResult {
  success: boolean;
  data?: any;
  error?: string;
} 
