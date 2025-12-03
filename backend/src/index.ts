import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';

import { connectDatabase, checkTransactionSupport } from './config/database';
import logger from './config/logger';
import { errorHandler } from './middleware/errorHandler';
import { authMiddleware } from './middleware/auth';
import { auditMiddleware } from './middleware/audit';
import { specs } from './config/swagger';
import { setupTelemetry } from './config/telemetry';
import { metricsMiddleware } from './config/metrics';

// Routes
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import accountRoutes from './routes/accounts';
import transactionRoutes from './routes/transactions';
import scheduledTransactionRoutes from './routes/scheduledTransactions';
import investmentRoutes from './routes/investments';
import dashboardRoutes from './routes/dashboard';
import aggregationRoutes from './routes/aggregation';
import metricsRoutes from './routes/metrics';
import assetsRoutes from './routes/assets';
import portfolioRoutes from './routes/portfolio';

// Services
import { setupWebSocket } from './services/websocket';
import { setupMessageQueue } from './services/messageQueue';
import { scheduledTransactionExecutor } from './services/scheduledTransactionExecutor';
import { TransactionService } from './services/TransactionService';

dotenv.config();

// Setup OpenTelemetry (must be done before importing other modules)
if (process.env.ENABLE_TELEMETRY !== 'false') {
  setupTelemetry();
  logger.info('OpenTelemetry initialized');
}

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});
app.set('io', io);
TransactionService.initialize(io);

const PORT = process.env.PORT || 3000;

console.log(PORT);

import { globalLimiter } from './utils/rateLimit';

// Rate limiting is handled by the globalLimiter utility

// Middleware
app.use(helmet());
app.use(cors());
app.use(globalLimiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Metrics middleware (should come before logging to capture metrics)
app.use(metricsMiddleware);

// Logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });
  next();
});

// Swagger documentation (only in development)
if (process.env.NODE_ENV === 'development') {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'Investment Portfolio API'
  }));
}

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', authMiddleware, userRoutes);
app.use('/api/accounts', authMiddleware, accountRoutes);
app.use('/api/transactions', authMiddleware, transactionRoutes);
app.use('/api/scheduled-transactions', authMiddleware, scheduledTransactionRoutes);
app.use('/api/investments', authMiddleware, investmentRoutes);
app.use('/api/dashboard', authMiddleware, dashboardRoutes);
app.use('/api/aggregation', authMiddleware, aggregationRoutes);
app.use('/api/assets', authMiddleware, assetsRoutes);
app.use('/api/portfolio', authMiddleware, portfolioRoutes);

// Metrics routes (no auth so Prometheus can scrape)
app.use('/api', metricsRoutes);

// Health check (kept for compatibility)
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

async function startServer() {
  try {
    // Connect to database
    await connectDatabase();
    logger.info('Connected to MongoDB');

    // Check MongoDB transaction support
    const transactionSupport = await checkTransactionSupport();
    if (transactionSupport) {
      logger.info('✅ MongoDB transactions are supported and enabled');
    } else {
      logger.warn('⚠️ MongoDB transactions are not supported - running in fallback mode');
    }

    // Setup message queue
    await setupMessageQueue();
    logger.info('Message queue setup completed');

    // Setup WebSocket
    setupWebSocket(io);
    logger.info('WebSocket setup completed');

    // Start scheduled transaction executor
    scheduledTransactionExecutor.setIO(io);
    logger.info('Scheduled transaction executor started');

    // Start server
    server.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV}`);
      if (process.env.NODE_ENV === 'development') {
        logger.info(`API Documentation: http://localhost:${PORT}/api-docs`);
      }
      logger.info(`Metrics endpoint: http://localhost:${PORT}/api/metrics`);
      logger.info(`Health check: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  scheduledTransactionExecutor.stop();
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  scheduledTransactionExecutor.stop();
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

// Export app for testing
export { app }; 
