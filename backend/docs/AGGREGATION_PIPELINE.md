# Aggregation Pipeline - Financial Management System

This document describes the Aggregation Pipeline features implemented in the financial management system, using MongoDB Aggregation for advanced balance calculations and statement generation.

## 📊 Overview

MongoDB Aggregation Pipeline allows processing documents and returning computed results. In our system, we use it to:

- Calculate real balances based on transactions
- Generate detailed statements with running balance
- Create consolidated financial summaries
- Analyze period-based statistics
- Detect data inconsistencies

## 🚀 Implemented Features

### 1. Real Balance Calculation

**Endpoint**: `GET /api/aggregation/balance/:accountId`

Calculates the real account balance based on all transactions, allowing detection of inconsistencies between stored and computed balances.

#### Pipeline MongoDB Utilizado:
#### MongoDB Pipeline Used:
```javascript
[
  {
    $match: {
      accountId: ObjectId,
      status: 'completed'
    }
  },
  {
    $group: {
      _id: null,
      totalDeposits: {
        $sum: {
          $cond: [
            { $eq: ['$type', 'deposit'] },
            '$amount',
            0
          ]
        }
      },
      totalWithdrawals: {
        $sum: {
          $cond: [
            { $eq: ['$type', 'withdraw'] },
            '$amount',
            0
          ]
        }
      },
      totalTransfersOut: {
        $sum: {
          $cond: [
            { $eq: ['$type', 'transfer'] },
            '$amount',
            0
          ]
        }
      },
      transactionCount: { $sum: 1 },
      lastTransactionDate: { $max: '$createdAt' }
    }
  }
]
```

#### Response:
```json
{
  "message": "Balance calculated successfully",
  "data": {
    "accountId": "507f1f77bcf86cd799439011",
    "currentBalance": 1500.00,
    "calculatedBalance": 1498.50,
    "difference": 1.50,
    "transactionCount": 25,
    "lastTransactionDate": "2024-01-15T10:30:00.000Z"
  }
}
```

### 2. Detailed Statement Generation

**Endpoint**: `GET /api/aggregation/statement/:accountId`

Generates a complete statement with opening and closing balances and all movements ordered chronologically.

#### Parameters:
- `startDate`: Start date (ISO 8601)
- `endDate`: End date (ISO 8601)

#### Opening Balance Pipeline:
```javascript
[
  {
    $match: {
      accountId: ObjectId,
      status: 'completed',
      createdAt: { $lt: startDate }
    }
  },
  {
    $group: {
      _id: null,
      totalDeposits: {
        $sum: {
          $cond: [
            { $eq: ['$type', 'deposit'] },
            '$amount',
            0
          ]
        }
      },
      totalWithdrawals: {
        $sum: {
          $cond: [
            { $eq: ['$type', 'withdraw'] },
            '$amount',
            0
          ]
        }
      },
      totalTransfersOut: {
        $sum: {
          $cond: [
            { $eq: ['$type', 'transfer'] },
            '$amount',
            0
          ]
        }
      }
    }
  }
]
```

#### Response:
```json
{
  "message": "Statement generated successfully",
  "data": {
    "accountId": "507f1f77bcf86cd799439011",
    "accountType": "checking",
    "currency": "BRL",
    "startDate": "2024-01-01T00:00:00.000Z",
    "endDate": "2024-01-31T23:59:59.999Z",
    "openingBalance": 1000.00,
    "closingBalance": 1500.00,
    "totalDeposits": 2000.00,
    "totalWithdrawals": 1500.00,
    "netFlow": 500.00,
    "transactions": [
      {
        "date": "2024-01-15T09:00:00.000Z",
        "type": "deposit",
        "amount": 1000.00,
        "description": "Salary",
        "balance": 2000.00,
        "status": "completed"
      }
    ],
    "summary": {
      "transactionCount": 15,
      "averageTransactionAmount": 166.67,
      "largestTransaction": 1000.00,
      "smallestTransaction": 10.00
    }
  }
}
```

### 3. Consolidated Financial Summary

**Endpoint**: `GET /api/aggregation/summary`

Generates a financial summary of all user accounts with breakdown by category.

#### Main Pipeline:
```javascript
[
  {
    $match: {
      accountId: { $in: accountIds },
      status: 'completed',
      createdAt: { $gte: startDate, $lte: endDate }
    }
  },
  {
    $group: {
      _id: '$accountId',
      totalDeposits: {
        $sum: {
          $cond: [
            { $eq: ['$type', 'deposit'] },
            '$amount',
            0
          ]
        }
      },
      totalWithdrawals: {
        $sum: {
          $cond: [
            { $eq: ['$type', 'withdraw'] },
            '$amount',
            0
          ]
        }
      },
      totalTransfers: {
        $sum: {
          $cond: [
            { $eq: ['$type', 'transfer'] },
            '$amount',
            0
          ]
        }
      },
      transactionCount: { $sum: 1 }
    }
  },
  {
    $lookup: {
      from: 'accounts',
      localField: '_id',
      foreignField: '_id',
      as: 'account'
    }
  }
]
```

### 4. Period Statistics

**Endpoint**: `GET /api/aggregation/statistics/:accountId`

Calculates statistics grouped by day, week, month, or year.

#### Parameters:
- `period`: 'day', 'week', 'month', 'year'

#### Pipeline:
```javascript
[
  {
    $match: {
      accountId: ObjectId,
      status: 'completed',
      createdAt: { $gte: startDate, $lte: now }
    }
  },
  {
    $group: {
      _id: {
        $dateToString: {
          format: period === 'day' ? '%Y-%m-%d %H' : '%Y-%m-%d',
          date: '$createdAt'
        }
      },
      totalAmount: { $sum: '$amount' },
      transactionCount: { $sum: 1 },
      deposits: {
        $sum: {
          $cond: [
            { $eq: ['$type', 'deposit'] },
            '$amount',
            0
          ]
        }
      },
      withdrawals: {
        $sum: {
          $cond: [
            { $eq: ['$type', 'withdraw'] },
            '$amount',
            0
          ]
        }
      },
      transfers: {
        $sum: {
          $cond: [
            { $eq: ['$type', 'transfer'] },
            '$amount',
            0
          ]
        }
      }
    }
  },
  {
    $sort: { _id: 1 }
  }
]
```

### 5. Inconsistency Check

**Endpoint**: `GET /api/aggregation/inconsistencies`

Identifies differences between stored and calculated balances across all user accounts.

#### Response:
```json
{
  "message": "Balance inconsistencies checked successfully",
  "data": {
    "inconsistencies": [
      {
        "accountId": "507f1f77bcf86cd799439011",
        "currentBalance": 1500.00,
        "calculatedBalance": 1498.50,
        "difference": 1.50,
        "transactionCount": 25
      }
    ],
    "count": 1,
    "hasInconsistencies": true
  }
}
```
