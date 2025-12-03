import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { User } from '../models/User';
import { RefreshToken } from '../models/RefreshToken';
import logger from '../config/logger';

interface AuthRequest extends Request {
  user?: any;
}

interface JWTPayload {
  userId: string;
  iat: number;
  exp: number;
}

export const authMiddleware = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      res.status(401).json({
        extra: null,
        message: "Access denied. No token provided.",
        messageId: "auth.no_token",
        statusCode: 401,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as JWTPayload;
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      res.status(401).json({
        extra: null,
        message: "Invalid token. User not found.",
        messageId: "auth.invalid_token",
        statusCode: 401,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    logger.error('Auth middleware error:', error);
    res.status(401).json({
      extra: null,
      message: "Invalid token.",
      messageId: "auth.invalid_token",
      statusCode: 401,
      traceID: req.headers['x-trace-id'] || ''
    });
  }
};

export const generateAccessToken = (userId: string): string => {
  return jwt.sign({ userId }, process.env.JWT_SECRET || 'fallback-secret', {
    expiresIn: '15m' // Short lived access token
  });
};

export const generateRefreshToken = (): string => {
  return crypto.randomBytes(64).toString('hex');
};

export const createTokenPair = async (userId: string): Promise<{ accessToken: string; refreshToken: string }> => {
  const accessToken = generateAccessToken(userId);
  const refreshToken = generateRefreshToken();

  // Save refresh token to database
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30); // 30 days

  try {
    await RefreshToken.create({
      userId,
      token: refreshToken,
      expiresAt
    });
  } catch (err) {
    logger.error('Error saving refresh token, proceeding without persistence:', err);
  }

  return { accessToken, refreshToken };
};

export const verifyRefreshToken = async (refreshToken: string): Promise<string | null> => {
  try {
    const tokenDoc = await RefreshToken.findOne({
      token: refreshToken,
      isRevoked: false,
      expiresAt: { $gt: new Date() }
    });

    if (!tokenDoc) {
      return null;
    }

    return tokenDoc.userId.toString();
  } catch (error) {
    logger.error('Error verifying refresh token:', error);
    return null;
  }
};

export const revokeRefreshToken = async (refreshToken: string): Promise<void> => {
  try {
    await RefreshToken.updateOne(
      { token: refreshToken },
      { isRevoked: true }
    );
  } catch (error) {
    logger.error('Error revoking refresh token:', error);
  }
};

// Legacy function for backward compatibility
export const generateToken = (userId: string): string => {
  return generateAccessToken(userId);
}; 
