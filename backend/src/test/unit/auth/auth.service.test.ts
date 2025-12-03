import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { AuthService } from '../../../services/authService';

// Mock dependencies
jest.mock('../../../models/User');
jest.mock('../../../models/RefreshToken');
jest.mock('../../../middleware/auth');
jest.mock('../../../middleware/errorHandler');
jest.mock('../../../config/logger');
jest.mock('../../../config/metrics');

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetAllMocks();

    const { createError } = require('../../../middleware/errorHandler') as any;
    createError.mockImplementation((message: string, statusCode: number = 500, messageId?: string) => {
      const err: any = new Error(message);
      err.statusCode = statusCode;
      err.messageId = messageId;
      return err;
    });

    const metrics = require('../../../config/metrics') as any;
    metrics.recordAuthenticationAttempt = jest.fn();
  });

  describe('register', () => {
    it('should register user successfully', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123'
      };

      // @ts-ignore
      const mockUser = {
        _id: '507f1f77bcf86cd799439011',
        name: 'Test User',
        email: 'test@example.com',
        createdAt: new Date(),
        save: jest.fn().mockResolvedValue(true as any)
      } as any;

      // Mock User.findOne to return null (user doesn't exist)
      const UserModule = require('../../../models/User');
      // @ts-ignore
      UserModule.User.findOne = jest.fn().mockResolvedValue(null as any);
      jest.spyOn(UserModule, 'User').mockImplementation(() => mockUser);

      // Mock createTokenPair
      const { createTokenPair } = require('../../../middleware/auth') as any;
      createTokenPair.mockResolvedValue({
        accessToken: 'accessToken123',
        refreshToken: 'refreshToken123'
      });

      const result = await AuthService.register(userData);

      expect(UserModule.User.findOne).toHaveBeenCalledWith({ email: userData.email.toLowerCase() });
      expect(UserModule.User).toHaveBeenCalledWith({
        name: userData.name.trim(),
        email: userData.email.toLowerCase(),
        password: userData.password
      });
      expect(mockUser.save).toHaveBeenCalled();
      expect(createTokenPair).toHaveBeenCalledWith(mockUser._id.toString());
      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should throw error if user already exists', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123'
      };

      // @ts-ignore
      const mockUser = {
        _id: '507f1f77bcf86cd799439011',
        name: 'Test User',
        email: 'test@example.com'
      };

      // Mock User.findOne to return existing user
      const UserModule = require('../../../models/User');
      // @ts-ignore
      UserModule.User.findOne = jest.fn().mockResolvedValue(mockUser as any);

      // Mock createError
      const { createError } = require('../../../middleware/errorHandler') as any;
      // @ts-ignore
      const mockError = new Error('User already exists') as any;
      mockError.statusCode = 400;
      createError.mockReturnValue(mockError);

      await expect(AuthService.register(userData)).rejects.toThrow('User already exists');

      expect(UserModule.User.findOne).toHaveBeenCalledWith({ email: userData.email.toLowerCase() });
      expect(createError).toHaveBeenCalledWith(
        'User already exists with this email',
        400,
        'auth.user_exists'
      );
    });

    it('should handle registration errors', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123'
      };

      // Mock User.findOne to throw error
      const UserModule = require('../../../models/User');
      // @ts-ignore
      UserModule.User.findOne = jest.fn().mockRejectedValue(new Error('Database error') as any);

      // Mock createError
      const { createError } = require('../../../middleware/errorHandler') as any;
      // @ts-ignore
      const mockError = new Error('Registration failed') as any;
      mockError.statusCode = 500;
      mockError.messageId = 'auth.registration_error';
      createError.mockReturnValue(mockError);

      await expect(AuthService.register(userData)).rejects.toThrow('Registration failed');

      expect(createError).toHaveBeenCalledWith('Registration failed', 500, 'auth.registration_error');
    });
  });

  describe('login', () => {
    it('should login successfully with valid credentials', async () => {
      const credentials = {
        email: 'test@example.com',
        password: 'password123'
      };

      // @ts-ignore
      const mockUser = {
        _id: '507f1f77bcf86cd799439011',
        name: 'Test User',
        email: 'test@example.com',
        createdAt: new Date(),
        comparePassword: jest.fn().mockResolvedValue(true as any)
      } as any;

      // Mock User.findOne to return user
      const UserModule = require('../../../models/User');
      // @ts-ignore
      UserModule.User.findOne = jest.fn().mockResolvedValue(mockUser as any);

      // Mock createTokenPair
      const { createTokenPair } = require('../../../middleware/auth') as any;
      createTokenPair.mockResolvedValue({
        accessToken: 'accessToken123',
        refreshToken: 'refreshToken123'
      });

      const result = await AuthService.login(credentials);

      expect(UserModule.User.findOne).toHaveBeenCalledWith({ email: credentials.email.toLowerCase() });
      expect(mockUser.comparePassword).toHaveBeenCalledWith(credentials.password);
      expect(createTokenPair).toHaveBeenCalledWith(mockUser._id.toString());
      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should throw error for invalid email', async () => {
      const credentials = {
        email: 'nonexistent@example.com',
        password: 'password123'
      };

      // Mock User.findOne to return null
      const UserModule = require('../../../models/User');
      // @ts-ignore
      UserModule.User.findOne = jest.fn().mockResolvedValue(null as any);

      // Mock createError
      const { createError } = require('../../../middleware/errorHandler') as any;
      // @ts-ignore
      const mockError = new Error('Invalid credentials') as any;
      mockError.statusCode = 401;
      mockError.messageId = 'auth.invalid_credentials';
      createError.mockReturnValue(mockError);

      await expect(AuthService.login(credentials)).rejects.toThrow('Invalid credentials');

      expect(createError).toHaveBeenCalledWith(
        'Invalid credentials',
        401,
        'auth.invalid_credentials'
      );
    });

    it('should throw error for invalid password', async () => {
      const credentials = {
        email: 'test@example.com',
        password: 'wrongpassword'
      };

      // @ts-ignore
      const mockUser = {
        _id: '507f1f77bcf86cd799439011',
        name: 'Test User',
        email: 'test@example.com',
        comparePassword: jest.fn().mockResolvedValue(false as any)
      } as any;

      // Mock User.findOne to return user
      const UserModule = require('../../../models/User');
      // @ts-ignore
      UserModule.User.findOne = jest.fn().mockResolvedValue(mockUser as any);

      // Mock createError
      const { createError } = require('../../../middleware/errorHandler') as any;
      // @ts-ignore
      const mockError = new Error('Invalid credentials') as any;
      mockError.statusCode = 401;
      mockError.messageId = 'auth.invalid_credentials';
      createError.mockReturnValue(mockError);

      await expect(AuthService.login(credentials)).rejects.toThrow('Invalid credentials');

      expect(mockUser.comparePassword).toHaveBeenCalledWith(credentials.password);
      expect(createError).toHaveBeenCalledWith(
        'Invalid credentials',
        401,
        'auth.invalid_credentials'
      );
    });

    it('should handle login errors', async () => {
      const credentials = {
        email: 'test@example.com',
        password: 'password123'
      };

      // Mock User.findOne to throw error
      const UserModule = require('../../../models/User');
      // @ts-ignore
      UserModule.User.findOne = jest.fn().mockRejectedValue(new Error('Database error') as any);

      // Mock createError
      const { createError } = require('../../../middleware/errorHandler') as any;
      // @ts-ignore
      const mockError = new Error('Login failed') as any;
      mockError.statusCode = 500;
      createError.mockReturnValue(mockError);

      await expect(AuthService.login(credentials)).rejects.toThrow('Login failed');

      expect(createError).toHaveBeenCalledWith('Login failed', 500, 'auth.login_error');
    });
  });

  describe('refreshToken', () => {
    it('should refresh token successfully', async () => {
      const refreshToken = 'valid-refresh-token';
      const userId = '507f1f77bcf86cd799439011';

      // Mock verifyRefreshToken
      const { verifyRefreshToken, createTokenPair, revokeRefreshToken } = require('../../../middleware/auth') as any;
      verifyRefreshToken.mockResolvedValue(userId);
      createTokenPair.mockResolvedValue({
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token'
      });
      revokeRefreshToken.mockResolvedValue(true);

      const result = await AuthService.refreshToken(refreshToken);

      expect(verifyRefreshToken).toHaveBeenCalledWith(refreshToken);
      expect(createTokenPair).toHaveBeenCalledWith(userId);
      expect(revokeRefreshToken).toHaveBeenCalledWith(refreshToken);
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should throw error for invalid refresh token', async () => {
      const refreshToken = 'invalid-refresh-token';

      // Mock verifyRefreshToken to return null
      const { verifyRefreshToken } = require('../../../middleware/auth') as any;
      verifyRefreshToken.mockResolvedValue(null);

      // Mock createError
      const { createError } = require('../../../middleware/errorHandler') as any;
      // @ts-ignore
      const mockError = new Error('Invalid refresh token') as any;
      mockError.statusCode = 401;
      createError.mockReturnValue(mockError);

      await expect(AuthService.refreshToken(refreshToken)).rejects.toThrow('Invalid refresh token');

      expect(createError).toHaveBeenCalledWith(
        'Invalid refresh token',
        401,
        'auth.invalid_refresh_token'
      );
    });
  });

  describe('getUserByToken', () => {
    it('should get user by token successfully', async () => {
      const token = 'valid-token';
      const userId = '507f1f77bcf86cd799439011';

      const mockUser = {
        _id: userId,
        name: 'Test User',
        email: 'test@example.com',
        createdAt: new Date()
      };

      // Mock jwt.verify
      const jwt = require('jsonwebtoken') as any;
      jwt.verify = jest.fn().mockReturnValue({ userId });

      // Mock User.findById().select() chain
      const UserModule = require('../../../models/User');
      // @ts-ignore
      UserModule.User.findById = jest.fn().mockReturnValue({
        // @ts-ignore
        select: jest.fn().mockResolvedValue(mockUser)
      });

      const result = await AuthService.getUserByToken(token);

      expect(jwt.verify).toHaveBeenCalledWith(token, process.env.JWT_SECRET || 'fallback-secret');
      expect(UserModule.User.findById).toHaveBeenCalledWith(userId);
      expect(result).toHaveProperty('id', userId);
      expect(result).toHaveProperty('name', mockUser.name);
      expect(result).toHaveProperty('email', mockUser.email);
    });

    it('should throw error for non-existent user', async () => {
      const token = 'valid-token';
      const userId = '507f1f77bcf86cd799439011';

      // Mock jwt.verify
      const jwt = require('jsonwebtoken') as any;
      jwt.verify = jest.fn().mockReturnValue({ userId });

      // Mock User.findById().select() chain to return null
      const UserModule = require('../../../models/User');
      // @ts-ignore
      UserModule.User.findById = jest.fn().mockReturnValue({
        // @ts-ignore
        select: jest.fn().mockResolvedValue(null)
      });

      // Mock createError to return error with correct message
      const { createError } = require('../../../middleware/errorHandler') as any;
      // @ts-ignore
      const mockError = new Error('Invalid token. User not found.');
      // @ts-ignore
      mockError.statusCode = 401;
      createError.mockReturnValue(mockError);

      await expect(AuthService.getUserByToken(token)).rejects.toThrow('Invalid token. User not found.');

      expect(createError).toHaveBeenCalledWith(
        'Invalid token. User not found.',
        401,
        'auth.invalid_token'
      );
    });
  });
}); 
