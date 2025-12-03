import { describe, it, expect, beforeEach } from '@jest/globals';
import { getTestServer, getAuthToken, createTestAccount, testData } from './setup';

describe('Accounts E2E Tests', () => {
  let server: any;
  let authToken: string;

  beforeEach(async () => {
    server = getTestServer();
    // Obter token de autenticação para cada teste
    authToken = await getAuthToken(testData.users.valid);
  });

  describe('POST /api/accounts', () => {
    it('should create a checking account successfully', async () => {
      const accountData = testData.accounts.checking;

      const response = await server
        .post('/api/accounts')
        .set('Authorization', `Bearer ${authToken}`)
        .send(accountData)
        .expect(201);

      expect(response.body).toHaveProperty('message', 'Account created successfully');
      expect(response.body).toHaveProperty('account');
      expect(response.body.account).toHaveProperty('_id');
      expect(response.body.account).toHaveProperty('type', accountData.type);
      expect(response.body.account).toHaveProperty('currency', accountData.currency);
      expect(response.body.account).toHaveProperty('balance', accountData.balance);
      expect(response.body.account).toHaveProperty('userId');
    });

    it('should create an investment account successfully', async () => {
      const accountData = testData.accounts.investment;

      const response = await server
        .post('/api/accounts')
        .set('Authorization', `Bearer ${authToken}`)
        .send(accountData)
        .expect(201);

      expect(response.body).toHaveProperty('message', 'Account created successfully');
      expect(response.body.account).toHaveProperty('type', accountData.type);
      expect(response.body.account).toHaveProperty('balance', accountData.balance);
    });

    it('should create a credit account successfully', async () => {
      const accountData = testData.accounts.credit;

      const response = await server
        .post('/api/accounts')
        .set('Authorization', `Bearer ${authToken}`)
        .send(accountData)
        .expect(201);

      expect(response.body).toHaveProperty('message', 'Account created successfully');
      expect(response.body.account).toHaveProperty('type', accountData.type);
      expect(response.body.account).toHaveProperty('creditLimit', accountData.creditLimit);
    });

    it('should return 400 for invalid account type', async () => {
      const invalidAccountData = {
        type: 'invalid-type',
        currency: 'BRL',
        balance: 1000.00
      };

      const response = await server
        .post('/api/accounts')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidAccountData)
        .expect(400);

      expect(Array.isArray(response.body.errors)).toBe(true);
    });

    it('should return 400 for invalid currency', async () => {
      const invalidAccountData = {
        type: 'checking',
        currency: 'INVALID',
        balance: 1000.00
      };

      const response = await server
        .post('/api/accounts')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidAccountData)
        .expect(400);

      expect(Array.isArray(response.body.errors)).toBe(true);
    });

    it('should return 400 for negative balance', async () => {
      const invalidAccountData = {
        type: 'checking',
        currency: 'BRL',
        balance: -100.00
      };

      const response = await server
        .post('/api/accounts')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidAccountData)
        .expect(400);

      expect(Array.isArray(response.body.errors)).toBe(true);
    });

    it('should create account with default values when optional fields are missing', async () => {
      const incompleteAccountData = {
        type: 'checking'
        // currency e balance faltando
      };

      const response = await server
        .post('/api/accounts')
        .set('Authorization', `Bearer ${authToken}`)
        .send(incompleteAccountData)
        .expect(201);

      expect(response.body).toHaveProperty('message', 'Account created successfully');
      expect(response.body.account).toHaveProperty('type', 'checking');
      expect(response.body.account).toHaveProperty('currency', 'BRL'); // Default value
      expect(response.body.account).toHaveProperty('balance', 0); // Default value
    });

    it('should return 401 for missing authentication', async () => {
      const accountData = testData.accounts.checking;

      const response = await server
        .post('/api/accounts')
        .send(accountData)
        .expect(401);

      expect(response.body).toHaveProperty('message', 'Access denied. No token provided.');
    });
  });

  describe('GET /api/accounts', () => {
    beforeEach(async () => {
      // Criar algumas contas para o usuário
      await createTestAccount(authToken, testData.accounts.checking);
      await createTestAccount(authToken, testData.accounts.investment);
      await createTestAccount(authToken, testData.accounts.credit);
    });

    it('should return all user accounts', async () => {
      const response = await server
        .get('/api/accounts')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('accounts');
      expect(Array.isArray(response.body.accounts)).toBe(true);
      expect(response.body.accounts).toHaveLength(3);

      // Verificar se todas as contas pertencem ao usuário
      response.body.accounts.forEach((account: any) => {
        expect(account).toHaveProperty('_id');
        expect(account).toHaveProperty('type');
        expect(account).toHaveProperty('currency');
        expect(account).toHaveProperty('userId');
      });
    });

    it('should return empty array for user with no accounts', async () => {
      // Criar novo usuário sem contas
      const newUserToken = await getAuthToken(testData.users.second);

      const response = await server
        .get('/api/accounts')
        .set('Authorization', `Bearer ${newUserToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('accounts');
      expect(Array.isArray(response.body.accounts)).toBe(true);
      expect(response.body.accounts).toHaveLength(0);
    });

    it('should return 401 for missing authentication', async () => {
      const response = await server
        .get('/api/accounts')
        .expect(401);

      expect(response.body).toHaveProperty('message', 'Access denied. No token provided.');
    });
  });

  describe('GET /api/accounts/:id', () => {
    let accountId: string;

    beforeEach(async () => {
      // Criar uma conta para testar
      const accountResponse = await createTestAccount(authToken, testData.accounts.checking);
      accountId = accountResponse.account._id;
    });

    it('should return specific account by ID', async () => {
      const response = await server
        .get(`/api/accounts/${accountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Account retrieved successfully');
      expect(response.body).toHaveProperty('account');
      expect(response.body.account).toHaveProperty('_id', accountId);
      expect(response.body.account).toHaveProperty('type', testData.accounts.checking.type);
      expect(response.body.account).toHaveProperty('currency', testData.accounts.checking.currency);
      expect(response.body.account).toHaveProperty('balance', testData.accounts.checking.balance);
    });

    it('should return 404 for non-existent account', async () => {
      const fakeAccountId = '507f1f77bcf86cd799439011';

      const response = await server
        .get(`/api/accounts/${fakeAccountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message', 'Account not found');
    });

    it('should return 404 for account belonging to another user', async () => {
      // Criar conta para outro usuário
      const otherUserToken = await getAuthToken(testData.users.second);
      const otherAccountResponse = await createTestAccount(otherUserToken, testData.accounts.checking);
      const otherAccountId = otherAccountResponse.account._id;

      const response = await server
        .get(`/api/accounts/${otherAccountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message', 'Account not found');
    });

    it('should return 400 for invalid account ID format', async () => {
      const invalidAccountId = 'invalid-id';

      const response = await server
        .get(`/api/accounts/${invalidAccountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body).toHaveProperty('message', 'Invalid account ID format');
    });

    it('should return 401 for missing authentication', async () => {
      const response = await server
        .get(`/api/accounts/${accountId}`)
        .expect(401);

      expect(response.body).toHaveProperty('message', 'Access denied. No token provided.');
    });
  });

  describe('PUT /api/accounts/:id', () => {
    let accountId: string;

    beforeEach(async () => {
      // Criar uma conta para testar
      const accountResponse = await createTestAccount(authToken, testData.accounts.checking);
      accountId = accountResponse.account._id;
    });

    it('should update account successfully', async () => {
      const updateData = {
        balance: 2000.00,
        creditLimit: 3000.00
      };

      const response = await server
        .put(`/api/accounts/${accountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Account updated successfully');
      expect(response.body).toHaveProperty('account');
      expect(response.body.account).toHaveProperty('balance', updateData.balance);
    });

    it('should return 404 for non-existent account', async () => {
      const fakeAccountId = '507f1f77bcf86cd799439011';
      const updateData = { balance: 2000.00 };

      const response = await server
        .put(`/api/accounts/${fakeAccountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(404);

      expect(response.body).toHaveProperty('message', 'Account not found');
    });

    it('should return 404 for account belonging to another user', async () => {
      // Criar conta para outro usuário
      const otherUserToken = await getAuthToken(testData.users.second);
      const otherAccountResponse = await createTestAccount(otherUserToken, testData.accounts.checking);
      const otherAccountId = otherAccountResponse.account._id;

      const updateData = { balance: 2000.00 };

      const response = await server
        .put(`/api/accounts/${otherAccountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(404);

      expect(response.body).toHaveProperty('message', 'Account not found');
    });

    it('should return 400 for negative balance', async () => {
      const updateData = { balance: -100.00 };

      const response = await server
        .put(`/api/accounts/${accountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(400);

      expect(response.body).toHaveProperty('message', 'Validation failed');
      expect(response.body).toHaveProperty('errors');
    });

    it('should return 400 for invalid account ID format', async () => {
      const invalidAccountId = 'invalid-id';
      const updateData = { balance: 2000.00 };

      const response = await server
        .put(`/api/accounts/${invalidAccountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(400);

      expect(response.body).toHaveProperty('message', 'Invalid account ID format');
    });

    it('should return 401 for missing authentication', async () => {
      const updateData = { balance: 2000.00 };

      const response = await server
        .put(`/api/accounts/${accountId}`)
        .send(updateData)
        .expect(401);

      expect(response.body).toHaveProperty('message', 'Access denied. No token provided.');
    });
  });

  describe('DELETE /api/accounts/:id', () => {
    let accountId: string;

    beforeEach(async () => {
      // Criar uma conta com saldo zero para testar
      const accountResponse = await createTestAccount(authToken, {
        type: 'checking',
        currency: 'BRL',
        balance: 0
      });
      accountId = accountResponse.account._id;
    });

    it('should delete account successfully', async () => {
      const response = await server
        .delete(`/api/accounts/${accountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Account deleted successfully');

      // Verificar se a conta foi realmente deletada
      const getResponse = await server
        .get(`/api/accounts/${accountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('should return 404 for non-existent account', async () => {
      const fakeAccountId = '507f1f77bcf86cd799439011';

      const response = await server
        .delete(`/api/accounts/${fakeAccountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message', 'Account not found');
    });

    it('should return 404 for account belonging to another user', async () => {
      // Criar conta para outro usuário
      const otherUserToken = await getAuthToken(testData.users.second);
      const otherAccountResponse = await createTestAccount(otherUserToken, testData.accounts.checking);
      const otherAccountId = otherAccountResponse.account._id;

      const response = await server
        .delete(`/api/accounts/${otherAccountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message', 'Account not found');
    });

    it('should return 400 for invalid account ID format', async () => {
      const invalidAccountId = 'invalid-id';

      const response = await server
        .delete(`/api/accounts/${invalidAccountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body).toHaveProperty('message', 'Invalid account ID format');
    });

    it('should return 401 for missing authentication', async () => {
      const response = await server
        .delete(`/api/accounts/${accountId}`)
        .expect(401);

      expect(response.body).toHaveProperty('message', 'Access denied. No token provided.');
    });
  });

  describe('Account Types Validation', () => {
    it('should validate checking account creation', async () => {
      const checkingAccount = {
        type: 'checking',
        currency: 'BRL',
        balance: 1000.00
      };

      const response = await server
        .post('/api/accounts')
        .set('Authorization', `Bearer ${authToken}`)
        .send(checkingAccount)
        .expect(201);

      expect(response.body).toHaveProperty('message', 'Account created successfully');
      expect(response.body.account).toHaveProperty('type', 'checking');
      expect(response.body.account).toHaveProperty('balance', 1000.00);
      expect(response.body.account).not.toHaveProperty('creditLimit');
    });

    it('should validate investment account creation', async () => {
      const investmentAccount = {
        type: 'investment',
        currency: 'BRL',
        balance: 5000.00
      };

      const response = await server
        .post('/api/accounts')
        .set('Authorization', `Bearer ${authToken}`)
        .send(investmentAccount)
        .expect(201);

      expect(response.body).toHaveProperty('message', 'Account created successfully');
      expect(response.body.account).toHaveProperty('type', 'investment');
      expect(response.body.account).toHaveProperty('balance', 5000.00);
    });

    it('should validate credit account creation', async () => {
      const creditAccount = {
        type: 'credit',
        currency: 'BRL',
        creditLimit: 2000.00
      };

      const response = await server
        .post('/api/accounts')
        .set('Authorization', `Bearer ${authToken}`)
        .send(creditAccount)
        .expect(201);

      expect(response.body).toHaveProperty('message', 'Account created successfully');
      expect(response.body.account).toHaveProperty('type', 'credit');
      expect(response.body.account).toHaveProperty('creditLimit', 2000.00);
      expect(response.body.account).toHaveProperty('balance', 0);
    });
  });

  describe('Account Balance Management', () => {
    let accountId: string;

    beforeEach(async () => {
      const accountResponse = await createTestAccount(authToken, testData.accounts.checking);
      accountId = accountResponse.account._id;
    });

    it('should update balance correctly', async () => {
      const newBalance = 2500.00;

      const response = await server
        .put(`/api/accounts/${accountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ balance: newBalance })
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Account updated successfully');
      expect(response.body.account).toHaveProperty('balance', newBalance);
    });

    it('should prevent negative balance for checking accounts', async () => {
      const negativeBalance = -100.00;

      const response = await server
        .put(`/api/accounts/${accountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ balance: negativeBalance })
        .expect(400);

      expect(response.body).toHaveProperty('message', 'Validation failed');
      expect(response.body).toHaveProperty('errors');
    });

    it('should allow negative balance for credit accounts', async () => {
      // Criar conta de crédito
      const creditAccountResponse = await createTestAccount(authToken, testData.accounts.credit);
      const creditAccountId = creditAccountResponse.account._id;

      const negativeBalance = -500.00;

      const response = await server
        .put(`/api/accounts/${creditAccountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ balance: negativeBalance })
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Account updated successfully');
      expect(response.body.account).toHaveProperty('balance', negativeBalance);
    });
  });
}); 