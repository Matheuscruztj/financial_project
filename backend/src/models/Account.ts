import mongoose, { Document, Schema } from 'mongoose';

export interface IAccount extends Document {
  userId: mongoose.Types.ObjectId;
  type: 'checking' | 'investment' | 'credit';
  currency: string;
  balance: number;
  creditLimit?: number;
  createdAt: Date;
  updatedAt: Date;
}

const accountSchema = new Schema<IAccount>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  type: {
    type: String,
    enum: ['checking', 'investment', 'credit'],
    required: [true, 'Account type is required']
  },
  currency: {
    type: String,
    default: 'BRL',
    uppercase: true
  },
  balance: {
    type: Number,
    default: 0
  },
  creditLimit: {
    type: Number,
    min: [0, 'Credit limit cannot be negative'],
    required: function(this: IAccount) {
      return this.type === 'credit';
    }
  }
}, {
  timestamps: true
});

// Index for better query performance
accountSchema.index({ userId: 1, type: 1 });

export const Account = mongoose.model<IAccount>('Account', accountSchema); 