const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const asyncHandler = require("../middleware/asyncHandler");
const transporter = require("../utils/emailService");
const getFullImageUrl = require("../utils/getFullImageUrl");

// ✅ NEW: Import the Activity Log service
const { logActivity } = require("../utils/logService");

const fs = require("fs");
const path = require("path");

const createUser = asyncHandler(async (req, res) => {

    const { name, email, password, age } = req.body;

    const existingUser = await User.findOne({ email });

    if (existingUser) {
        return res.status(400).json({
            success: false,
            message: "Email already exists"
        });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const image = req.file
        ? `/uploads/users/${req.file.filename}`
        : null;

    const user = await User.create({
        name,
        email,
        password: hashedPassword,
        age,
        image
    });

    const userResponse = await User.findById(user._id).select(
        "-password -refreshToken -resetPasswordToken -resetPasswordExpires"
    );

    res.status(201).json({
        success: true,
        data: {
            ...userResponse.toObject(),
            image: getFullImageUrl(req, userResponse.image)
        }
    });

    // 🔹 OPTION 2: Log registration & send welcome email (non-blocking)
    logActivity({
        userId: user._id,
        action: 'USER_REGISTERED',
        details: { email: user.email, name: user.name },
        req
    });

    transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: user.email,
        subject: '🏗️ Welcome to Wardak Construction!',
        html: `
            <h2>Welcome ${user.name}!</h2>
            <p>Your account has been created successfully.</p>
            <p>You can now log in and explore our services.</p>
            <p>If you have any questions, feel free to contact us.</p>
            <br>
            <p>- Wardak Construction Team</p>
        `
    }).catch(err => console.error('[WELCOME EMAIL ERROR]', err.message));
});

const loginUser = asyncHandler(async (req, res) => {

    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
        return res.status(401).json({
            success: false,
            message: "Invalid credentials"
        });
    }

    const isMatch = await bcrypt.compare(
        password,
        user.password
    );

    if (!isMatch) {
        return res.status(401).json({
            success: false,
            message: "Invalid credentials"
        });
    }

    const accessToken = jwt.sign(
        {
            id: user._id,
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
        {
            id: user._id
        },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: "7d" }
    );
    user.refreshToken = refreshToken;
    await user.save();

    res.status(200).json({
        success: true,
        accessToken,
        refreshToken
    });

    // 🔹 OPTION 2: Log login & send security alert email (non-blocking)
    logActivity({
        userId: user._id,
        action: 'USER_LOGIN',
        details: { email: user.email },
        req
    });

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
});

const refreshAccessToken = asyncHandler(async (req, res) => {

    const { refreshToken } = req.body;

    if (!refreshToken) {
        return res.status(401).json({
            success: false,
            message: "Refresh token required"
        });
    }
    let decoded;

    try {
        decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid refresh token"
        });
    }

    const user = await User.findById(decoded.id);

    if (!user || user.refreshToken !== refreshToken) {
        return res.status(401).json({
            success: false,
            message: "Invalid refresh token"
        });
    }

    const accessToken = jwt.sign(
        {
            id: user._id,
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: "15m" }
    );

    const newRefreshToken = jwt.sign(
        {
            id: user._id
        },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: "7d" }
    );

    user.refreshToken = newRefreshToken;
    await user.save();

    res.status(200).json({
        success: true,
        accessToken,
        refreshToken: newRefreshToken
    });

});

const getUsers = asyncHandler(async (req, res) => {

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";
    const skip = (page - 1) * limit;

    const query = search
        ? {
            $or: [
                { name: { $regex: search, $options: "i" } },
                { email: { $regex: search, $options: "i" } }
            ]
        }
        : {};

    const totalUsers = await User.countDocuments(query);

    const sort = req.query.sort || "-createdAt";

    const users = await User.find(query)
        .select("-password -refreshToken -resetPasswordToken -resetPasswordExpires")
        .sort(sort)
        .skip(skip)
        .limit(limit);

    res.status(200).json({
        success: true,
        page,
        limit,
        totalUsers,
        totalPages: Math.ceil(totalUsers / limit),
        data: users.map(user => ({
            ...user.toObject(),
            image: getFullImageUrl(req, user.image)
        }))
    });
});

const getUserById = asyncHandler(async (req, res) => {

    const user = await User.findById(req.params.id)
        .select("-password -refreshToken -resetPasswordToken -resetPasswordExpires");

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "User not found"
        });
    }

    res.status(200).json({
        success: true,
        data: {
            ...user.toObject(),
            image: getFullImageUrl(req, user.image)
        }
    });
});

// =========================
// UPDATE USER (ADMIN)
// =========================
const updateUser = asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "User not found"
        });
    }

    // =========================
    // HANDLE IMAGE FIRST
    // =========================
    if (req.file) {

        // delete old image safely
        if (user.image) {
            const imageName = user.image.split("/").pop();

            const imagePath = path.join(
                __dirname,
                "../uploads/users",
                imageName
            );

            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        // save new image
        user.image = `/uploads/users/${req.file.filename}`;
    }

    // =========================
    // UPDATE OTHER FIELDS
    // =========================
    user.name = req.body.name ?? user.name;
    user.email = req.body.email ?? user.email;

    if (req.body.role !== undefined) {
        user.role = req.body.role;
    }

    await user.save();

    // =========================
    // RETURN SAME UPDATED OBJECT (NO SECOND QUERY)
    // =========================
    const responseUser = user.toObject();

    return res.status(200).json({
        success: true,
        message: "User updated successfully",
        data: {
            ...responseUser,
            image: getFullImageUrl(req, responseUser.image)
        }
    });
});
/**
 * DELETE user by ID (Admin only)
 */
const deleteUser = asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    
    if (!user) {
        return res.status(404).json({
            success: false,
            message: "User not found"
        });
    }

    // ✅ Delete the user's profile image from disk if it exists
    if (user.profileImage) {
        const imageName = user.profileImage.split("/").pop();
        if (imageName) {
            const imagePath = path.join(__dirname, "../uploads/users", imageName);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
                console.log(`🗑️ Deleted avatar for user ${user.email}: ${imageName}`);
            }
        }
    }

    // Delete the user from database
    await user.deleteOne();

    res.status(200).json({
        success: true,
        message: "User deleted successfully"
    });

    // 🔹 OPTION 2: Log admin action (who deleted which user)
    logActivity({
        userId: req.user?.id || null,
        action: 'USER_DELETED',
        details: { 
            deletedUserId: user._id,
            deletedEmail: user.email,
            deletedName: user.name
        },
        req
    });
});

const getProfile = asyncHandler(async (req, res) => {

    const user = await User.findById(req.user.id)
        .select("-password -refreshToken -resetPasswordToken -resetPasswordExpires");

    res.status(200).json({
        success: true,
        data: {
            ...user.toObject(),
            image: getFullImageUrl(req, user.image)
        }
    });
});

const logoutUser = asyncHandler(async (req, res) => {

    const { refreshToken } = req.body;

    if (!refreshToken) {
        return res.status(400).json({
            success: false,
            message: "Refresh token required"
        });
    }

    let userId = null;
    try {
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
        userId = decoded.id;
        await User.findByIdAndUpdate(decoded.id, {
            refreshToken: null
        });
    } catch (error) {
        // still allow logout even if token is invalid
    }

    res.status(200).json({
        success: true,
        message: "Logged out successfully"
    });

    // 🔹 OPTION 2: Log logout (if we have the user ID)
    if (userId) {
        logActivity({
            userId: userId,
            action: 'USER_LOGOUT',
            details: { logoutTime: new Date().toISOString() },
            req
        });
    }
});

const forgotPassword = asyncHandler(async (req, res) => {

    const { email } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "User not found"
        });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");

    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

    await user.save();

    const resetLink =
        `http://localhost:5000/api/users/reset-password/${resetToken}`;

    try {
        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: user.email,
            subject: "Password Reset Request",
            html: `
                <h2>Password Reset Request</h2>
                <p>You requested to reset your password.</p>
                <p>Click the link below to reset your password:</p>
                <a href="${resetLink}">
                    ${resetLink}
                </a>
                <p>This link expires in 15 minutes.</p>
            `
        });

        res.status(200).json({
            success: true,
            message: "Reset email sent successfully"
        });

        // 🔹 OPTION 2: Log password reset request
        logActivity({
            userId: user._id,
            action: 'PASSWORD_RESET_REQUESTED',
            details: { email: user.email },
            req
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Email sending failed"
        });
    }
});

const resetPassword = asyncHandler(async (req, res) => {

    const { token } = req.params;
    const { newPassword } = req.body;

    if (!token || !newPassword) {
        return res.status(400).json({
            success: false,
            message: "Token and new password are required"
        });
    }

    const user = await User.findOne({
        resetPasswordToken: token,
        resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
        return res.status(400).json({
            success: false,
            message: "Invalid or expired reset token"
        });
    }
    if (newPassword.length < 6) {
        return res.status(400).json({
            success: false,
            message: "Password too short"
        });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;

    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;

    await user.save();

    res.status(200).json({
        success: true,
        message: "Password reset successful"
    });

    // 🔹 OPTION 2: Log successful password reset
    logActivity({
        userId: user._id,
        action: 'PASSWORD_RESET_COMPLETED',
        details: { email: user.email },
        req
    });
});

const updateProfile = asyncHandler(async (req, res) => {

    const user = await User.findById(req.user.id);

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "User not found"
        });
    }

    user.name = req.body.name ?? user.name;
    user.email = req.body.email ?? user.email;
    user.age = req.body.age ?? user.age;

    // IMAGE UPDATE
    if (req.file) {

        if (user.image) {
            const oldImageName = user.image.split("/").pop();

            const oldImagePath = path.join(
                __dirname,
                "../uploads/users",
                oldImageName
            );

            if (fs.existsSync(oldImagePath)) {
                fs.unlinkSync(oldImagePath);
            }
        }

        user.image = `/uploads/users/${req.file.filename}`;
    }

    await user.save();

    const responseUser = user.toObject();

    return res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        data: {
            ...responseUser,
            image: getFullImageUrl(req, responseUser.image)
        }
    });

    // 🔹 OPTION 2: Log profile update
    logActivity({
        userId: req.user.id,
        action: 'PROFILE_UPDATED',
        details: { 
            email: user.email,
            updatedFields: Object.keys(req.body).filter(k => k !== 'password')
        },
        req
    });
});

const changePassword = asyncHandler(async (req, res) => {

    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user.id);

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "User not found"
        });
    }

    const isMatch = await bcrypt.compare(
        currentPassword,
        user.password
    );

    if (!isMatch) {
        return res.status(400).json({
            success: false,
            message: "Old password is incorrect"
        });
    }

    const hashedPassword = await bcrypt.hash(
        newPassword,
        10
    );

    user.password = hashedPassword;

    await user.save();

    res.status(200).json({
        success: true,
        message: "Password changed successfully"
    });

    // 🔹 OPTION 2: Log password change & send security alert
    logActivity({
        userId: req.user.id,
        action: 'PASSWORD_CHANGED',
        details: { email: user.email },
        req
    });

    transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: user.email,
        subject: '🔑 Your Password Was Changed',
        html: `
            <h2>Hello ${user.name || 'there'},</h2>
            <p>Your password for your Wardak Construction account was changed successfully.</p>
            <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
            <p><strong>IP:</strong> ${req.ip || req.connection?.remoteAddress || 'unknown'}</p>
            <p>If you did not request this change, please contact us immediately.</p>
            <br>
            <p>- Wardak Construction Team</p>
        `
    }).catch(err => console.error('[PASSWORD CHANGE EMAIL ERROR]', err.message));
});

module.exports = {
    createUser,
    getUsers,
    getUserById,
    updateUser,
    deleteUser,
    loginUser,
    refreshAccessToken,
    logoutUser,
    getProfile,
    forgotPassword,
    resetPassword,
    updateProfile,
    changePassword

};