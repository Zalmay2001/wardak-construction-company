const { logActivity } = require('../utils/logService');

// Use this middleware on routes where you want auto-logging
const autoLog = (action, getDetails = (req) => ({})) => {
  return async (req, res, next) => {
    // Store original send to capture response status if needed
    const originalSend = res.send;
    res.send = function (data) {
      // Log after response is sent (non-blocking)
      setImmediate(() => {
        logActivity({
          userId: req.user?._id || req.user?.id || null,
          action,
          details: getDetails(req, res),
          req
        });
      });
      originalSend.call(this, data);
    };
    next();
  };
};

module.exports = { autoLog };