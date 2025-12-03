import { describe, it, expect, beforeEach } from '@jest/globals';
import { getTestServer, getAuthToken, createTestAccount, createTestInvestment, testData } from './setup';

describe('Investments E2E Tests', () => {
  let server: any;
  let authToken: string;
  let accountId: string;

  beforeEach(async () => {
    server = getTestServer();
    // Obter token de autenticação e criar conta de investimento para cada teste
    authToken = await getAuthToken(testData.users.valid);
    const accountResponse = await createTestAccount(authToken, testData.accounts.investment);
    if (!accountResponse.account || !accountResponse.account._id) {
      throw new Error('Account creation failed: ' + JSON.stringify(accountResponse));
    }
    accountId = accountResponse.account._id;
  });

  describe('POST /api/investments', () => {
    it('should create a stock investment successfully', async () => {
      const investmentData = {
        ...testData.investments.stock,
        accountId
      };

      const response = await server
        .post('/api/investments')
        .set('Authorization', `Bearer ${authToken}`)
        .send(investmentData)
        .expect(201);

      expect(response.body).toHaveProperty('message', 'Investment created successfully');
      expect(response.body).toHaveProperty('investment');
      expect(response.body.investment).toHaveProperty('_id');
      expect(response.body.investment).toHaveProperty('assetType', investmentData.assetType);
      expect(response.body.investment).toHaveProperty('symbol', investmentData.symbol);
      expect(response.body.investment).toHaveProperty('amountInvested', investmentData.amountInvested);
      expect(response.body.investment).toHaveProperty('quantity', investmentData.quantity);
      expect(response.body.investment).toHaveProperty('purchasePrice', investmentData.purchasePrice);
      expect(response.body.investment).toHaveProperty('accountId', accountId);
    });

    it('should create a CDB investment successfully', async () => {
      const investmentData = {
        ...testData.investments.cdb,
        accountId
      };

      const response = await server
        .post('/api/investments')
        .set('Authorization', `Bearer ${authToken}`)
        .send(investmentData)
        .expect(201);

      expect(response.body).toHaveProperty('message', 'Investment created successfully');
      expect(response.body.investment).toHaveProperty('assetType', investmentData.assetType);
      expect(response.body.investment).toHaveProperty('symbol', investmentData.symbol);
      expect(response.body.investment).toHaveProperty('amountInvested', investmentData.amountInvested);
    });

    it('should create a fund investment successfully', async () => {
      const fundInvestmentData = {
        accountId,
        assetType: 'fund',
        symbol: 'FUND001',
        amountInvested: 3000.00,
        quantity: 1,
        purchasePrice: 3000.00
      };

      const response = await server
        .post('/api/investments')
        .set('Authorization', `Bearer ${authToken}`)
        .send(fundInvestmentData)
        .expect(201);

      expect(response.body).toHaveProperty('message', 'Investment created successfully');
      expect(response.body.investment).toHaveProperty('assetType', 'fund');
      expect(response.body.investment).toHaveProperty('symbol', 'FUND001');
    });

    it('should return 400 for invalid asset type', async () => {
      const invalidInvestmentData = {
        accountId,
        assetType: 'invalid-type',
        symbol: 'INVALID',
        amountInvested: 1000.00,
        quantity: 1,
        purchasePrice: 1000.00
      };

      const response = await server
        .post('/api/investments')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidInvestmentData)
        .expect(400);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 for negative amount invested', async () => {
      const invalidInvestmentData = {
        ...testData.investments.stock,
        accountId,
        amountInvested: -1000.00
      };

      const response = await server
        .post('/api/investments')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidInvestmentData)
        .expect(400);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 for negative quantity', async () => {
      const invalidInvestmentData = {
        ...testData.investments.stock,
        accountId,
        quantity: -100
      };

      const response = await server
        .post('/api/investments')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidInvestmentData)
        .expect(400);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 for negative purchase price', async () => {
      const invalidInvestmentData = {
        ...testData.investments.stock,
        accountId,
        purchasePrice: -10.00
      };

      const response = await server
        .post('/api/investments')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidInvestmentData)
        .expect(400);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 for missing required fields', async () => {
      const incompleteInvestmentData = {
        accountId,
        assetType: 'stock'
        // symbol, amountInvested, quantity, purchasePrice faltando
      };

      const response = await server
        .post('/api/investments')
        .set('Authorization', `Bearer ${authToken}`)
        .send(incompleteInvestmentData)
        .expect(400);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 404 for non-existent account', async () => {
      const fakeAccountId = '507f1f77bcf86cd799439011';
      const investmentData = {
        ...testData.investments.stock,
        accountId: fakeAccountId
      };

      const response = await server
        .post('/api/investments')
        .set('Authorization', `Bearer ${authToken}`)
        .send(investmentData)
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 403 for account belonging to another user', async () => {
      // Criar conta para outro usuário
      const otherUserToken = await getAuthToken(testData.users.second);
      const otherAccountResponse = await createTestAccount(otherUserToken, testData.accounts.investment);
      const otherAccountId = otherAccountResponse.account._id;

      const investmentData = {
        ...testData.investments.stock,
        accountId: otherAccountId
      };

      const response = await server
        .post('/api/investments')
        .set('Authorization', `Bearer ${authToken}`)
        .send(investmentData)
        .expect(403);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 401 for missing authentication', async () => {
      const investmentData = {
        ...testData.investments.stock,
        accountId
      };

      const response = await server
        .post('/api/investments')
        .send(investmentData)
        .expect(401);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('GET /api/investments/account/:accountId', () => {
    beforeEach(async () => {
      // Criar alguns investimentos para testar
      await createTestInvestment(authToken, {
        accountId,
        ...testData.investments.stock
      });
      await createTestInvestment(authToken, {
        accountId,
        ...testData.investments.cdb
      });
    });

    it('should return all investments for an account', async () => {
      const response = await server
        .get(`/api/investments/account/${accountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('investments');
      expect(Array.isArray(response.body.investments)).toBe(true);
      expect(response.body.investments).toHaveLength(2);

      // Verificar se todos os investimentos pertencem à conta
      response.body.investments.forEach((investment: any) => {
        expect(investment).toHaveProperty('_id');
        expect(investment).toHaveProperty('assetType');
        expect(investment).toHaveProperty('symbol');
        expect(investment).toHaveProperty('amountInvested');
        expect(investment).toHaveProperty('quantity');
        expect(investment).toHaveProperty('purchasePrice');
        expect(investment).toHaveProperty('accountId', accountId);
      });
    });

    it('should return empty array for account with no investments', async () => {
      // Criar nova conta sem investimentos
      const newAccountResponse = await createTestAccount(authToken, testData.accounts.investment);
      const newAccountId = newAccountResponse.account._id;

      const response = await server
        .get(`/api/investments/account/${newAccountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('investments');
      expect(Array.isArray(response.body.investments)).toBe(true);
      expect(response.body.investments).toHaveLength(0);
    });

    it('should return 404 for non-existent account', async () => {
      const fakeAccountId = '507f1f77bcf86cd799439011';

      const response = await server
        .get(`/api/investments/account/${fakeAccountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 403 for account belonging to another user', async () => {
      // Criar conta para outro usuário
      const otherUserToken = await getAuthToken(testData.users.second);
      const otherAccountResponse = await createTestAccount(otherUserToken, testData.accounts.investment);
      const otherAccountId = otherAccountResponse.account._id;

      const response = await server
        .get(`/api/investments/account/${otherAccountId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 for invalid account ID format', async () => {
      const response = await server
        .get('/api/investments/account/invalid-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body).toHaveProperty('message', 'Invalid account ID format');
    });

    it('should return 401 for missing authentication', async () => {
      const response = await server
        .get(`/api/investments/account/${accountId}`)
        .expect(401);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('GET /api/investments/:id', () => {
    let investmentId: string;

    beforeEach(async () => {
      // Criar um investimento para testar
      const investmentResponse = await createTestInvestment(authToken, {
        accountId,
        ...testData.investments.stock
      });
      investmentId = investmentResponse.investment._id;
    });

    it('should return specific investment by ID', async () => {
      const response = await server
        .get(`/api/investments/${investmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('investment');
      expect(response.body.investment).toHaveProperty('_id', investmentId);
      expect(response.body.investment).toHaveProperty('assetType', testData.investments.stock.assetType);
      expect(response.body.investment).toHaveProperty('symbol', testData.investments.stock.symbol);
      expect(response.body.investment).toHaveProperty('amountInvested', testData.investments.stock.amountInvested);
      expect(response.body.investment).toHaveProperty('quantity', testData.investments.stock.quantity);
      expect(response.body.investment).toHaveProperty('purchasePrice', testData.investments.stock.purchasePrice);
      expect(response.body.investment).toHaveProperty('accountId', accountId);
    });

    it('should return 404 for non-existent investment', async () => {
      const fakeInvestmentId = '507f1f77bcf86cd799439011';

      const response = await server
        .get(`/api/investments/${fakeInvestmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 403 for investment belonging to another user', async () => {
      // Criar investimento para outro usuário
      const otherUserToken = await getAuthToken(testData.users.second);
      const otherAccountResponse = await createTestAccount(otherUserToken, testData.accounts.investment);
      const otherAccountId = otherAccountResponse.account._id;
      const otherInvestmentResponse = await createTestInvestment(otherUserToken, {
        accountId: otherAccountId,
        ...testData.investments.stock
      });
      const otherInvestmentId = otherInvestmentResponse.investment._id;

      const response = await server
        .get(`/api/investments/${otherInvestmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 for invalid investment ID format', async () => {
      const invalidInvestmentId = 'invalid-id';

      const response = await server
        .get(`/api/investments/${invalidInvestmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 401 for missing authentication', async () => {
      const response = await server
        .get(`/api/investments/${investmentId}`)
        .expect(401);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('PUT /api/investments/:id', () => {
    let investmentId: string;

    beforeEach(async () => {
      // Criar um investimento para testar
      const investmentResponse = await createTestInvestment(authToken, {
        accountId,
        ...testData.investments.stock
      });
      investmentId = investmentResponse.investment._id;
    });

    it('should update investment current price successfully', async () => {
      const updateData = {
        currentPrice: 15.00
      };

      const response = await server
        .put(`/api/investments/${investmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Investment updated successfully');
      expect(response.body).toHaveProperty('investment');
      expect(response.body.investment).toHaveProperty('currentPrice', updateData.currentPrice);
    });

    it('should return 404 for non-existent investment', async () => {
      const fakeInvestmentId = '507f1f77bcf86cd799439011';
      const updateData = { currentPrice: 15.00 };

      const response = await server
        .put(`/api/investments/${fakeInvestmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 403 for investment belonging to another user', async () => {
      // Criar investimento para outro usuário
      const otherUserToken = await getAuthToken(testData.users.second);
      const otherAccountResponse = await createTestAccount(otherUserToken, testData.accounts.investment);
      const otherAccountId = otherAccountResponse.account._id;
      const otherInvestmentResponse = await createTestInvestment(otherUserToken, {
        accountId: otherAccountId,
        ...testData.investments.stock
      });
      const otherInvestmentId = otherInvestmentResponse.investment._id;

      const updateData = { currentPrice: 15.00 };

      const response = await server
        .put(`/api/investments/${otherInvestmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(403);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 for negative current price', async () => {
      const updateData = { currentPrice: -5.00 };

      const response = await server
        .put(`/api/investments/${investmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(400);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 for invalid investment ID format', async () => {
      const invalidInvestmentId = 'invalid-id';
      const updateData = { currentPrice: 15.00 };

      const response = await server
        .put(`/api/investments/${invalidInvestmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(400);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 401 for missing authentication', async () => {
      const updateData = { currentPrice: 15.00 };

      const response = await server
        .put(`/api/investments/${investmentId}`)
        .send(updateData)
        .expect(401);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('DELETE /api/investments/:id', () => {
    let investmentId: string;

    beforeEach(async () => {
      // Criar um investimento para testar
      const investmentResponse = await createTestInvestment(authToken, {
        accountId,
        ...testData.investments.stock
      });
      investmentId = investmentResponse.investment._id;
    });

    it('should delete investment successfully', async () => {
      const response = await server
        .delete(`/api/investments/${investmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Investment deleted successfully');

      // Verificar se o investimento foi realmente deletado
      const getResponse = await server
        .get(`/api/investments/${investmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('should return 404 for non-existent investment', async () => {
      const fakeInvestmentId = '507f1f77bcf86cd799439011';

      const response = await server
        .delete(`/api/investments/${fakeInvestmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 403 for investment belonging to another user', async () => {
      // Criar investimento para outro usuário
      const otherUserToken = await getAuthToken(testData.users.second);
      const otherAccountResponse = await createTestAccount(otherUserToken, testData.accounts.investment);
      const otherAccountId = otherAccountResponse.account._id;
      const otherInvestmentResponse = await createTestInvestment(otherUserToken, {
        accountId: otherAccountId,
        ...testData.investments.stock
      });
      const otherInvestmentId = otherInvestmentResponse.investment._id;

      const response = await server
        .delete(`/api/investments/${otherInvestmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 for invalid investment ID format', async () => {
      const invalidInvestmentId = 'invalid-id';

      const response = await server
        .delete(`/api/investments/${invalidInvestmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 401 for missing authentication', async () => {
      const response = await server
        .delete(`/api/investments/${investmentId}`)
        .expect(401);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('Investment Types Validation', () => {
    it('should validate stock investment creation', async () => {
      const stockInvestment = {
        accountId,
        assetType: 'stock',
        symbol: 'AAPL',
        amountInvested: 2000.00,
        quantity: 10,
        purchasePrice: 200.00
      };

      const response = await server
        .post('/api/investments')
        .set('Authorization', `Bearer ${authToken}`)
        .send(stockInvestment)
        .expect(201);

      expect(response.body.investment).toHaveProperty('assetType', 'stock');
      expect(response.body.investment).toHaveProperty('symbol', 'AAPL');
      expect(response.body.investment).toHaveProperty('quantity', 10);
    });

    it('should validate CDB investment creation', async () => {
      const cdbInvestment = {
        accountId,
        assetType: 'cdb',
        symbol: 'CDB002',
        amountInvested: 10000.00,
        quantity: 1,
        purchasePrice: 10000.00
      };

      const response = await server
        .post('/api/investments')
        .set('Authorization', `Bearer ${authToken}`)
        .send(cdbInvestment)
        .expect(201);

      expect(response.body.investment).toHaveProperty('assetType', 'cdb');
      expect(response.body.investment).toHaveProperty('symbol', 'CDB002');
      expect(response.body.investment).toHaveProperty('quantity', 1);
    });

    it('should validate fund investment creation', async () => {
      const fundInvestment = {
        accountId,
        assetType: 'fund',
        symbol: 'FUND002',
        amountInvested: 5000.00,
        quantity: 1,
        purchasePrice: 5000.00
      };

      const response = await server
        .post('/api/investments')
        .set('Authorization', `Bearer ${authToken}`)
        .send(fundInvestment)
        .expect(201);

      expect(response.body.investment).toHaveProperty('assetType', 'fund');
      expect(response.body.investment).toHaveProperty('symbol', 'FUND002');
      expect(response.body.investment).toHaveProperty('quantity', 1);
    });
  });

  describe('Investment Performance Calculation', () => {
    it('should calculate investment performance correctly', async () => {
      // Criar investimento com preço de compra
      const investmentResponse = await createTestInvestment(authToken, {
        accountId,
        ...testData.investments.stock
      });
      const investmentId = investmentResponse.investment._id;

      // Atualizar preço atual
      const currentPrice = 12.00; // Preço atual maior que o de compra (10.00)
      await server
        .put(`/api/investments/${investmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ currentPrice })
        .expect(200);

      // Obter investimento atualizado
      const response = await server
        .get(`/api/investments/${investmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.investment).toHaveProperty('currentPrice', currentPrice);
      expect(response.body.investment).toHaveProperty('purchasePrice', testData.investments.stock.purchasePrice);
    });

    it('should handle investment with no current price', async () => {
      const investmentResponse = await createTestInvestment(authToken, {
        accountId,
        ...testData.investments.stock
      });
      const investmentId = investmentResponse.investment._id;

      const response = await server
        .get(`/api/investments/${investmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.investment).toHaveProperty('purchasePrice', testData.investments.stock.purchasePrice);
      expect(response.body.investment).not.toHaveProperty('currentPrice');
    });
  });
}); 