import { describe, it, expect } from '@jest/globals';

// Simple validation service for testing
class ValidationService {
  static validateEmail(email: string): boolean {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email) && !email.includes('..');
  }

  static validatePassword(password: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!password) {
      errors.push('Password is required');
    } else {
      if (password.length < 8) {
        errors.push('Password must be at least 8 characters long');
      }

      if (!/[A-Z]/.test(password)) {
        errors.push('Password must contain at least one uppercase letter');
      }

      if (!/[a-z]/.test(password)) {
        errors.push('Password must contain at least one lowercase letter');
      }

      if (!/\d/.test(password)) {
        errors.push('Password must contain at least one number');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static validateAmount(amount: number): boolean {
    return typeof amount === 'number' && amount > 0 && amount <= 1000000;
  }
}

describe('ValidationService', () => {
  describe('validateEmail', () => {
    it('should validate correct email addresses', () => {
      expect(ValidationService.validateEmail('test@example.com')).toBe(true);
      expect(ValidationService.validateEmail('user.name@domain.co.uk')).toBe(true);
      expect(ValidationService.validateEmail('test+tag@example.org')).toBe(true);
    });

    it('should reject invalid email addresses', () => {
      expect(ValidationService.validateEmail('invalid-email')).toBe(false);
      expect(ValidationService.validateEmail('test@')).toBe(false);
      expect(ValidationService.validateEmail('@example.com')).toBe(false);
      expect(ValidationService.validateEmail('')).toBe(false);
      expect(ValidationService.validateEmail('test..test@example.com')).toBe(false);
    });
  });

  describe('validatePassword', () => {
    it('should validate strong passwords', () => {
      const result = ValidationService.validatePassword('StrongPass123');
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject weak passwords', () => {
      const result = ValidationService.validatePassword('weak');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must be at least 8 characters long');
      expect(result.errors).toContain('Password must contain at least one uppercase letter');
      expect(result.errors).toContain('Password must contain at least one number');
    });

    it('should reject empty passwords', () => {
      const result = ValidationService.validatePassword('');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password is required');
    });

    it('should reject null/undefined passwords', () => {
      const result = ValidationService.validatePassword(null as any);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password is required');
    });
  });

  describe('validateAmount', () => {
    it('should validate positive amounts within range', () => {
      expect(ValidationService.validateAmount(100)).toBe(true);
      expect(ValidationService.validateAmount(0.01)).toBe(true);
      expect(ValidationService.validateAmount(1000000)).toBe(true);
    });

    it('should reject invalid amounts', () => {
      expect(ValidationService.validateAmount(0)).toBe(false);
      expect(ValidationService.validateAmount(-100)).toBe(false);
      expect(ValidationService.validateAmount(1000001)).toBe(false);
      expect(ValidationService.validateAmount(NaN)).toBe(false);
      expect(ValidationService.validateAmount(Infinity)).toBe(false);
    });
  });
}); 