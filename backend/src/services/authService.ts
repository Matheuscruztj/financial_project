import { User } from '../models/User';
import { RefreshToken } from '../models/RefreshToken';
import { createTokenPair, verifyRefreshToken, revokeRefreshToken } from '../middleware/auth';
import logger from '../config/logger';
import { createError } from '../middleware/errorHandler';
import { recordAuthenticationAttempt } from '../config/metrics';

export interface AuthResult {
  user: {
    id: string;
    name: string;
    email: string;
    createdAt: Date;
  };
  accessToken: string;
  refreshToken: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export class AuthService {
  /**
   * Register a new user
   */
  static async register(data: RegisterData): Promise<AuthResult> {
    try {
      // Check if user already exists
      const existingUser = await User.findOne({ email: data.email.toLowerCase() });
      if (existingUser) {
        throw createError(
          'User already exists with this email',
          400,
          'auth.user_exists'
        );
      }

      // Create new user
      const user = new User({
        name: data.name.trim(),
        email: data.email.toLowerCase(),
        password: data.password
      });

      await user.save();

      // Generate token pair
      const { accessToken, refreshToken } = await createTokenPair(user._id.toString());

      logger.info('User registered successfully:', { userId: user._id, email: user.email });

      return {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          createdAt: user.createdAt
        },
        accessToken,
        refreshToken
      };
    } catch (error) {
      logger.error('Registration error:', error);
      if (error instanceof Error && 'statusCode' in error) {
        throw error;
      }
      throw createError('Registration failed', 500, 'auth.registration_error');
    }
  }

  /**
   * Login user
   */
  static async login(data: LoginData): Promise<AuthResult> {
    try {
      // Find user
      const user = await User.findOne({ email: data.email.toLowerCase() });
      if (!user) {
        recordAuthenticationAttempt('login', 'failure');
        throw createError(
          'Invalid credentials',
          401,
          'auth.invalid_credentials'
        );
      }

      // Check password
      const isPasswordValid = await user.comparePassword(data.password);
      if (!isPasswordValid) {
        recordAuthenticationAttempt('login', 'failure');
        throw createError(
          'Invalid credentials',
          401,
          'auth.invalid_credentials'
        );
      }

      // Generate token pair
      const { accessToken, refreshToken } = await createTokenPair(user._id.toString());

      logger.info('User logged in successfully:', { userId: user._id, email: user.email });
      recordAuthenticationAttempt('login', 'success');

      return {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          createdAt: user.createdAt
        },
        accessToken,
        refreshToken
      };
    } catch (error) {
      logger.error('Login error:', error);
      if (error instanceof Error && 'statusCode' in error) {
        throw error;
      }
      throw createError('Login failed', 500, 'auth.login_error');
    }
  }

  /**
   * Refresh access token
   */
  static async refreshToken(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      // Verify refresh token
      const userId = await verifyRefreshToken(refreshToken);
      if (!userId) {
        throw createError(
          'Invalid refresh token',
          401,
          'auth.invalid_refresh_token'
        );
      }

      // Generate new token pair
      const { accessToken, refreshToken: newRefreshToken } = await createTokenPair(userId);

      // Revoke old refresh token
      await revokeRefreshToken(refreshToken);

      logger.info('Token refreshed successfully:', { userId });

      return { accessToken, refreshToken: newRefreshToken };
    } catch (error) {
      logger.error('Token refresh error:', error);
      if (error instanceof Error && 'statusCode' in error) {
        throw error;
      }
      throw createError('Token refresh failed', 500, 'auth.refresh_error');
    }
  }

  /**
   * Logout user
   */
  static async logout(refreshToken: string): Promise<void> {
    try {
      await revokeRefreshToken(refreshToken);
      logger.info('User logged out successfully');
    } catch (error) {
      logger.error('Logout error:', error);
      // Don't throw error on logout failure to avoid exposing internal errors
    }
  }

  /**
   * Get user by token
   */
  static async getUserByToken(token: string): Promise<{
    id: string;
    name: string;
    email: string;
    createdAt: Date;
  }> {
    try {
      const jwt = require('jsonwebtoken');
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;
      
      const user = await User.findById(decoded.userId).select('-password');
      if (!user) {
        throw createError(
          'Invalid token. User not found.',
          401,
          'auth.invalid_token'
        );
      }

      return {
        id: user._id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt
      };
    } catch (error) {
      logger.error('Get user by token error:', error);
      if (error instanceof Error && 'statusCode' in error) {
        throw error;
      }
      throw createError('Invalid token', 401, 'auth.invalid_token');
    }
  }

  /**
   * Validate user credentials
   */
  static async validateCredentials(email: string, password: string): Promise<boolean> {
    try {
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        return false;
      }

      return await user.comparePassword(password);
    } catch (error) {
      logger.error('Credential validation error:', error);
      return false;
    }
  }
} 
