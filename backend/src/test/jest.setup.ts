import { jest } from '@jest/globals';
import { TransactionService } from '../services/TransactionService';

// ============================================================================
// ENVIRONMENT SETUP
// ============================================================================

// Configure environment variables for testing
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key';
process.env.ENABLE_TELEMETRY = 'false';
process.env.RABBITMQ_URL = 'amqp://localhost:5672';
process.env.MONGODB_URI = 'mongodb://localhost:27017/test';
process.env.PORT = '0'; // Use random port for tests

// ============================================================================
// CONSOLE MOCKING - SILENCE ALL CONSOLE OUTPUT DURING TESTS
// ============================================================================

// Mock console to reduce noise in tests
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
// OBSERVABILITY TOOLS MOCKING
// ============================================================================

// Mock OpenTelemetry and all telemetry tools
jest.mock('@opentelemetry/api', () => ({
  trace: {
    getTracer: jest.fn(() => ({
      startSpan: jest.fn(() => ({
        setAttribute: jest.fn(),
        setStatus: jest.fn(),
        end: jest.fn(),
      })),
      startActiveSpan: jest.fn((name: string, fn: () => void) => fn()),
    })),
    setSpan: jest.fn(),
    getActiveSpan: jest.fn(() => ({
      setAttribute: jest.fn(),
      setStatus: jest.fn(),
      end: jest.fn(),
    })),
  },
  metrics: {
    getMeter: jest.fn(() => ({
      createCounter: jest.fn(() => ({
        add: jest.fn(),
      })),
      createHistogram: jest.fn(() => ({
        record: jest.fn(),
      })),
      createUpDownCounter: jest.fn(() => ({
        add: jest.fn(),
      })),
    })),
  },
  context: {
    active: jest.fn(() => ({})),
    with: jest.fn((ctx: any, fn: () => void) => fn()),
  },
}));

jest.mock('@opentelemetry/sdk-node', () => ({
  NodeSDK: jest.fn().mockImplementation(() => ({
    start: jest.fn(),
    shutdown: jest.fn(),
  })),
}));

jest.mock('@opentelemetry/auto-instrumentations-node', () => ({
  getNodeAutoInstrumentations: jest.fn(() => []),
}));

jest.mock('@opentelemetry/exporter-prometheus', () => ({
  PrometheusExporter: jest.fn().mockImplementation(() => ({
    getMetricsRequestHandler: jest.fn(() => (req: any, res: any) => res.json({})),
  })),
}));

jest.mock('@opentelemetry/exporter-trace-otlp-http', () => ({
  OTLPTraceExporter: jest.fn(),
}));

// ============================================================================
// APPLICATION SPECIFIC MOCKS
// ============================================================================

// Mock logger
jest.mock('../config/logger', () => ({
  __esModule: true,
  default: {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
    transaction: jest.fn(),
    auth: jest.fn(),
    performance: jest.fn(),
    child: jest.fn(() => ({
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
      debug: jest.fn(),
    })),
  }
}));

// Mock telemetry setup
jest.mock('../config/telemetry', () => ({
  setupTelemetry: jest.fn(() => {
    // Do nothing - telemetry is disabled in tests
  }),
}));

// Mock metrics
jest.mock('../config/metrics', () => ({
  metricsMiddleware: jest.fn((req: any, res: any, next: any) => next()),
  createMetrics: jest.fn(() => ({
    httpRequestDuration: {
      observe: jest.fn()
    },
    httpRequestTotal: {
      inc: jest.fn()
    },
    activeConnections: {
      set: jest.fn()
    },
    databaseQueryDuration: {
      observe: jest.fn()
    },
    cacheHitRatio: {
      observe: jest.fn()
    }
  })),
  recordAuthenticationAttempt: jest.fn(),
}));

// Mock message queue
jest.mock('../services/messageQueue', () => ({
  setupMessageQueue: jest.fn(() => Promise.resolve()),
  publishMessage: jest.fn(() => Promise.resolve()),
  subscribeToQueue: jest.fn(() => Promise.resolve()),
}));

// Mock websocket
jest.mock('../services/websocket', () => ({
  setupWebSocket: jest.fn(),
  broadcastToUser: jest.fn(),
  broadcastToAll: jest.fn(),
}));

// Mock scheduled transaction executor
jest.mock('../services/scheduledTransactionExecutor', () => ({
  scheduledTransactionExecutor: {
    setIO: jest.fn(),
    stop: jest.fn(),
    start: jest.fn(),
    processScheduledTransactions: jest.fn(),
  },
}));

// Mock audit middleware
jest.mock('../middleware/audit', () => ({
  auditMiddleware: jest.fn(() => (req: any, res: any, next: any) => next()),
}));

// Mock database connection
// Do not mock database module here; integration tests rely on real connection

// Mock Redis
jest.mock('redis', () => ({
  createClient: jest.fn(() => ({
    connect: jest.fn(() => Promise.resolve()),
    disconnect: jest.fn(() => Promise.resolve()),
    get: jest.fn(() => Promise.resolve(null)),
    set: jest.fn(() => Promise.resolve()),
    del: jest.fn(() => Promise.resolve()),
    exists: jest.fn(() => Promise.resolve(0)),
    expire: jest.fn(() => Promise.resolve()),
    on: jest.fn(),
  })),
}));

// Mock RabbitMQ
jest.mock('amqplib', () => ({
  connect: jest.fn(() => Promise.resolve({
    createChannel: jest.fn(() => Promise.resolve({
      assertQueue: jest.fn(() => Promise.resolve()),
      sendToQueue: jest.fn(() => Promise.resolve()),
      consume: jest.fn(() => Promise.resolve()),
      close: jest.fn(() => Promise.resolve()),
    })),
    close: jest.fn(() => Promise.resolve()),
  })),
}));

// ============================================================================
// TEST UTILITIES
// ============================================================================

// Global test utilities
(global as any).testUtils = {
  // Restore console for debugging when needed
  restoreConsole: () => {
    global.console = originalConsole;
  },
  
  // Mock console for specific tests
  mockConsole: () => {
    global.console = {
      ...console,
      log: jest.fn(),
      debug: jest.fn(),
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    };
  },
  
  // Clear all mocks
  clearAllMocks: () => {
    jest.clearAllMocks();
  },
  
  // Wait for async operations
  wait: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)),
};

// ============================================================================
// GLOBAL TEST CONFIGURATION
// ============================================================================

// Increase timeout for all tests
jest.setTimeout(30000);

// Global beforeAll and afterAll hooks
beforeAll(() => {
  // Ensure telemetry is disabled
  process.env.ENABLE_TELEMETRY = 'false';
});

afterAll(() => {
  // Cleanup
  jest.restoreAllMocks();
});

TransactionService.initialize();

// ============================================================================
// CUSTOM MATCHERS (if needed)
// ============================================================================

expect.extend({
  toBeValidObjectId(received) {
    const pass = typeof received === 'string' && /^[0-9a-fA-F]{24}$/.test(received);
    if (pass) {
      return {
        message: () => `expected ${received} not to be a valid ObjectId`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be a valid ObjectId`,
        pass: false,
      };
    }
  },
}); 
