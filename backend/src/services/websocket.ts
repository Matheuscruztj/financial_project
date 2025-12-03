import { Server } from 'socket.io';
import logger from '../config/logger';
import { Account } from '../models/Account';

interface ConnectedUser {
  userId: string;
  socketId: string;
  accounts: string[];
}

const connectedUsers = new Map<string, ConnectedUser>();

export const setupWebSocket = (io: Server) => {
  io.on('connection', (socket) => {
    logger.info('Client connected:', socket.id);

    // Join user to their personal room
    socket.on('join-user', async (userId: string) => {
      try {
        // Get user's accounts
        const accounts = await Account.find({ userId }).select('_id');
        const accountIds = accounts.map(acc => acc._id.toString());

        // Store user connection info
        connectedUsers.set(socket.id, {
          userId,
          socketId: socket.id,
          accounts: accountIds
        });

        // Join user room
        socket.join(`user-${userId}`);
        
        // Join account rooms for real-time updates
        accountIds.forEach(accountId => {
          socket.join(`account-${accountId}`);
        });

        logger.info(`User ${userId} joined their room with ${accountIds.length} accounts`);
      } catch (error) {
        logger.error('Error joining user room:', error);
      }
    });

    // Handle balance updates
    socket.on('balance-update', (data: { userId: string; accountId: string; balance: number }) => {
      socket.to(`user-${data.userId}`).emit('balance-changed', data);
    });

    // Handle transaction notifications
    socket.on('transaction-notification', (data: { userId: string; transaction: any }) => {
      socket.to(`user-${data.userId}`).emit('new-transaction', data.transaction);
    });

    // Handle account balance requests
    socket.on('get-account-balance', async (accountId: string) => {
      try {
        const account = await Account.findById(accountId).select('balance');
        if (account) {
          socket.emit('account-balance', { accountId, balance: account.balance });
        }
      } catch (error) {
        logger.error('Error fetching account balance:', error);
      }
    });

    // Handle user dashboard data requests
    socket.on('get-dashboard-data', async (userId: string) => {
      try {
        const accounts = await Account.find({ userId }).select('_id type balance currency');
        const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
        
        socket.emit('dashboard-data', {
          accounts,
          totalBalance,
          accountCount: accounts.length
        });
      } catch (error) {
        logger.error('Error fetching dashboard data:', error);
      }
    });

    // Handle real-time balance subscription
    socket.on('subscribe-balance', (accountId: string) => {
      socket.join(`balance-${accountId}`);
      logger.info(`Socket ${socket.id} subscribed to balance updates for account ${accountId}`);
    });

    // Handle real-time balance unsubscription
    socket.on('unsubscribe-balance', (accountId: string) => {
      socket.leave(`balance-${accountId}`);
      logger.info(`Socket ${socket.id} unsubscribed from balance updates for account ${accountId}`);
    });

    socket.on('disconnect', () => {
      // Clean up user connection info
      connectedUsers.delete(socket.id);
      logger.info('Client disconnected:', socket.id);
    });
  });

  return io;
};

export const notifyBalanceUpdate = (io: Server, userId: string, accountId: string, balance: number) => {
  // Notify user room
  io.to(`user-${userId}`).emit('balance-changed', { userId, accountId, balance });
  
  // Notify account-specific room
  io.to(`account-${accountId}`).emit('balance-changed', { userId, accountId, balance });
  
  // Notify balance subscription room
  io.to(`balance-${accountId}`).emit('balance-changed', { userId, accountId, balance });
  
  logger.info(`Balance update notified for account ${accountId}: ${balance}`);
};

export const notifyNewTransaction = (io: Server, userId: string, transaction: any) => {
  io.to(`user-${userId}`).emit('new-transaction', transaction);
  
  // Also notify account room
  io.to(`account-${transaction.accountId}`).emit('new-transaction', transaction);
  
  logger.info(`New transaction notified for user ${userId}`);
};

export const notifyScheduledTransactionExecuted = (io: Server, userId: string, scheduledTransaction: any, transaction: any) => {
  io.to(`user-${userId}`).emit('scheduled-transaction-executed', {
    scheduledTransaction,
    transaction
  });
  
  logger.info(`Scheduled transaction executed notification sent for user ${userId}`);
};

export const notifyScheduledTransactionFailed = (io: Server, userId: string, scheduledTransaction: any, reason: string) => {
  io.to(`user-${userId}`).emit('scheduled-transaction-failed', {
    scheduledTransaction,
    reason
  });
  
  logger.info(`Scheduled transaction failed notification sent for user ${userId}`);
};

export const getConnectedUsers = () => {
  return Array.from(connectedUsers.values());
};

export const isUserConnected = (userId: string): boolean => {
  return Array.from(connectedUsers.values()).some(user => user.userId === userId);
}; 