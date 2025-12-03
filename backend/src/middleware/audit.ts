import { Request, Response, NextFunction } from 'express';
import { AuditLog } from '../models/AuditLog';
import logger from '../config/logger';

interface AuthRequest extends Request {
  user?: any;
}

export const auditMiddleware = (action: string, resourceType: string) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    const originalSend = res.send;
    
    res.send = function(data) {
      // Log audit after response is sent
      setTimeout(async () => {
        try {
          if (req.user) {
            await AuditLog.create({
              action,
              userId: req.user._id,
              resourceType,
              resourceId: req.params.id,
              payload: {
                method: req.method,
                url: req.url,
                body: req.body,
                params: req.params,
                query: req.query,
                responseStatus: res.statusCode
              },
              ipAddress: req.ip,
              userAgent: req.get('User-Agent')
            });
          }
        } catch (error) {
          logger.error('Audit log creation failed:', error);
        }
      }, 0);

      return originalSend.call(this, data);
    };

    next();
  };
}; 