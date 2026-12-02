import mongoose from 'mongoose';

const ONE_HUNDRED_EIGHTY_DAYS_SECONDS = 60 * 60 * 24 * 180;

const ActivityLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true,
  },
  username: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  role: {
    type: String,
    default: 'Unknown',
    trim: true,
    index: true,
  },
  action: {
    type: String,
    enum: ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'],
    required: true,
    index: true,
  },
  section: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  module: {
    type: String,
    required: true,
    trim: true,
  },
  method: {
    type: String,
    required: true,
    trim: true,
  },
  endpoint: {
    type: String,
    required: true,
    trim: true,
  },
  recordId: {
    type: String,
    default: '',
    trim: true,
  },
  statusCode: {
    type: Number,
    required: true,
  },
  payload: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  ipAddress: {
    type: String,
    default: '',
  },
  userAgent: {
    type: String,
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: ONE_HUNDRED_EIGHTY_DAYS_SECONDS, // MongoDB TTL index: auto-delete logs after 180 days
  },
});

ActivityLogSchema.index({ createdAt: -1 });
ActivityLogSchema.index({ section: 1, createdAt: -1 });
ActivityLogSchema.index({ username: 1, createdAt: -1 });
ActivityLogSchema.index({ action: 1, createdAt: -1 });

const ActivityLog = mongoose.model('ActivityLog', ActivityLogSchema);

export default ActivityLog;
