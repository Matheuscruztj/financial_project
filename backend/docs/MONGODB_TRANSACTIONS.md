# MongoDB Transactions Implementation

## Overview

This document describes the implementation of MongoDB Transactions (sessions) to ensure data consistency in critical operations of the financial management system.

## Implemented Features

### 1. MongoDB Transaction Configuration

**File**: `src/config/database.ts`

- Settings added to support MongoDB transactions:
  - `retryWrites: true`
  - `w: 'majority'`
- Utility function `withTransaction()` to execute operations within a transaction
- Function `checkTransactionSupport()` to verify transaction support

### 2. Transaction Service

**File**: `src/services/transactionService.ts`

Dedicated service to manage transactions with methods:

- `executeSimpleTransaction()` - Deposits and withdrawals
- `executeTransfer()` - Transfers between accounts
- `executeScheduledTransaction()` - Scheduled transactions
- `verifyAccountOwnership()` - Account ownership verification
- `verifyMultipleAccountOwnership()` - Multiple account ownership verification

### 3. Updated Routes

#### Transactions (`src/routes/transactions.ts`)
- **POST /api/transactions** - Create transactions using MongoDB transaction
- Support for deposits, withdrawals, and transfers
- Account ownership verification within the transaction
- Specific error handling

#### Scheduled Transactions (`src/routes/scheduledTransactions.ts`)
- **POST /api/scheduled-transactions** - Create using MongoDB transaction
- **PUT /api/scheduled-transactions/:id** - Update using MongoDB transaction
- **DELETE /api/scheduled-transactions/:id** - Delete using MongoDB transaction

### 4. Scheduled Transaction Executor

**File**: `src/services/scheduledTransactionExecutor.ts`

- Refactored to use MongoDB transactions
- Execution of scheduled transactions with guaranteed consistency
- Failure marking using MongoDB transaction

## Benefits

### 1. Data Consistency
- Operations involving multiple collections are atomic
- Automatic rollback on failure
- Data integrity guaranteed

### 2. Protected Critical Operations
- **Transfers**: Debit one account and credit another
- **Scheduled Transactions**: Create transaction and update balance
- **Ownership Verification**: Ensure accounts belong to the user

### 3. Improved Error Handling
- Specific errors for different scenarios
- Automatic rollback on failure
- Detailed logs for debugging

## Usage Examples

### Account Transfer
```typescript
const result = await withTransaction(async (session) => {
  await TransactionService.verifyAccountOwnership(sourceAccountId, userId, session);
  await TransactionService.verifyAccountOwnership(targetAccountId, userId, session);
  return await TransactionService.executeTransfer(transactionData, session);
});
```

### Scheduled Transaction
```typescript
const result = await withTransaction(async (session) => {
  return await TransactionService.executeScheduledTransaction(scheduledTx, session);
});
```

## Support Verification

The system automatically checks if MongoDB supports transactions at startup:

```typescript
const transactionSupport = await checkTransactionSupport();
if (transactionSupport) {
  logger.info('✅ MongoDB transactions are supported and enabled');
} else {
  logger.warn('⚠️ MongoDB transactions are not supported - running in fallback mode');
}
```

## MongoDB Requirements

To use MongoDB transactions:

1. **MongoDB 4.0+** for replica set transactions
2. **MongoDB 4.2+** for sharded transactions
3. **Replica Set** configured (not supported in standalone)
4. **Proper write concern** configuration

## Operations Protected by Transactions

### 1. Transaction Creation
- Account ownership verification
- Transaction record creation
- Account balance update
- For transfers: operation on two accounts

### 2. Scheduled Transactions
- Scheduled record creation
- Account ownership verification
- For transfers: verification of both accounts

### 3. Execution of Scheduled Transactions
- Real transaction creation
- Account balance update
- Mark as executed
- Failure handling

### 4. Update/Delete Scheduled Transactions
- Ownership verification
- Check if already executed
- Update/delete operation

## Logs and Monitoring

All operations within transactions are logged in detail:

```typescript
logger.info('Transaction created with MongoDB transaction:', { 
  transactionId: 'single',
  userId: req.user._id,
  type: 'deposit',
  amount: 1000
});
```

## Error Handling

Specific errors are handled and returned appropriately:

- `Insufficient balance`
- `Account not found`
- `Cannot update executed`
- `Scheduled date must be in the future`

## Performance

- Transactions kept as short as possible
- Notifications and WebSocket executed outside the transaction
- Read operations optimized within the transaction
- Sessions managed automatically

## Testing

Recommended tests:

1. Success: Valid account transfer
2. Failure: Transfer more than available balance
3. Concurrency: Multiple simultaneous operations
4. Network: Simulate connection failures

## Next Steps

1. Integration tests for transactions
2. Metrics: Add transaction performance metrics
3. Retry Logic for failed transactions
4. Distributed Transactions support (if needed)
