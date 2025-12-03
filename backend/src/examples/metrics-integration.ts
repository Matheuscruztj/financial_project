// Example of metrics integration in controllers and services
// This file demonstrates how to use custom metrics

import { 
  recordTransaction, 
  updateAccountBalance, 
  recordError, 
  recordDatabaseOperation,
  recordCacheHit,
  recordCacheMiss,
  recordAuthenticationAttempt,
  updateWebSocketConnections,
  recordWebSocketMessage
} from '../config/metrics';

// Example integration in a transaction controller
export class TransactionControllerExample {
  
  async createTransaction(req: any, res: any) {
    const startTime = Date.now();
    
    try {
      // Transaction creation logic
      const transaction = await this.processTransaction(req.body);
      
      // Record transaction metric
      recordTransaction(
        transaction.type, 
        'completed', 
        transaction.accountType, 
        transaction.amount
      );
      
      // Record database operation
      const dbDuration = (Date.now() - startTime) / 1000;
      recordDatabaseOperation('insert', 'transactions', 'success', dbDuration);
      
      res.status(201).json(transaction);
      
    } catch (error) {
      // Record error
      recordError('transaction_creation', '500', '/api/transactions');
      
      // Record failed transaction
      recordTransaction(
        req.body.type, 
        'failed', 
        req.body.accountType, 
        req.body.amount
      );
      
      res.status(500).json({ error: 'Failed to create transaction' });
    }
  }
  
  private async processTransaction(data: any) {
    // Processing simulation
    return {
      id: '123',
      type: data.type,
      amount: data.amount,
      accountType: data.accountType,
      status: 'completed'
    };
  }
}

// Example integration in a cache service
export class CacheServiceExample {
  
  async getCachedData(key: string) {
    try {
      const cachedData = await this.redis.get(key);
      
      if (cachedData) {
        recordCacheHit('redis');
        return JSON.parse(cachedData);
      } else {
        recordCacheMiss('redis');
        
        // Fetch data from database
        const data = await this.fetchFromDatabase(key);
        
        // Cache data
        await this.redis.setex(key, 3600, JSON.stringify(data));
        
        return data;
      }
    } catch (error) {
      recordError('cache_operation', '500', 'cache-service');
      throw error;
    }
  }
  
  private async fetchFromDatabase(key: string) {
    // Database fetch simulation
    return { data: 'example' };
  }
  
  private redis: any = {}; // Redis simulation
}

// Example integration in authentication
export class AuthServiceExample {
  
  async login(email: string, password: string) {
    try {
      // Authentication logic
      const user = await this.validateCredentials(email, password);
      
      if (user) {
        recordAuthenticationAttempt('login', 'success');
        
        // Update active users metric
        this.updateActiveUsersCount();
        
        return { token: 'jwt-token' };
      } else {
        recordAuthenticationAttempt('login', 'failure');
        throw new Error('Invalid credentials');
      }
    } catch (error) {
      recordError('authentication', '401', '/api/auth/login');
      throw error;
    }
  }
  
  private async validateCredentials(email: string, password: string) {
    // Validation simulation
    return email === 'test@example.com' && password === 'password';
  }
  
  private updateActiveUsersCount() {
    // Active users count simulation
    const activeCount = Math.floor(Math.random() * 100);
    // updateActiveUsers.set(activeCount); // This function does not exist in the current example
  }
}

// Example integration in WebSocket
export class WebSocketServiceExample {
  
  handleConnection(socket: any, userId: string) {
    // Record new connection
    this.updateConnectionCount(userId, 1);
    
    socket.on('disconnect', () => {
      // Record disconnection
      this.updateConnectionCount(userId, 0);
    });
    
    socket.on('message', (data: any) => {
      // Record received message
      recordWebSocketMessage(data.type, 'in');
      
      // Process message
      this.handleMessage(socket, data);
    });
  }
  
  private updateConnectionCount(userId: string, count: number) {
    updateWebSocketConnections(userId, count);
  }
  
  private handleMessage(socket: any, data: any) {
    // Processar mensagem e enviar resposta
    const response = { type: 'response', data: 'processed' };
    socket.emit('response', response);
    
    // Record sent message
    recordWebSocketMessage('response', 'out');
  }
}

// Example integration in account service
export class AccountServiceExample {
  
  async updateAccountBalance(accountId: string, userId: string, newBalance: number) {
    try {
      // Balance update logic
      await this.updateBalanceInDatabase(accountId, newBalance);
      
      // Update balance metric
      updateAccountBalance(accountId, 'checking', userId, newBalance);
      
      return { success: true };
    } catch (error) {
      recordError('balance_update', '500', 'account-service');
      throw error;
    }
  }
  
  private async updateBalanceInDatabase(accountId: string, balance: number) {
      // Database update simulation
    console.log(`Updating balance for account ${accountId} to ${balance}`);
  }
}

// Example middleware for custom metrics
export function customMetricsMiddleware(req: any, res: any, next: any) {
  const startTime = Date.now();
  
  // Add custom info to the request
  req.metricsStartTime = startTime;
  
  // Intercept response to add custom metrics
  const originalSend = res.send;
  res.send = function(data: any) {
    const duration = (Date.now() - startTime) / 1000;
    
    // Record custom metrics based on route
    if (req.path.includes('/transactions')) {
      recordDatabaseOperation('custom', 'transactions', res.statusCode < 400 ? 'success' : 'error', duration);
    }
    
    if (req.path.includes('/accounts')) {
      recordDatabaseOperation('custom', 'accounts', res.statusCode < 400 ? 'success' : 'error', duration);
    }
    
    originalSend.call(this, data);
  };
  
  next();
}

// Example usage in a real controller
export class RealControllerExample {
  
  constructor() {
    // Apply custom middleware
    this.router.use(customMetricsMiddleware);
  }
  
  async getAccountBalance(req: any, res: any) {
    try {
      const { accountId } = req.params;
      const { userId } = req.user;
      
      // Fetch balance from database
      const balance = await this.getBalanceFromDatabase(accountId);
      
      // Update balance metric
      updateAccountBalance(accountId, 'checking', userId, balance);
      
      res.json({ balance });
      
    } catch (error) {
      recordError('balance_retrieval', '500', '/api/accounts/:id/balance');
      res.status(500).json({ error: 'Failed to get balance' });
    }
  }
  
  private async getBalanceFromDatabase(accountId: string) {
      // Database fetch simulation
    return Math.random() * 10000;
  }
  
  private router: any = {}; // Router simulation
}

// Example configuration for metrics-based alerts
export const alertExamples = {
  // Alert for high error rate
  highErrorRate: {
    condition: 'rate(errors_total[5m]) > 0.05',
    message: 'Error rate is above 5%'
  },
  
  // Alert for high response time
  highResponseTime: {
    condition: 'histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) > 1',
    message: '95th percentile response time is above 1 second'
  },
  
  // Alert for many transactions failing
  highTransactionFailureRate: {
    condition: 'rate(transactions_total{status="failed"}[5m]) > 0.1',
    message: 'Transaction failure rate is above 10%'
  },
  
  // Alert for high memory usage
  highMemoryUsage: {
    condition: 'memory_usage_bytes{type="heapUsed"} > 1e9',
    message: 'Memory usage is above 1GB'
  }
};

// Example of useful Prometheus queries for dashboards
export const usefulQueries = {
  // Request rate by endpoint
  requestRateByEndpoint: 'rate(http_requests_total[5m]) by (route)',
  
  // Response time by endpoint
  responseTimeByEndpoint: 'histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) by (route)',
  
  // Transaction rate by type
  transactionRateByType: 'rate(transactions_total[5m]) by (type)',
  
  // Total balance of all accounts
  totalAccountBalance: 'sum(account_balance)',
  
  // Error rate by type
  errorRateByType: 'rate(errors_total[5m]) by (type)',
  
  // Memory usage by type
  memoryUsageByType: 'memory_usage_bytes by (type)',
  
  // Active WebSocket connections
  activeWebSocketConnections: 'sum(websocket_connections)',
  
  // Cache hit/miss rate
  cacheHitRate: 'rate(cache_hits_total[5m]) / (rate(cache_hits_total[5m]) + rate(cache_misses_total[5m]))'
}; 
