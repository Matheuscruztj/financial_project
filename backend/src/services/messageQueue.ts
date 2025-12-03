import amqp from 'amqplib';
import logger from '../config/logger';

let connection: any;
let channel: any;

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const setupMessageQueue = async (retries = 5, delay = 3000): Promise<void> => {
  let lastError: any;
  
  for (let i = 0; i < retries; i++) {
    try {
      const rabbitmqUrl = process.env.RABBITMQ_URL || 'amqp://admin:password@localhost:5672';
      connection = await amqp.connect(rabbitmqUrl);
      channel = await connection.createChannel();

      // Declare queues
      await channel.assertQueue('scheduled-transactions', { durable: true });
      await channel.assertQueue('transaction-processing', { durable: true });
      await channel.assertQueue('notifications', { durable: true });

      logger.info('Message queue setup completed');
      return;
    } catch (error) {
      lastError = error;
      logger.error(`Failed to setup message queue (attempt ${i + 1}/${retries}):`, error);
      
      if (i < retries - 1) {
        logger.info(`Retrying in ${delay}ms...`);
        await sleep(delay);
      }
    }
  }
  
  logger.error('Failed to setup message queue after all retries');
  if (process.env.NODE_ENV === 'production') {
    throw lastError;
  } else {
    logger.warn('Continuing without message queue (dev/test mode)');
    return;
  }
};

export const publishMessage = async (queue: string, message: any): Promise<void> => {
  try {
    await channel.sendToQueue(queue, Buffer.from(JSON.stringify(message)), {
      persistent: true
    });
    logger.info(`Message published to queue: ${queue}`);
  } catch (error) {
    logger.error('Failed to publish message:', error);
    throw error;
  }
};

export const consumeMessages = async (queue: string, callback: (message: any) => Promise<void>): Promise<void> => {
  try {
    await channel.consume(queue, async (msg: any) => {
      if (msg) {
        try {
          const content = JSON.parse(msg.content.toString());
          await callback(content);
          channel.ack(msg);
        } catch (error) {
          logger.error('Error processing message:', error);
          channel.nack(msg);
        }
      }
    });
    logger.info(`Started consuming messages from queue: ${queue}`);
  } catch (error) {
    logger.error('Failed to consume messages:', error);
    throw error;
  }
};

export const closeMessageQueue = async (): Promise<void> => {
  try {
    await channel.close();
    await connection.close();
    logger.info('Message queue connection closed');
  } catch (error) {
    logger.error('Error closing message queue:', error);
  }
}; 
