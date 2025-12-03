import { describe, it, expect, beforeEach } from '@jest/globals';
import { getTestServer, createTestUser, loginTestUser, testData } from './setup';

describe('Transactions E2E Tests', () => {
  let server: any;
  let accessToken: string;

  beforeEach(async () => {
    server = getTestServer();
    // Criar usuário e fazer login para obter access token
    await createTestUser(testData.users.valid);
    const loginResponse = await loginTestUser({
      email: testData.users.valid.email,
      password: testData.users.valid.password
    });
    accessToken = loginResponse.accessToken;
  });

  describe('POST /api/transactions', () => {
    it('should create a buy transaction successfully', async () => {
      const transactionData = {
        type: 'buy',
        asset: 'AAPL',
        quantity: 10,
        price: 150.00,
        date: new Date().toISOString()
      };

      const response = await server
        .post('/api/transactions')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(transactionData);

      if (response.status !== 201) {
        throw new Error(JSON.stringify(response.body));
      }

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('_id');
      expect(response.body).toHaveProperty('type', transactionData.type);
      expect(response.body).toHaveProperty('asset', transactionData.asset);
      expect(response.body).toHaveProperty('quantity', transactionData.quantity);
      expect(response.body).toHaveProperty('price', transactionData.price);
    });

    it('should create a sell transaction successfully', async () => {
      const transactionData = {
        type: 'sell',
        asset: 'GOOGL',
        quantity: 5,
        price: 2800.00,
        date: new Date().toISOString()
      };

      const response = await server
        .post('/api/transactions')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(transactionData)
        .expect(201);

      expect(response.body).toHaveProperty('_id');
      expect(response.body).toHaveProperty('type', transactionData.type);
      expect(response.body).toHaveProperty('asset', transactionData.asset);
    });

    it('should return 400 for invalid transaction type', async () => {
      const invalidTransactionData = {
        type: 'invalid',
        asset: 'AAPL',
        quantity: 10,
        price: 150.00
      };

      const response = await server
        .post('/api/transactions')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(invalidTransactionData)
        .expect(400);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 for negative quantity', async () => {
      const invalidTransactionData = {
        type: 'buy',
        asset: 'AAPL',
        quantity: -10,
        price: 150.00
      };

      const response = await server
        .post('/api/transactions')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(invalidTransactionData)
        .expect(400);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 for negative price', async () => {
      const invalidTransactionData = {
        type: 'buy',
        asset: 'AAPL',
        quantity: 10,
        price: -150.00
      };

      const response = await server
        .post('/api/transactions')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(invalidTransactionData)
        .expect(400);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 401 for missing access token', async () => {
      const transactionData = {
        type: 'buy',
        asset: 'AAPL',
        quantity: 10,
        price: 150.00
      };

      const response = await server
        .post('/api/transactions')
        .send(transactionData)
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 401);
    });
  });

  describe('GET /api/transactions', () => {
    beforeEach(async () => {
      // Criar algumas transações para teste
      const transactions = [
        {
          type: 'buy',
          asset: 'AAPL',
          quantity: 10,
          price: 150.00,
          date: new Date().toISOString()
        },
        {
          type: 'sell',
          asset: 'GOOGL',
          quantity: 5,
          price: 2800.00,
          date: new Date().toISOString()
        }
      ];

      for (const transaction of transactions) {
        await server
          .post('/api/transactions')
          .set('Authorization', `Bearer ${accessToken}`)
          .send(transaction);
      }
    });

    it('should get all transactions successfully', async () => {
      const response = await server
        .get('/api/transactions')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });

    it('should filter transactions by type', async () => {
      const response = await server
        .get('/api/transactions?type=buy')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      response.body.forEach((transaction: any) => {
        expect(transaction.type).toBe('buy');
      });
    });

    it('should filter transactions by asset', async () => {
      const response = await server
        .get('/api/transactions?asset=AAPL')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      response.body.forEach((transaction: any) => {
        expect(transaction.asset).toBe('AAPL');
      });
    });

    it('should return 401 for missing access token', async () => {
      const response = await server
        .get('/api/transactions')
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 401);
    });
  });

  describe('GET /api/transactions/:id', () => {
    let transactionId: string;

    beforeEach(async () => {
      // Criar uma transação para teste
      const transactionData = {
        type: 'buy',
        asset: 'AAPL',
        quantity: 10,
        price: 150.00,
        date: new Date().toISOString()
      };

      const response = await server
        .post('/api/transactions')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(transactionData);

      transactionId = response.body._id;
    });

    it('should get transaction by id successfully', async () => {
      const response = await server
        .get(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('_id', transactionId);
      expect(response.body).toHaveProperty('type', 'buy');
      expect(response.body).toHaveProperty('asset', 'AAPL');
    });

    it('should return 404 for non-existent transaction', async () => {
      const response = await server
        .get('/api/transactions/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 401 for missing access token', async () => {
      const response = await server
        .get(`/api/transactions/${transactionId}`)
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 401);
    });
  });

  describe('PUT /api/transactions/:id', () => {
    let transactionId: string;

    beforeEach(async () => {
      // Criar uma transação para teste
      const transactionData = {
        type: 'buy',
        asset: 'AAPL',
        quantity: 10,
        price: 150.00,
        date: new Date().toISOString()
      };

      const response = await server
        .post('/api/transactions')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(transactionData);

      transactionId = response.body._id;
    });

    it('should update transaction successfully', async () => {
      const updateData = {
        quantity: 15,
        price: 160.00
      };

      const response = await server
        .put(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('_id', transactionId);
      expect(response.body).toHaveProperty('quantity', updateData.quantity);
      expect(response.body).toHaveProperty('price', updateData.price);
    });

    it('should return 404 for non-existent transaction', async () => {
      const updateData = {
        quantity: 15,
        price: 160.00
      };

      const response = await server
        .put('/api/transactions/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(updateData)
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 401 for missing access token', async () => {
      const updateData = {
        quantity: 15,
        price: 160.00
      };

      const response = await server
        .put(`/api/transactions/${transactionId}`)
        .send(updateData)
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 401);
    });
  });

  describe('DELETE /api/transactions/:id', () => {
    let transactionId: string;

    beforeEach(async () => {
      // Criar uma transação para teste
      const transactionData = {
        type: 'buy',
        asset: 'AAPL',
        quantity: 10,
        price: 150.00,
        date: new Date().toISOString()
      };

      const response = await server
        .post('/api/transactions')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(transactionData);

      transactionId = response.body._id;
    });

    it('should delete transaction successfully', async () => {
      await server
        .delete(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      // Verificar se a transação foi realmente deletada
      await server
        .get(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });

    it('should return 404 for non-existent transaction', async () => {
      const response = await server
        .delete('/api/transactions/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 401 for missing access token', async () => {
      const response = await server
        .delete(`/api/transactions/${transactionId}`)
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 401);
    });
  });
}); 