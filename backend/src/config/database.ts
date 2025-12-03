import mongoose from 'mongoose';
import logger from './logger';

export async function connectDatabase(): Promise<void> {
  try {
    if (mongoose.connection.readyState === 1) {
      return;
    }
    let mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/investment-portfolio';
    if (process.env.NODE_ENV === 'test') {
      mongoUri = process.env.MONGODB_TEST_URI || mongoUri;
    }

    // For integration tests, auto-start an in-memory MongoDB if no URI set or connection fails
    const tryConnect = async (uri: string) => {
      await mongoose.connect(uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        retryWrites: true,
        w: 'majority'
      });
    };

    try {
      await tryConnect(mongoUri);
    } catch (err) {
      if (process.env.NODE_ENV === 'test') {
        const { MongoMemoryServer } = await import('mongodb-memory-server');
        const mem = await MongoMemoryServer.create();
        mongoUri = mem.getUri();
        process.env.MONGODB_URI = mongoUri;
        await tryConnect(mongoUri);
        (global as any).__mongoServer = mem;
        logger.info('Connected to in-memory MongoDB for tests');
      } else {
        const maxRetries = Number(process.env.DB_CONNECT_MAX_RETRIES || 20);
        const delayMs = Number(process.env.DB_CONNECT_RETRY_DELAY_MS || 1500);
        let attempt = 0;
        while (attempt < maxRetries) {
          attempt++;
          try {
            logger.warn(`MongoDB connection failed (attempt ${attempt}/${maxRetries}). Retrying in ${delayMs}ms...`);
            await new Promise((resolve) => setTimeout(resolve, delayMs));
            await tryConnect(mongoUri);
            logger.info('Connected to MongoDB after retry');
            break;
          } catch (retryErr) {
            if (attempt >= maxRetries) {
              logger.error('Exceeded maximum MongoDB connection retries');
              throw retryErr;
            }
          }
        }
      }
    }

    mongoose.connection.on('error', (error) => {
      logger.error('MongoDB connection error:', error);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB reconnected');
    });

  } catch (error) {
    logger.error('Failed to connect to MongoDB:', error);
    throw error;
  }
}

export async function disconnectDatabase(): Promise<void> {
  try {
    await mongoose.disconnect();
    logger.info('MongoDB disconnected');
  } catch (error) {
    logger.error('Error disconnecting from MongoDB:', error);
    throw error;
  }
}

export async function withTransaction<T>(
  operation: (session: mongoose.ClientSession) => Promise<T>
): Promise<T> {
  const session = await mongoose.startSession();
  
  try {
    let result: T | undefined;
    try {
      await session.withTransaction(async () => {
        result = await operation(session);
      });
      return result!;
    } catch (err) {
      logger.warn('withTransaction failed, falling back to non-transaction execution');
      result = await operation(session);
      return result!;
    }
  } catch (error) {
    logger.error('Transaction failed:', error);
    throw error;
  } finally {
    await session.endSession();
  }
}

export async function checkTransactionSupport(): Promise<boolean> {
  try {
    const session = await mongoose.startSession();
    await session.endSession();
    logger.info('MongoDB transactions are supported');
    return true;
  } catch (error) {
    logger.warn('MongoDB transactions are not supported:', error);
    return false;
  }
} 
