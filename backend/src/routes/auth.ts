import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import logger from '../config/logger';
import { createError } from '../middleware/errorHandler';
import { AuthService } from '../services/authService';
import { registerLimiter, loginLimiter } from '../utils/rateLimit';

const router = Router();

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Registrar novo usuário
 *     tags: [Autenticação]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 100
 *                 description: Nome completo do usuário
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Email único do usuário
 *               password:
 *                 type: string
 *                 minLength: 6
 *                 description: Senha do usuário
 *     responses:
 *       201:
 *         description: Usuário registrado com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 accessToken:
 *                   type: string
 *                 refreshToken:
 *                   type: string
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         description: Dados inválidos ou usuário já existe
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/register', registerLimiter, [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters')
    .matches(/^[a-zA-ZÀ-ÿ\s]+$/)
    .withMessage('Name can only contain letters and spaces'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number')
], async (req: Request, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        extra: errors.array(),
        message: "Validation failed",
        messageId: "auth.validation_error",
        statusCode: 400,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    const { name, email, password } = req.body;

    const result = await AuthService.register({ name, email, password });

    res.status(201).json({
      message: "User registered successfully",
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      user: result.user
    });
  } catch (error) {
    logger.error('Registration error:', error);
    
    if (error instanceof Error && 'statusCode' in error) {
      const appError = error as any;
      res.status(appError.statusCode).json({
        extra: null,
        message: appError.message,
        messageId: appError.messageId || 'auth.registration_error',
        statusCode: appError.statusCode,
        traceID: req.headers['x-trace-id'] || ''
      });
    } else {
      res.status(500).json({
        extra: null,
        message: "Internal server error",
        messageId: "auth.registration_error",
        statusCode: 500,
        traceID: req.headers['x-trace-id'] || ''
      });
    }
  }
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Fazer login
 *     tags: [Autenticação]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Email do usuário
 *               password:
 *                 type: string
 *                 description: Senha do usuário
 *     responses:
 *       200:
 *         description: Login realizado com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 accessToken:
 *                   type: string
 *                 refreshToken:
 *                   type: string
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: Credenciais inválidas
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/login', loginLimiter, [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
], async (req: Request, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        extra: errors.array(),
        message: "Validation failed",
        messageId: "auth.validation_error",
        statusCode: 400,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    const { email, password } = req.body;

    const result = await AuthService.login({ email, password });

    res.json({
      message: "Login successful",
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      user: result.user
    });
  } catch (error) {
    logger.error('Login error:', error);
    
    if (error instanceof Error && 'statusCode' in error) {
      const appError = error as any;
      res.status(appError.statusCode).json({
        extra: null,
        message: appError.message,
        messageId: appError.messageId || 'auth.login_error',
        statusCode: appError.statusCode,
        traceID: req.headers['x-trace-id'] || ''
      });
    } else {
      res.status(500).json({
        extra: null,
        message: "Internal server error",
        messageId: "auth.login_error",
        statusCode: 500,
        traceID: req.headers['x-trace-id'] || ''
      });
    }
  }
});

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Renovar token de acesso
 *     tags: [Autenticação]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 description: Token de renovação
 *     responses:
 *       200:
 *         description: Token renovado com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 accessToken:
 *                   type: string
 *                 refreshToken:
 *                   type: string
 *       401:
 *         description: Token de renovação inválido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/refresh', [
  body('refreshToken')
    .notEmpty()
    .withMessage('Refresh token is required')
], async (req: Request, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        extra: errors.array(),
        message: "Validation failed",
        messageId: "auth.validation_error",
        statusCode: 400,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    const { refreshToken } = req.body;

    const result = await AuthService.refreshToken(refreshToken);

    res.json({
      message: "Token refreshed successfully",
      accessToken: result.accessToken,
      refreshToken: result.refreshToken
    });
  } catch (error) {
    logger.error('Token refresh error:', error);
    
    if (error instanceof Error && 'statusCode' in error) {
      const appError = error as any;
      res.status(appError.statusCode).json({
        extra: null,
        message: appError.message,
        messageId: appError.messageId || 'auth.refresh_error',
        statusCode: appError.statusCode,
        traceID: req.headers['x-trace-id'] || ''
      });
    } else {
      res.status(500).json({
        extra: null,
        message: "Internal server error",
        messageId: "auth.refresh_error",
        statusCode: 500,
        traceID: req.headers['x-trace-id'] || ''
      });
    }
  }
});

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Fazer logout
 *     tags: [Autenticação]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 description: Token de renovação a ser revogado
 *     responses:
 *       200:
 *         description: Logout realizado com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 */
router.post('/logout', [
  body('refreshToken')
    .notEmpty()
    .withMessage('Refresh token is required')
], async (req: Request, res: Response): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        extra: errors.array(),
        message: "Validation failed",
        messageId: "auth.validation_error",
        statusCode: 400,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    // Validate access token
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

    try {
      await AuthService.getUserByToken(token);
    } catch (error) {
      res.status(401).json({
        extra: null,
        message: "Invalid token.",
        messageId: "auth.invalid_token",
        statusCode: 401,
        traceID: req.headers['x-trace-id'] || ''
      });
      return;
    }

    const { refreshToken } = req.body;

    await AuthService.logout(refreshToken);

    res.json({ message: "Logout successful" });
  } catch (error) {
    logger.error('Logout error:', error);
    res.status(500).json({
      extra: null,
      message: "Internal server error",
      messageId: "auth.logout_error",
      statusCode: 500,
      traceID: req.headers['x-trace-id'] || ''
    });
  }
});

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Obter informações do usuário atual
 *     tags: [Autenticação]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Informações do usuário
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: Não autorizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/me', async (req: Request, res: Response): Promise<void> => {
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

    const user = await AuthService.getUserByToken(token);

    res.json({ user });
  } catch (error) {
    logger.error('Get user info error:', error);
    
    if (error instanceof Error && 'statusCode' in error) {
      const appError = error as any;
      res.status(appError.statusCode).json({
        extra: null,
        message: appError.message,
        messageId: appError.messageId || 'auth.invalid_token',
        statusCode: appError.statusCode,
        traceID: req.headers['x-trace-id'] || ''
      });
    } else {
      res.status(401).json({
        extra: null,
        message: "Invalid token.",
        messageId: "auth.invalid_token",
        statusCode: 401,
        traceID: req.headers['x-trace-id'] || ''
      });
    }
  }
});

export default router; 