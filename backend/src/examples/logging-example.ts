import { createLogger } from '../config/logger';

// Example of using structured logs for Loki

// Context-specific loggers
const authLogger = createLogger('auth');
const transactionLogger = createLogger('transaction');
const accountLogger = createLogger('account');
const investmentLogger = createLogger('investment');
const websocketLogger = createLogger('websocket');
const databaseLogger = createLogger('database');

// Authentication example function
export function loginExample(email: string, success: boolean, userId?: string) {
  if (success) {
    authLogger.auth('login', userId!, true, {
      email,
      ip: '192.168.1.1',
      userAgent: 'Mozilla/5.0...'
    });
  } else {
    authLogger.auth('login', 'unknown', false, {
      email,
      ip: '192.168.1.1',
      reason: 'Invalid credentials'
    });
  }
}

// Transaction example function
export function transactionExample(
  type: string,
  amount: number,
  accountId: string,
  userId: string,
  success: boolean
) {
  if (success) {
    transactionLogger.transaction(type, amount, accountId, userId, {
      source: 'api',
      timestamp: new Date().toISOString()
    });
  } else {
    transactionLogger.error('Transaction failed', new Error('Insufficient funds'), {
      type,
      amount,
      accountId,
      userId,
      reason: 'Insufficient funds'
    });
  }
}

// Performance example function
export function databaseQueryExample(collection: string, operation: string, duration: number) {
  databaseLogger.performance(`${collection}_${operation}`, duration, {
    collection,
    operation,
    database: 'mongodb'
  });
}

// WebSocket example function
export function websocketEventExample(event: string, userId: string, data: any) {
  websocketLogger.info(`WebSocket event: ${event}`, {
    userId,
    event,
    dataSize: JSON.stringify(data).length,
    timestamp: new Date().toISOString()
  });
}

// Investment example function
export function investmentExample(
  action: string,
  assetType: string,
  amount: number,
  userId: string
) {
  investmentLogger.info(`Investment ${action}`, {
    action,
    assetType,
    amount,
    userId,
    timestamp: new Date().toISOString()
  });
}

// Account example function
export function accountExample(
  action: string,
  accountId: string,
  accountType: string,
  userId: string
) {
  accountLogger.info(`Account ${action}`, {
    action,
    accountId,
    accountType,
    userId,
    timestamp: new Date().toISOString()
  });
}

// Example usage in an Express controller
export function controllerExample(req: any, res: any) {
  const startTime = Date.now();
  
  try {
    // Simulate operation
    const result = { success: true, data: 'example' };
    
    // Success log
    transactionLogger.info('Controller operation completed', {
      method: req.method,
      path: req.path,
      userId: req.user?.id,
      duration: Date.now() - startTime
    });
    
    res.json(result);
  } catch (error) {
    // Error log
    transactionLogger.error('Controller operation failed', error as Error, {
      method: req.method,
      path: req.path,
      userId: req.user?.id,
      duration: Date.now() - startTime
    });
    
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Logging middleware example
export function loggingMiddleware(req: any, res: any, next: any) {
  const startTime = Date.now();
  
  // Request log
  const logger = createLogger('http');
  logger.info('HTTP Request', {
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });
  
  // Intercept response
  const originalSend = res.send;
  res.send = function(data: any) {
    const duration = Date.now() - startTime;
    
    logger.info('HTTP Response', {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration,
      responseSize: JSON.stringify(data).length
    });
    
    originalSend.call(this, data);
  };
  
  next();
}

// Exemplo de uso
if (require.main === module) {
  console.log('Exemplos de logging estruturado:');
  
  // Test different log types
  loginExample('user@example.com', true, 'user123');
  loginExample('invalid@example.com', false);
  
  transactionExample('deposit', 1000.00, 'account123', 'user123', true);
  transactionExample('withdraw', 500.00, 'account123', 'user123', false);
  
  databaseQueryExample('transactions', 'find', 150);
  websocketEventExample('balance_update', 'user123', { balance: 1500.00 });
  investmentExample('buy', 'stock', 500.00, 'user123');
  accountExample('create', 'account456', 'checking', 'user123');
  
  console.log('Structured logs generated. Check log files or Loki.');
} 
