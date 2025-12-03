import { describe, it, expect, beforeEach } from '@jest/globals';
import { getTestServer, createTestUser, loginTestUser, testData } from './setup';

describe('Assets E2E Tests', () => {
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

  describe('GET /api/assets', () => {
    it('should get all assets successfully', async () => {
      const response = await server
        .get('/api/assets')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should return 401 for missing access token', async () => {
      const response = await server
        .get('/api/assets')
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 401);
    });

    it('should return 401 for invalid access token', async () => {
      const response = await server
        .get('/api/assets')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 401);
    });
  });

  describe('GET /api/assets/:symbol', () => {
    it('should get asset by symbol successfully', async () => {
      const response = await server
        .get('/api/assets/AAPL')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('symbol', 'AAPL');
      expect(response.body).toHaveProperty('name');
      expect(response.body).toHaveProperty('currentPrice');
    });

    it('should return 404 for non-existent asset', async () => {
      const response = await server
        .get('/api/assets/INVALID')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 404);
    });

    it('should return 401 for missing access token', async () => {
      const response = await server
        .get('/api/assets/AAPL')
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 401);
    });
  });

  describe('GET /api/assets/:symbol/price', () => {
    it('should get asset price successfully', async () => {
      const response = await server
        .get('/api/assets/AAPL/price')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('symbol', 'AAPL');
      expect(response.body).toHaveProperty('price');
      expect(typeof response.body.price).toBe('number');
    });

    it('should return 404 for non-existent asset', async () => {
      const response = await server
        .get('/api/assets/INVALID/price')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 404);
    });

    it('should return 401 for missing access token', async () => {
      const response = await server
        .get('/api/assets/AAPL/price')
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 401);
    });
  });

  describe('GET /api/assets/:symbol/history', () => {
    it('should get asset price history successfully', async () => {
      const response = await server
        .get('/api/assets/AAPL/history')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      if (response.body.length > 0) {
        expect(response.body[0]).toHaveProperty('date');
        expect(response.body[0]).toHaveProperty('price');
      }
    });

    it('should filter history by date range', async () => {
      const startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const endDate = new Date().toISOString();

      const response = await server
        .get(`/api/assets/AAPL/history?startDate=${startDate}&endDate=${endDate}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should return 404 for non-existent asset', async () => {
      const response = await server
        .get('/api/assets/INVALID/history')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 404);
    });

    it('should return 401 for missing access token', async () => {
      const response = await server
        .get('/api/assets/AAPL/history')
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 401);
    });
  });

  describe('POST /api/assets/watch', () => {
    it('should add asset to watchlist successfully', async () => {
      const watchData = {
        symbol: 'AAPL',
        targetPrice: 160.00
      };

      const response = await server
        .post('/api/assets/watch')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(watchData)
        .expect(201);

      expect(response.body).toHaveProperty('_id');
      expect(response.body).toHaveProperty('symbol', watchData.symbol);
      expect(response.body).toHaveProperty('targetPrice', watchData.targetPrice);
    });

    it('should return 400 for invalid symbol', async () => {
      const watchData = {
        symbol: 'INVALID',
        targetPrice: 160.00
      };

      const response = await server
        .post('/api/assets/watch')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(watchData)
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 400);
    });

    it('should return 400 for negative target price', async () => {
      const watchData = {
        symbol: 'AAPL',
        targetPrice: -160.00
      };

      const response = await server
        .post('/api/assets/watch')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(watchData)
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 400);
    });

    it('should return 401 for missing access token', async () => {
      const watchData = {
        symbol: 'AAPL',
        targetPrice: 160.00
      };

      const response = await server
        .post('/api/assets/watch')
        .send(watchData)
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 401);
    });
  });

  describe('GET /api/assets/watchlist', () => {
    beforeEach(async () => {
      // Adicionar alguns ativos à watchlist
      const watchItems = [
        { symbol: 'AAPL', targetPrice: 160.00 },
        { symbol: 'GOOGL', targetPrice: 2800.00 }
      ];

      for (const item of watchItems) {
        await server
          .post('/api/assets/watch')
          .set('Authorization', `Bearer ${accessToken}`)
          .send(item);
      }
    });

    it('should get watchlist successfully', async () => {
      const response = await server
        .get('/api/assets/watchlist')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });

    it('should return 401 for missing access token', async () => {
      const response = await server
        .get('/api/assets/watchlist')
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 401);
    });
  });

  describe('DELETE /api/assets/watch/:symbol', () => {
    beforeEach(async () => {
      // Adicionar um ativo à watchlist
      await server
        .post('/api/assets/watch')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ symbol: 'AAPL', targetPrice: 160.00 });
    });

    it('should remove asset from watchlist successfully', async () => {
      await server
        .delete('/api/assets/watch/AAPL')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      // Verificar se foi removido
      const response = await server
        .get('/api/assets/watchlist')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const aaplInWatchlist = response.body.find((item: any) => item.symbol === 'AAPL');
      expect(aaplInWatchlist).toBeUndefined();
    });

    it('should return 404 for non-existent watchlist item', async () => {
      const response = await server
        .delete('/api/assets/watch/INVALID')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 404);
    });

    it('should return 401 for missing access token', async () => {
      const response = await server
        .delete('/api/assets/watch/AAPL')
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 401);
    });
  });
}); 