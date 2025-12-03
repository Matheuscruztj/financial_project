import { describe, it, expect, beforeEach } from '@jest/globals';
import { getTestServer, createTestUser, loginTestUser, testData } from './setup';

describe('Portfolio E2E Tests', () => {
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

  describe('GET /api/portfolio', () => {
    it('should get portfolio summary successfully', async () => {
      const response = await server
        .get('/api/portfolio')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('totalValue');
      expect(response.body).toHaveProperty('totalProfit');
      expect(response.body).toHaveProperty('profitPercentage');
      expect(response.body).toHaveProperty('assets');
      expect(Array.isArray(response.body.assets)).toBe(true);
    });

    it('should return 401 for missing access token', async () => {
      const response = await server
        .get('/api/portfolio')
        .expect(401);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 401 for invalid access token', async () => {
      const response = await server
        .get('/api/portfolio')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('GET /api/portfolio/assets', () => {
    it('should get portfolio assets successfully', async () => {
      const response = await server
        .get('/api/portfolio/assets')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should return 401 for missing access token', async () => {
      const response = await server
        .get('/api/portfolio/assets')
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 401);
    });
  });

  describe('GET /api/portfolio/performance', () => {
    it('should get portfolio performance successfully', async () => {
      const response = await server
        .get('/api/portfolio/performance')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('totalReturn');
      expect(response.body).toHaveProperty('annualizedReturn');
      expect(response.body).toHaveProperty('volatility');
      expect(response.body).toHaveProperty('sharpeRatio');
    });

    it('should return 401 for missing access token', async () => {
      const response = await server
        .get('/api/portfolio/performance')
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 401);
    });
  });

  describe('GET /api/portfolio/transactions', () => {
    it('should get portfolio transactions successfully', async () => {
      const response = await server
        .get('/api/portfolio/transactions')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should return 401 for missing access token', async () => {
      const response = await server
        .get('/api/portfolio/transactions')
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('messageId');
      expect(response.body).toHaveProperty('statusCode', 401);
    });
  });
}); 