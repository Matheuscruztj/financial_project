// Types for mock models used in tests
export interface MockUser {
  _id: string;
  name: string;
  email: string;
  password?: string;
  createdAt: Date;
  updatedAt?: Date;
  comparePassword?: jest.Mock<any>;
  save?: jest.Mock<any>;
}

export interface MockAccount {
  _id: string;
  userId: string;
  type: string;
  currency: string;
  balance: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockTransaction {
  _id: string;
  accountId: string;
  type: string;
  amount: number;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockInvestment {
  _id: string;
  accountId: string;
  assetType: string;
  symbol: string;
  amountInvested: number;
  quantity: number;
  purchasePrice: number;
  createdAt: Date;
  updatedAt: Date;
}

export type MockModel<T> = jest.Mock<any> & {
  findOne: jest.Mock<any>;
  findById: jest.Mock<any>;
  create: jest.Mock<any>;
  updateOne: jest.Mock<any>;
  deleteOne: jest.Mock<any>;
  aggregate: jest.Mock<any>;
  countDocuments: jest.Mock<any>;
  distinct: jest.Mock<any>;
}; 