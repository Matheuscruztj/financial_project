import mongoose, { Document, Schema } from 'mongoose';

export interface IScheduledTransaction extends Document {
  accountId: mongoose.Types.ObjectId;
  type: 'deposit' | 'withdraw' | 'transfer';
  amount: number;
  currency: string;
  description: string;
  scheduledDate: Date;
  executed: boolean;
  executedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const scheduledTransactionSchema = new Schema<IScheduledTransaction>({
  accountId: {
    type: Schema.Types.ObjectId,
    ref: 'Account',
    required: [true, 'Account ID is required']
  },
  type: {
    type: String,
    enum: ['deposit', 'withdraw', 'transfer'],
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
  scheduledDate: {
    type: Date,
    required: [true, 'Scheduled date is required'],
    validate: {
      validator: function(this: IScheduledTransaction, value: Date) {
        return value > new Date();
      },
      message: 'Scheduled date must be in the future'
    }
  },
  executed: {
    type: Boolean,
    default: false
  },
  executedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes for better query performance
scheduledTransactionSchema.index({ scheduledDate: 1, executed: 1 });
scheduledTransactionSchema.index({ accountId: 1, executed: 1 });

export const ScheduledTransaction = mongoose.model<IScheduledTransaction>('ScheduledTransaction', scheduledTransactionSchema); 