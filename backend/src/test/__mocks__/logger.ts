import { jest } from '@jest/globals';

const mockLogger = {
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn(),
  transaction: jest.fn(),
  auth: jest.fn(),
  performance: jest.fn()
};

export { mockLogger };
export default mockLogger; 