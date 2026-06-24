const ActivityLog = require('../models/ActivityLog');

const logActivity = async ({ userId, action, details = {}, req = null }) => {
  try {
    const logData = {
      userId: userId || null,
      action,
      details,
      ipAddress: req?.ip || req?.connection?.remoteAddress || 'unknown',
      userAgent: req?.headers?.['user-agent'] || 'unknown'
    };
    const log = new ActivityLog(logData);
    await log.save();
    return log;
  } catch (error) {
    console.error('[LOG SERVICE ERROR]', error.message);
    // Never throw – logging should never break your app
  }
};

module.exports = { logActivity };