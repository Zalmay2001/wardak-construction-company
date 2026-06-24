const User = require("../models/User");
const Project = require("../models/project");
const Service = require("../models/service");
const Testimonial = require("../models/testimonial");
const Contact = require("../models/contact");
const getFullImageUrl = require("../utils/getFullImageUrl");
const asyncHandler = require("../middleware/asyncHandler");
const { logActivity } = require("../utils/logService");

// =========================
// GET DASHBOARD STATS
// =========================
const getDashboardStats = asyncHandler(async (req, res) => {
    const activeFilter = { isDeleted: false };

    const firstDayOfMonth = new Date(
        new Date().getFullYear(),
        new Date().getMonth(),
        1
    );

    // USERS
    const users = await User.countDocuments();
    const adminUsers = await User.countDocuments({ role: "admin" });
    const normalUsers = await User.countDocuments({ role: "user" });

    // PROJECTS
    const projects = await Project.countDocuments(activeFilter);
    const completedProjects = await Project.countDocuments({
        ...activeFilter,
        completed: true
    });
    const pendingProjects = await Project.countDocuments({
        ...activeFilter,
        completed: false
    });

    // SERVICES
    const services = await Service.countDocuments(activeFilter);

    // TESTIMONIALS
    const testimonials = await Testimonial.countDocuments(activeFilter);

    // CONTACTS
    const contacts = await Contact.countDocuments(activeFilter);
    const unreadContacts = await Contact.countDocuments({
        ...activeFilter,
        isRead: false
    });
    const readContacts = await Contact.countDocuments({
        ...activeFilter,
        isRead: true
    });

    // MONTHLY
    const usersThisMonth = await User.countDocuments({
        createdAt: { $gte: firstDayOfMonth }
    });

    const projectsThisMonth = await Project.countDocuments({
        ...activeFilter,
        createdAt: { $gte: firstDayOfMonth }
    });

    const contactsThisMonth = await Contact.countDocuments({
        ...activeFilter,
        createdAt: { $gte: firstDayOfMonth }
    });

    // LATEST DATA
    const latestContacts = await Contact.find(activeFilter)
        .sort({ createdAt: -1 })
        .limit(5)
        .lean();

    const latestProjects = await Project.find(activeFilter)
        .sort({ createdAt: -1 })
        .limit(5)
        .lean();

    const latestUsers = await User.find()
        .select("-password -refreshToken -resetPasswordToken -resetPasswordExpires")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean();

    res.status(200).json({
        success: true,
        data: {
            stats: {
                users,
                adminUsers,
                normalUsers,
                projects,
                completedProjects,
                pendingProjects,
                services,
                testimonials,
                contacts,
                unreadContacts,
                readContacts,
                usersThisMonth,
                projectsThisMonth,
                contactsThisMonth
            },
            latest: {
                contacts: latestContacts,
                projects: latestProjects,
                users: latestUsers
            }
        }
    });

    // ✅ Log dashboard access (non-blocking - admin only)
    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'DASHBOARD_VIEWED',
            details: {
                timestamp: new Date().toISOString()
            },
            req
        });
    });
});

module.exports = {
    getDashboardStats
};