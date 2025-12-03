import { Router } from 'express';
import { getMetrics, updateSystemMetrics } from '../config/metrics';

const router = Router();

// Endpoint for Prometheus metrics
router.get('/metrics', async (req, res) => {
  try {
    // Update system metrics before returning
    updateSystemMetrics();
    
    const metrics = await getMetrics();
    res.set('Content-Type', 'text/plain');
    res.send(metrics);
  } catch (error) {
    console.error('Error getting metrics:', error);
    res.status(500).json({ error: 'Failed to get metrics' });
  }
});

// Health check endpoint
router.get('/health', (req, res) => {
  const health = {
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development',
  };
  
  res.json(health);
});

// Detailed health check
router.get('/health/detailed', async (req, res) => {
  try {
    const health = {
      status: 'OK',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      checks: {
        database: 'OK', // In production, verify MongoDB connection
        redis: 'OK',    // In production, verify Redis connection
        rabbitmq: 'OK', // Em produção, verificar conexão com RabbitMQ
      },
    };
    
    res.json(health);
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(503).json({
      status: 'ERROR',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router; 
