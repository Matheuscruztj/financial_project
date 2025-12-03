import mongoose from 'mongoose';

export default async function globalTeardown() {
  // Close MongoDB connection
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
  
  // Stop MongoDB in-memory server
  const mongoServer = (global as any).__mongoServer;
  if (mongoServer) {
    await mongoServer.stop();
  }
} 