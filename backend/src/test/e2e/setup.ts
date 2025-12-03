import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { Server } from 'http';
import { beforeAll, afterEach, afterAll } from '@jest/globals';

let mongoServer: MongoMemoryServer;
let server: Server;

// ============================================================================
// CONSOLE MOCKING FOR E2E TESTS
// ============================================================================

// Mock console to reduce noise in E2E tests
const originalConsole = { ...console };
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  trace: jest.fn(),
  dir: jest.fn(),
  dirxml: jest.fn(),
  group: jest.fn(),
  groupCollapsed: jest.fn(),
  groupEnd: jest.fn(),
  time: jest.fn(),
  timeLog: jest.fn(),
  timeEnd: jest.fn(),
  count: jest.fn(),
  countReset: jest.fn(),
  clear: jest.fn(),
  table: jest.fn(),
  assert: jest.fn(),
  profile: jest.fn(),
  profileEnd: jest.fn(),
  timeStamp: jest.fn(),
} as Console;

// ============================================================================
// GLOBAL SETUP FOR E2E TESTS
// ============================================================================

beforeAll(async () => {
  // Configure environment variables for testing
  process.env.NODE_ENV = 'test';
  process.env.ENABLE_TELEMETRY = 'false';
  process.env.JWT_SECRET = 'test-jwt-secret-key';
  process.env.RABBITMQ_URL = 'amqp://localhost:5672';
  process.env.PORT = '0'; // Use random port for tests
  process.env.DISABLE_RATE_LIMIT = 'true';
  
  // Start MongoDB in memory
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  process.env.MONGODB_URI = mongoUri;
  
  // Connect to test database
  await mongoose.connect(mongoUri);
  
  // Start test server
  const { app } = require('../../index');
  server = app.listen(0); // Port 0 to use random port
  
  // Wait for server to be ready
  await new Promise<void>((resolve) => {
    server.on('listening', () => resolve());
  });
}, 60000); // Increased timeout to 60 seconds

// ============================================================================
// TEST CLEANUP
// ============================================================================

// Clean data after each test
afterEach(async () => {
  const collections = mongoose.connection.collections;
  
  for (const key in collections) {
    const collection = collections[key];
    if (collection) {
      await collection.deleteMany({});
    }
  }
});

// Clean and close connections after all tests
afterAll(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
  
  if (mongoServer) {
    await mongoServer.stop();
  }
  
  // Restore console
  global.console = originalConsole;
}, 60000); // Increased timeout to 60 seconds

// ============================================================================
// TEST UTILITIES
// ============================================================================

// Helper function to get test server
export const getTestServer = () => {
  if (!server) {
    throw new Error('Server not initialized. Make sure beforeAll has run.');
  }
  return request(server);
};

// Helper function to create a test user
export const createTestUser = async (userData: {
  name: string;
  email: string;
  password: string;
}) => {
  const response = await getTestServer()
    .post('/api/auth/register')
    .send(userData);
  
  return response.body;
};

// Helper function to login and get token
export const loginTestUser = async (credentials: {
  email: string;
  password: string;
}) => {
  const response = await getTestServer()
    .post('/api/auth/login')
    .send(credentials);
  
  return response.body;
};

// Helper function to get authenticated token
export const getAuthToken = async (userData: {
  name: string;
  email: string;
  password: string;
}) => {
  await createTestUser(userData);
  const loginResponse = await loginTestUser({
    email: userData.email,
    password: userData.password
  });
  
  return loginResponse.accessToken;
};

// Helper function to create a test account
export const createTestAccount = async (token: string, accountData: {
  type: string;
  currency: string;
  balance?: number;
  creditLimit?: number;
}) => {
  const response = await getTestServer()
    .post('/api/accounts')
    .set('Authorization', `Bearer ${token}`)
    .send(accountData);
  return response.body;
};

// Helper function to create a test transaction
export const createTestTransaction = async (token: string, transactionData: {
  accountId: string;
  type: string;
  amount: number;
  description: string;
  targetAccountId?: string;
}) => {
  const response = await getTestServer()
    .post('/api/transactions')
    .set('Authorization', `Bearer ${token}`)
    .send(transactionData);
  
  return response.body;
};

// Helper function to create a test investment
export const createTestInvestment = async (token: string, investmentData: {
  accountId: string;
  assetType: string;
  symbol: string;
  amountInvested: number;
  quantity: number;
  purchasePrice: number;
}) => {
  const response = await getTestServer()
    .post('/api/investments')
    .set('Authorization', `Bearer ${token}`)
    .send(investmentData);
  
  return response.body;
};

// Helper function to create a test scheduled transaction
export const createTestScheduledTransaction = async (token: string, scheduledTransactionData: {
  accountId: string;
  type: string;
  amount: number;
  description: string;
  scheduledDate: string;
}) => {
  const response = await getTestServer()
    .post('/api/scheduled-transactions')
    .set('Authorization', `Bearer ${token}`)
    .send(scheduledTransactionData);
  
  return response.body;
};

// ============================================================================
// TEST DATA
// ============================================================================

// Standard test data
export const testData = {
  users: {
    valid: {
      name: 'João Silva',
      email: 'joao@test.com',
      password: 'TestPass123'
    },
    second: {
      name: 'Maria Santos',
      email: 'maria@test.com',
      password: 'TestPass123'
    }
  },
  accounts: {
    checking: {
      type: 'checking',
      currency: 'BRL',
      balance: 1000.00
    },
    investment: {
      type: 'investment',
      currency: 'BRL',
      balance: 10000.00
    },
    credit: {
      type: 'credit',
      currency: 'BRL',
      creditLimit: 2000.00
    }
  },
  transactions: {
    deposit: {
      type: 'deposit',
      amount: 500.00,
      description: 'Depósito teste'
    },
    withdraw: {
      type: 'withdraw',
      amount: 100.00,
      description: 'Saque teste'
    },
    transfer: {
      type: 'transfer',
      amount: 200.00,
      description: 'Transferência teste'
    }
  },
  investments: {
    stock: {
      assetType: 'stock',
      symbol: 'PETR4',
      amountInvested: 1000.00,
      quantity: 100,
      purchasePrice: 10.00
    },
    cdb: {
      assetType: 'cdb',
      symbol: 'CDB001',
      amountInvested: 5000.00,
      quantity: 1,
      purchasePrice: 5000.00
    }
  },
  scheduledTransactions: {
    deposit: {
      type: 'deposit',
      amount: 1000.00,
      description: 'Salário mensal',
      scheduledDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // Tomorrow
    }
  }
};

// Test configuration
export const testConfig = {
  timeout: 60000,
  retries: 3,
  baseUrl: 'http://localhost:3000'
}; 
