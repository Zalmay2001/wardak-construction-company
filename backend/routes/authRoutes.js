const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const asyncHandler = require("../middleware/asyncHandler");

// ✅ Import Activity Log and Email services
const { logActivity } = require("../utils/logService");
const transporter = require("../utils/emailService");

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post("/register", asyncHandler(async (req, res) => {
    const { name, email, password, role } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        return res.status(400).json({
            success: false,
            message: "User already exists with this email"
        });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
        name,
        email,
        password: hashedPassword,
        role: role || "user"
    });

    // Generate token
    const token = jwt.sign(
        { id: user._id, email: user.email, role: user.role },
        process.env.JWT_SECRET || "your_jwt_secret_key_here",
        { expiresIn: "7d" }
    );

    res.status(201).json({
        success: true,
        token,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    });

    // 🔹 LOG: Registration
    logActivity({
        userId: user._id,
        action: 'USER_REGISTERED',
        details: { email: user.email, name: user.name },
        req
    });

    // 📧 Welcome email (non-blocking)
    if (process.env.EMAIL_USER) {
        transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: user.email,
            subject: '🏗️ Welcome to Wardak Construction!',
            html: `
                <h2>Welcome ${user.name}!</h2>
                <p>Your account has been created successfully.</p>
                <p>You can now log in and explore our services.</p>
                <br>
                <p>- Wardak Construction Team</p>
            `
        }).catch(err => console.error('[WELCOME EMAIL ERROR]', err.message));
    }
}));

/**
 * POST /api/auth/login
 * Login user
 */
router.post("/login", asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
        return res.status(401).json({
            success: false,
            message: "Invalid credentials"
        });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        return res.status(401).json({
            success: false,
            message: "Invalid credentials"
        });
    }

    // Generate token
    const token = jwt.sign(
        { id: user._id, email: user.email, role: user.role },
        process.env.JWT_SECRET || "your_jwt_secret_key_here",
        { expiresIn: "7d" }
    );

    // ✅ Send response
    res.json({
        success: true,
        token,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    });

    // 🔹 LOG: Login (non-blocking)
    logActivity({
        userId: user._id,
        action: 'USER_LOGIN',
        details: { email: user.email },
        req
    });

    // 📧 Login alert email (non-blocking)
    if (process.env.EMAIL_USER) {
        transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: user.email,
            subject: '🔐 New Login to Your Wardak Account',
            html: `
                <h2>Hello ${user.name || 'there'},</h2>
                <p>We noticed a new login to your Wardak Construction account.</p>
                <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
                <p><strong>IP:</strong> ${req.ip || req.connection?.remoteAddress || 'unknown'}</p>
                <p><strong>Browser:</strong> ${req.headers['user-agent'] || 'unknown'}</p>
                <p>If this wasn't you, please contact us immediately.</p>
                <br>
                <p>- Wardak Construction Team</p>
            `
        }).catch(err => console.error('[LOGIN EMAIL ERROR]', err.message));
    }
}));

/**
 * GET /api/auth/me
 * Get current user
 */
router.get("/me", asyncHandler(async (req, res) => {
    const token = req.headers.authorization?.split(" ")[1];
    
    if (!token) {
        return res.status(401).json({
            success: false,
            message: "No token provided"
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "your_jwt_secret_key_here");
        const user = await User.findById(decoded.id).select("-password");
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        res.json({
            success: true,
            user
        });
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid token"
        });
    }
}));

module.exports = router;