const mongoose = require('mongoose');

const ActivityLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  action: { type: String, required: true, index: true }, // e.g., "USER_LOGIN", "PROJECT_ADDED"
  details: { type: mongoose.Schema.Types.Mixed, default: {} }, // flexible JSON
  ipAddress: { type: String },
  userAgent: { type: String },
  createdAt: { type: Date, default: Date.now, index: true }
});

module.exports = mongoose.model('ActivityLog', ActivityLogSchema);