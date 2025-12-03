import mongoose, { Document, Schema } from 'mongoose';

export interface IInvestment extends Document {
  accountId: mongoose.Types.ObjectId;
  assetType: 'stock' | 'cdb' | 'fund';
  symbol: string;
  amountInvested: number;
  quantity: number;
  purchasePrice: number;
  currentPrice?: number;
  purchaseDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

const investmentSchema = new Schema<IInvestment>({
  accountId: {
    type: Schema.Types.ObjectId,
    ref: 'Account',
    required: [true, 'Account ID is required']
  },
  assetType: {
    type: String,
    enum: ['stock', 'cdb', 'fund'],
    required: [true, 'Asset type is required']
  },
  symbol: {
    type: String,
    required: [true, 'Symbol is required'],
    uppercase: true,
    trim: true
  },
  amountInvested: {
    type: Number,
    required: [true, 'Amount invested is required'],
    min: [0.01, 'Amount invested must be greater than 0']
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [0.01, 'Quantity must be greater than 0']
  },
  purchasePrice: {
    type: Number,
    required: [true, 'Purchase price is required'],
    min: [0.01, 'Purchase price must be greater than 0']
  },
  currentPrice: {
    type: Number,
    min: [0, 'Current price cannot be negative']
  },
  purchaseDate: {
    type: Date,
    required: [true, 'Purchase date is required'],
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for better query performance
investmentSchema.index({ accountId: 1, assetType: 1 });
investmentSchema.index({ symbol: 1 });
investmentSchema.index({ purchaseDate: -1 });

export const Investment = mongoose.model<IInvestment>('Investment', investmentSchema); 