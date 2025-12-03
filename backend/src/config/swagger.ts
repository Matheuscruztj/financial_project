import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Investment Portfolio API',
      version: '1.0.0',
      description: 'API for managing investment portfolios and banking transactions',
      contact: {
        name: 'API Support',
        email: 'support@investment-portfolio.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:30001',
        description: 'Development server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            email: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Account: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            userId: { type: 'string' },
            name: { type: 'string' },
            type: { type: 'string', enum: ['checking', 'investment', 'credit'] },
            balance: { type: 'number' },
            currency: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Transaction: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            accountId: { type: 'string' },
            type: { type: 'string', enum: ['deposit', 'withdraw', 'transfer'] },
            amount: { type: 'number' },
            description: { type: 'string' },
            status: { type: 'string', enum: ['pending', 'completed', 'failed'] },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Investment: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            accountId: { type: 'string' },
            symbol: { type: 'string' },
            quantity: { type: 'number' },
            averagePrice: { type: 'number' },
            currentPrice: { type: 'number' },
            totalValue: { type: 'number' },
            profitLoss: { type: 'number' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            errors: { type: 'array', items: { type: 'string' } }
          }
        }
      }
    }
  },
  apis: [
    './src/routes/*.ts',
    './src/routes/**/*.ts'
  ]
};

export const specs = swaggerJsdoc(options); 
