const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");

const {
    getMonthlyContactAnalytics,
    getMonthlyProjectAnalytics,
    getAnalytics
} = require("../controllers/analyticsController");

router.get("/overview", protect, adminOnly, getAnalytics);
router.get("/contacts/monthly", protect, adminOnly, getMonthlyContactAnalytics);
router.get("/projects/monthly", protect, adminOnly, getMonthlyProjectAnalytics);

module.exports = router;