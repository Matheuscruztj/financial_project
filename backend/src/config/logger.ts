import winston from 'winston';
import path from 'path';

// Structured logging configuration for Loki
const logFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    return JSON.stringify({
      timestamp,
      level,
      message,
      ...meta,
      service: 'investment-portfolio-api',
      environment: process.env.NODE_ENV || 'development'
    });
  })
);

// Logger configuration
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  defaultMeta: {
    service: 'investment-portfolio-api',
    version: '1.0.0'
  },
  transports: [
    // Console for development
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    // File transport for error logs
    new winston.transports.File({
      filename: path.join(process.cwd(), 'logs', 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    // File transport for all logs
    new winston.transports.File({
      filename: path.join(process.cwd(), 'logs', 'combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5
    })
  ]
});

// Create structured logs with context
export function createLogger(context: string) {
  return {
    info: (message: string, meta?: any) => {
      logger.info(message, { context, ...meta });
    },
    error: (message: string, error?: Error, meta?: any) => {
      logger.error(message, { 
        context, 
        error: error?.message, 
        stack: error?.stack,
        ...meta 
      });
    },
    warn: (message: string, meta?: any) => {
      logger.warn(message, { context, ...meta });
    },
    debug: (message: string, meta?: any) => {
      logger.debug(message, { context, ...meta });
    },
    // Transaction-specific log
    transaction: (type: string, amount: number, accountId: string, userId: string, meta?: any) => {
      logger.info('Transaction processed', {
        context,
        transactionType: type,
        amount,
        accountId,
        userId,
        ...meta
      });
    },
    // Authentication-specific log
    auth: (action: string, userId: string, success: boolean, meta?: any) => {
      logger.info('Authentication event', {
        context,
        authAction: action,
        userId,
        success,
        ...meta
      });
    },
    // Performance-specific log
    performance: (operation: string, duration: number, meta?: any) => {
      logger.info('Performance metric', {
        context,
        operation,
        duration,
        ...meta
      });
    }
  };
}

// Default logger
export const defaultLogger = createLogger('default');

// Module-specific loggers
export const authLogger = createLogger('auth');
export const transactionLogger = createLogger('transaction');
export const accountLogger = createLogger('account');
export const investmentLogger = createLogger('investment');
export const websocketLogger = createLogger('websocket');
export const databaseLogger = createLogger('database');

export default logger; 
