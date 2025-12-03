import mongoose, { Document, Schema } from 'mongoose';

export interface IAuditLog extends Document {
  action: string;
  userId: mongoose.Types.ObjectId;
  resourceType: string;
  resourceId?: mongoose.Types.ObjectId;
  payload: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Date;
}

const auditLogSchema = new Schema<IAuditLog>({
  action: {
    type: String,
    required: [true, 'Action is required'],
    enum: ['CREATE', 'READ', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'TRANSACTION']
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  resourceType: {
    type: String,
    required: [true, 'Resource type is required'],
    enum: ['USER', 'ACCOUNT', 'TRANSACTION', 'INVESTMENT', 'SCHEDULED_TRANSACTION']
  },
  resourceId: {
    type: Schema.Types.ObjectId
  },
  payload: {
    type: Schema.Types.Mixed,
    required: [true, 'Payload is required']
  },
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: false
});

// Indexes for better query performance
auditLogSchema.index({ userId: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, timestamp: -1 });
auditLogSchema.index({ resourceType: 1, resourceId: 1 });

export const AuditLog = mongoose.model<IAuditLog>('AuditLog', auditLogSchema); 