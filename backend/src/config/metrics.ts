import { register, Counter, Histogram, Gauge } from 'prom-client';

// Configurar o registro do Prometheus
register.setDefaultLabels({
  app: 'investment-portfolio-api',
  version: '1.0.0',
});

// HTTP metrics
export const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10],
});

export const httpRequestTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
});

// Business metrics
export const transactionCounter = new Counter({
  name: 'transactions_total',
  help: 'Total number of transactions',
  labelNames: ['type', 'status', 'account_type'],
});

export const transactionAmount = new Histogram({
  name: 'transaction_amount',
  help: 'Transaction amounts',
  labelNames: ['type', 'account_type'],
  buckets: [10, 50, 100, 500, 1000, 5000, 10000, 50000, 100000],
});

export const accountBalance = new Gauge({
  name: 'account_balance',
  help: 'Current account balance',
  labelNames: ['account_id', 'account_type', 'user_id'],
});

export const activeUsers = new Gauge({
  name: 'active_users',
  help: 'Number of active users',
});

export const scheduledTransactionExecutions = new Counter({
  name: 'scheduled_transaction_executions_total',
  help: 'Total number of scheduled transaction executions',
  labelNames: ['status'],
});

export const investmentValue = new Gauge({
  name: 'investment_value',
  help: 'Current investment value',
  labelNames: ['investment_id', 'asset_type', 'account_id'],
});

// Database metrics
export const databaseOperationDuration = new Histogram({
  name: 'database_operation_duration_seconds',
  help: 'Duration of database operations in seconds',
  labelNames: ['operation', 'collection'],
  buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5],
});

export const databaseOperationsTotal = new Counter({
  name: 'database_operations_total',
  help: 'Total number of database operations',
  labelNames: ['operation', 'collection', 'status'],
});

// Cache metrics
export const cacheHits = new Counter({
  name: 'cache_hits_total',
  help: 'Total number of cache hits',
  labelNames: ['cache_type'],
});

export const cacheMisses = new Counter({
  name: 'cache_misses_total',
  help: 'Total number of cache misses',
  labelNames: ['cache_type'],
});

export const cacheSize = new Gauge({
  name: 'cache_size',
  help: 'Current cache size',
  labelNames: ['cache_type'],
});

// WebSocket metrics
export const websocketConnections = new Gauge({
  name: 'websocket_connections',
  help: 'Number of active WebSocket connections',
  labelNames: ['user_id'],
});

export const websocketMessages = new Counter({
  name: 'websocket_messages_total',
  help: 'Total number of WebSocket messages',
  labelNames: ['event_type', 'direction'],
});

// Authentication metrics
export const authenticationAttempts = new Counter({
  name: 'authentication_attempts_total',
  help: 'Total number of authentication attempts',
  labelNames: ['method', 'status'],
});

export const activeTokens = new Gauge({
  name: 'active_tokens',
  help: 'Number of active JWT tokens',
  labelNames: ['token_type'],
});

// Error metrics
export const errorCounter = new Counter({
  name: 'errors_total',
  help: 'Total number of errors',
  labelNames: ['type', 'code', 'route'],
});

// Performance metrics
export const memoryUsage = new Gauge({
  name: 'memory_usage_bytes',
  help: 'Memory usage in bytes',
  labelNames: ['type'],
});

export const cpuUsage = new Gauge({
  name: 'cpu_usage_percent',
  help: 'CPU usage percentage',
});

// Function to update system metrics
export function updateSystemMetrics() {
  const memUsage = process.memoryUsage();
  
  memoryUsage.set({ type: 'rss' }, memUsage.rss);
  memoryUsage.set({ type: 'heapTotal' }, memUsage.heapTotal);
  memoryUsage.set({ type: 'heapUsed' }, memUsage.heapUsed);
  memoryUsage.set({ type: 'external' }, memUsage.external);
  
  // CPU usage (simplificado - em produção usar uma biblioteca mais robusta)
  const startUsage = process.cpuUsage();
  setTimeout(() => {
    const endUsage = process.cpuUsage(startUsage);
    const cpuPercent = (endUsage.user + endUsage.system) / 1000000; // Convert to seconds
    cpuUsage.set(cpuPercent);
  }, 100);
}

// Function to get all metrics
export async function getMetrics() {
  return await register.metrics();
}

// Function to clear metrics (useful for tests)
export function clearMetrics() {
  register.clear();
}

// Middleware para métricas HTTP
export function metricsMiddleware(req: any, res: any, next: any) {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    const route = req.route?.path || req.path || 'unknown';
    
    httpRequestDuration
      .labels(req.method, route, res.statusCode.toString())
      .observe(duration);
    
    httpRequestTotal
      .labels(req.method, route, res.statusCode.toString())
      .inc();
  });
  
  next();
}

// Function to record transaction
export function recordTransaction(type: string, status: string, accountType: string, amount?: number) {
  transactionCounter.labels(type, status, accountType).inc();
  
  if (amount) {
    transactionAmount.labels(type, accountType).observe(amount);
  }
}

// Function to update account balance
export function updateAccountBalance(accountId: string, accountType: string, userId: string, balance: number) {
  accountBalance.labels(accountId, accountType, userId).set(balance);
}

// Function to record error
export function recordError(type: string, code: string, route: string) {
  errorCounter.labels(type, code, route).inc();
}

// Function to record database operation
export function recordDatabaseOperation(operation: string, collection: string, status: string, duration?: number) {
  databaseOperationsTotal.labels(operation, collection, status).inc();
  
  if (duration) {
    databaseOperationDuration.labels(operation, collection).observe(duration);
  }
}

// Function to record cache hit/miss
export function recordCacheHit(cacheType: string) {
  cacheHits.labels(cacheType).inc();
}

export function recordCacheMiss(cacheType: string) {
  cacheMisses.labels(cacheType).inc();
}

// Function to update WebSocket connections
export function updateWebSocketConnections(userId: string, count: number) {
  websocketConnections.labels(userId).set(count);
}

// Function to record WebSocket message
export function recordWebSocketMessage(eventType: string, direction: 'in' | 'out') {
  websocketMessages.labels(eventType, direction).inc();
}

// Function to record authentication attempt
export function recordAuthenticationAttempt(method: string, status: 'success' | 'failure') {
  authenticationAttempts.labels(method, status).inc();
}

// Function to update active tokens
export function updateActiveTokens(tokenType: 'access' | 'refresh', count: number) {
  activeTokens.labels(tokenType).set(count);
} 
