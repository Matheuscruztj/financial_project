import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let mongoServer: MongoMemoryServer;

export default async function globalSetup() {
  // Configure environment variables for testing
  process.env.NODE_ENV = 'test';
  process.env.ENABLE_TELEMETRY = 'false';
  process.env.JWT_SECRET = 'test-jwt-secret-key';
  process.env.RABBITMQ_URL = 'amqp://localhost:5672';
  process.env.PORT = '0'; // Use random port for tests
  
  // Start MongoDB in memory
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  process.env.MONGODB_URI = mongoUri;
  
  // Connect to test database
  await mongoose.connect(mongoUri);
  
  // Store mongoServer for cleanup in global teardown
  (global as any).__mongoServer = mongoServer;
} 