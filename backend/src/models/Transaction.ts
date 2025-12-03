import mongoose, { Document, Schema } from 'mongoose';

export interface ITransaction extends Document {
  accountId?: mongoose.Types.ObjectId;
  type: 'deposit' | 'withdraw' | 'transfer' | 'buy' | 'sell';
  amount: number;
  currency: string;
  description: string;
  status: 'pending' | 'completed' | 'failed';
  relatedTransactionId?: mongoose.Types.ObjectId;
  // Investment transaction fields
  asset?: string;
  quantity?: number;
  price?: number;
  date?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const transactionSchema = new Schema<ITransaction>({
  accountId: {
    type: Schema.Types.ObjectId,
    ref: 'Account',
    required: function(this: ITransaction) {
      return ['deposit', 'withdraw', 'transfer'].includes(this.type);
    }
  },
  type: {
    type: String,
    enum: ['deposit', 'withdraw', 'transfer', 'buy', 'sell'],
    required: [true, 'Transaction type is required']
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0.01, 'Amount must be greater than 0']
  },
  currency: {
    type: String,
    default: 'BRL',
    uppercase: true
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: [200, 'Description cannot be more than 200 characters']
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed'],
    default: 'pending'
  },
  relatedTransactionId: {
    type: Schema.Types.ObjectId,
    ref: 'Transaction'
  },
  // Investment transaction fields
  asset: {
    type: String,
    uppercase: true,
    trim: true,
    required: function(this: ITransaction) {
      return ['buy', 'sell'].includes(this.type);
    }
  },
  quantity: {
    type: Number,
    min: [0.01, 'Quantity must be greater than 0'],
    required: function(this: ITransaction) {
      return ['buy', 'sell'].includes(this.type);
    }
  },
  price: {
    type: Number,
    min: [0.01, 'Price must be greater than 0'],
    required: function(this: ITransaction) {
      return ['buy', 'sell'].includes(this.type);
    }
  },
  date: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for better query performance
transactionSchema.index({ accountId: 1, createdAt: -1 });
transactionSchema.index({ status: 1 });
transactionSchema.index({ type: 1, createdAt: -1 });
transactionSchema.index({ asset: 1 }); // For investment transactions

export const Transaction = mongoose.model<ITransaction>('Transaction', transactionSchema); 