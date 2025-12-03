import { Request, Response } from 'express';
import { TransactionUseCases } from '../use-cases/TransactionUseCases';
import { AuthUseCases } from '../use-cases/AuthUseCases';
import { TransactionService } from '../../services/TransactionService';
import { AuthService } from '../../services/authService';

/**
 * Example controller showing how to integrate use cases with business logic
 * This demonstrates the separation of concerns between validation, business rules, and service operations
 */

export class TransactionController {
  /**
   * Example: Create a deposit transaction with use case validation
   */
  static async createDeposit(req: Request, res: Response) {
    try {
      const { accountId, amount, description } = req.body;
      const userId = req.user?.id; // From auth middleware

      // Step 1: Validate input using use cases
      const validationResult = TransactionUseCases.validateTransactionData({
        accountId,
        type: 'deposit',
        amount,
        description
      });

      if (!validationResult.isValid) {
        return res.status(400).json({
          success: false,
          errors: validationResult.errors
        });
      }

      // Step 2: Check business rules using use cases
      const fee = TransactionUseCases.calculateTransactionFee(amount, 'deposit');
      const requiresApproval = TransactionUseCases.requiresApproval(
        amount, 
        'deposit', 
        req.user?.riskLevel || 'low'
      );

      // Step 3: Execute business logic through service
      const session = await TransactionService.startSession();
      
      try {
        const result = await TransactionService.executeSimpleTransaction(
          {
            accountId,
            type: 'deposit',
            amount,
            description
          },
          session,
          userId || ''
        );

        await session.commitTransaction();

        return res.status(201).json({
          success: true,
          data: {
            transaction: result.transaction,
            account: result.account,
            fee,
            requiresApproval
          }
        });
      } catch (error) {
        await session.abortTransaction();
        throw error;
      } finally {
        await session.endSession();
      }
    } catch (error) {
      console.error('Deposit creation error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to create deposit'
      });
    }
  }

  /**
   * Example: Create a transfer with comprehensive validation
   */
  static async createTransfer(req: Request, res: Response) {
    try {
      const { sourceAccountId, targetAccountId, amount, description } = req.body;
      const userId = req.user?.id;

      // Step 1: Validate transfer data
      const validationResult = TransactionUseCases.validateTransactionData({
        accountId: sourceAccountId,
        type: 'transfer',
        amount,
        description,
        targetAccountId
      });

      if (!validationResult.isValid) {
        return res.status(400).json({
          success: false,
          errors: validationResult.errors
        });
      }

      // Step 2: Get account balances for validation
      const sourceAccount = await TransactionService.verifyAccountOwnership(
        sourceAccountId,
        userId || ''
      );

      if (!sourceAccount) {
        return res.status(404).json({
          success: false,
          message: 'Source account not found'
        });
      }

      // Step 3: Validate transfer-specific business rules
      const transferValidation = TransactionUseCases.validateTransfer(
        sourceAccountId,
        targetAccountId,
        amount,
        sourceAccount.balance
      );

      if (!transferValidation.isValid) {
        return res.status(400).json({
          success: false,
          errors: transferValidation.errors
        });
      }

      // Step 4: Check sufficient funds
      const balanceValidation = TransactionUseCases.validateSufficientFunds(
        sourceAccount.balance,
        amount,
        'transfer'
      );

      if (!balanceValidation.hasSufficientFunds) {
        return res.status(400).json({
          success: false,
          message: 'Insufficient funds',
          data: {
            currentBalance: balanceValidation.currentBalance,
            requiredAmount: balanceValidation.requiredAmount
          }
        });
      }

      // Step 5: Calculate fees and check approval requirements
      const fee = TransactionUseCases.calculateTransactionFee(amount, 'transfer');
      const requiresApproval = TransactionUseCases.requiresApproval(
        amount,
        'transfer',
        req.user?.riskLevel || 'low'
      );

      // Step 6: Execute transfer
      const session = await TransactionService.startSession();
      
      try {
        const result = await TransactionService.executeTransfer(
          {
            accountId: sourceAccountId,
            type: 'transfer',
            amount,
            description,
            targetAccountId
          },
          session,
          userId || ''
        );

        await session.commitTransaction();

        return res.status(201).json({
          success: true,
          data: {
            sourceTransaction: result.sourceTransaction,
            targetTransaction: result.targetTransaction,
            sourceAccount: result.sourceAccount,
            targetAccount: result.targetAccount,
            fee,
            requiresApproval
          }
        });
      } catch (error) {
        await session.abortTransaction();
        throw error;
      } finally {
        await session.endSession();
      }
    } catch (error) {
      console.error('Transfer creation error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to create transfer'
      });
    }
  }
}

export class AuthController {
  /**
   * Example: User registration with use case validation
   */
  static async register(req: Request, res: Response) {
    try {
      const { name, email, password } = req.body;

      // Step 1: Validate registration data using use cases
      const validationResult = AuthUseCases.validateUserRegistration({
        name,
        email,
        password
      });

      if (!validationResult.isValid) {
        return res.status(400).json({
          success: false,
          errors: validationResult.errors
        });
      }

      // Step 2: Check password strength
      const passwordStrength = AuthUseCases.calculatePasswordStrength(password);
      
      if (passwordStrength < 3) {
        return res.status(400).json({
          success: false,
          message: 'Password is too weak',
          data: { passwordStrength }
        });
      }

      // Step 3: Execute registration through service
      const result = await AuthService.register({ name, email, password });

      return res.status(201).json({
        success: true,
        data: {
          user: result.user,
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
          passwordStrength
        }
      });
    } catch (error) {
      console.error('Registration error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to register user'
      });
    }
  }

  /**
   * Example: User login with use case validation
   */
  static async login(req: Request, res: Response) {
    try {
      const { email, password } = req.body;

      // Step 1: Validate login data
      const validationResult = AuthUseCases.validateLoginData({ email, password });

      if (!validationResult.isValid) {
        return res.status(400).json({
          success: false,
          errors: validationResult.errors
        });
      }

      // Step 2: Validate email format
      const emailValidation = AuthUseCases.validateEmail(email);
      
      if (!emailValidation.isValid) {
        return res.status(400).json({
          success: false,
          errors: emailValidation.errors
        });
      }

      // Step 3: Execute login through service
      const result = await AuthService.login({ email, password });

      return res.status(200).json({
        success: true,
        data: {
          user: result.user,
          accessToken: result.accessToken,
          refreshToken: result.refreshToken
        }
      });
    } catch (error) {
      console.error('Login error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to login'
      });
    }
  }
}

/**
 * Example middleware showing how to use use cases for validation
 */
export const validateTransactionMiddleware = (req: Request, res: Response, next: Function) => {
  const { accountId, type, amount, description } = req.body;

  // Use use cases for validation
  const validationResult = TransactionUseCases.validateTransactionData({
    accountId,
    type,
    amount,
    description
  });

  if (!validationResult.isValid) {
    return res.status(400).json({
      success: false,
      errors: validationResult.errors
    });
  }

  // Add validation result to request for later use
  req.validationResult = validationResult;
  next();
  return;
};

/**
 * Example middleware for authentication validation
 */
export const validateAuthDataMiddleware = (req: Request, res: Response, next: Function) => {
  const { email, password } = req.body;

  // Use use cases for validation
  const validationResult = AuthUseCases.validateLoginData({ email, password });

  if (!validationResult.isValid) {
    return res.status(400).json({
      success: false,
      errors: validationResult.errors
    });
  }

  // Add validation result to request for later use
  req.validationResult = validationResult;
  next();
  return;
}; 