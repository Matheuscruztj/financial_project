import { Request, Response, NextFunction } from 'express';
import logger from '../config/logger';

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
  messageId?: string;
}

export const errorHandler = (
  error: AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const statusCode = error.statusCode || 500;
  const message = error.message || 'Internal Server Error';
  const messageId = error.messageId || 'server.internal_error';

  // Log error
  logger.error('Error occurred:', {
    error: message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    messageId
  });

  // Don't leak error details in production
  const errorResponse = {
    extra: process.env.NODE_ENV === 'development' ? { stack: error.stack } : null,
    message: statusCode === 500 ? 'Internal Server Error' : message,
    messageId,
    statusCode,
    traceID: req.headers['x-trace-id'] || ''
  };

  res.status(statusCode).json(errorResponse);
};

export const createError = (message: string, statusCode: number = 500, messageId?: string): AppError => {
  const error = new Error(message) as AppError;
  error.statusCode = statusCode;
  error.isOperational = true;
  error.messageId = messageId;
  return error;
}; 