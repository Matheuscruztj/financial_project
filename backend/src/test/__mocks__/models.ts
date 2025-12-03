import { jest } from '@jest/globals';
import type { MockUser, MockAccount, MockTransaction, MockInvestment, MockModel } from '../types/mock-models';

// Helper function to create properly typed mocks
const createMock = () => jest.fn();

// Mock for Mongoose models
const mockUser: MockUser = {
  _id: '507f1f77bcf86cd799439011',
  name: 'Test User',
  email: 'test@example.com',
  password: 'hashedPassword123',
  createdAt: new Date(),
  updatedAt: new Date(),
  comparePassword: createMock().mockResolvedValue(true),
  save: createMock().mockResolvedValue(true)
};

const mockAccount: MockAccount = {
  _id: '507f1f77bcf86cd799439012',
  userId: '507f1f77bcf86cd799439011',
  type: 'checking',
  currency: 'BRL',
  balance: 1000.00,
  createdAt: new Date(),
  updatedAt: new Date()
};

const mockTransaction: MockTransaction = {
  _id: '507f1f77bcf86cd799439013',
  accountId: '507f1f77bcf86cd799439012',
  type: 'deposit',
  amount: 100.00,
  description: 'Test transaction',
  createdAt: new Date(),
  updatedAt: new Date()
};

const mockInvestment: MockInvestment = {
  _id: '507f1f77bcf86cd799439014',
  accountId: '507f1f77bcf86cd799439012',
  assetType: 'stock',
  symbol: 'PETR4',
  amountInvested: 1000.00,
  quantity: 100,
  purchasePrice: 10.00,
  createdAt: new Date(),
  updatedAt: new Date()
};

// Mock Mongoose model methods
function createMockModel<T>(mockData: T): MockModel<T> {
  const mockModel = jest.fn().mockImplementation(() => ({
    ...mockData,
    save: createMock().mockResolvedValue(mockData)
  })) as any;

  mockModel.findOne = createMock();
  mockModel.findById = createMock();
  mockModel.create = createMock();
  mockModel.updateOne = createMock();
  mockModel.deleteOne = createMock();
  mockModel.aggregate = createMock();
  mockModel.countDocuments = createMock();
  mockModel.distinct = createMock();

  return mockModel as MockModel<T>;
}

// Export mock models
export const User: MockModel<MockUser> = createMockModel<MockUser>(mockUser);
export const Account: MockModel<MockAccount> = createMockModel<MockAccount>(mockAccount);
export const Transaction: MockModel<MockTransaction> = createMockModel<MockTransaction>(mockTransaction);
export const Investment: MockModel<MockInvestment> = createMockModel<MockInvestment>(mockInvestment);

// Export mock data for tests
export const mockData = {
  user: mockUser,
  account: mockAccount,
  transaction: mockTransaction,
  investment: mockInvestment
};

// Mock do modelo RefreshToken
export const mockRefreshToken = {
  find: createMock(),
  findOne: createMock(),
  findById: createMock(),
  aggregate: createMock(),
  save: createMock(),
  create: createMock(),
  deleteOne: createMock(),
  deleteMany: createMock(),
  updateOne: createMock(),
  updateMany: createMock(),
  countDocuments: createMock(),
  distinct: createMock(),
  exec: createMock()
};

// Mock do modelo ScheduledTransaction
export const mockScheduledTransaction = {
  find: createMock(),
  findOne: createMock(),
  findById: createMock(),
  aggregate: createMock(),
  save: createMock(),
  create: createMock(),
  deleteOne: createMock(),
  deleteMany: createMock(),
  updateOne: createMock(),
  updateMany: createMock(),
  countDocuments: createMock(),
  distinct: createMock(),
  exec: createMock()
};

export const mockAuditLog = {
  find: createMock(),
  findOne: createMock(),
  findById: createMock(),
  save: createMock(),
  create: createMock()
}; 