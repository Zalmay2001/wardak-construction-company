const User = require("../models/User");
const Project = require("../models/project");
const Service = require("../models/service");
const Testimonial = require("../models/testimonial");
const Contact = require("../models/contact");

/* =========================
   DASHBOARD STATS
========================= */
const getDashboardStats = async (req, res) => {
    try {

        const users = await User.countDocuments();
        const projects = await Project.countDocuments();
        const services = await Service.countDocuments();
        const testimonials = await Testimonial.countDocuments();

        const contacts = await Contact.countDocuments({
            isDeleted: false
        });

        const unreadContacts = await Contact.countDocuments({
            isRead: false,
            isDeleted: false
        });

        const latestContacts = await Contact.find({
            isDeleted: false
        })
        .sort({ createdAt: -1 })
        .limit(5);

        const latestProjects = await Project.find()
        .sort({ createdAt: -1 })
        .limit(5);

        res.status(200).json({
            success: true,
            data: {
                stats: {
                    users,
                    projects,
                    services,
                    testimonials,
                    contacts,
                    unreadContacts
                },
                latest: {
                    contacts: latestContacts,
                    projects: latestProjects
                }
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

/* =========================
   CONTACT MONTHLY ANALYTICS
========================= */
const getMonthlyContactAnalytics = async (req, res) => {
    try {

        const analytics = await Contact.aggregate([
            {
                $match: { isDeleted: false }
            },
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" }
                    },
                    count: { $sum: 1 }
                }
            },
            {
                $sort: { "_id.year": 1, "_id.month": 1 }
            }
        ]);

        const monthNames = [
            "Jan","Feb","Mar","Apr","May","Jun",
            "Jul","Aug","Sep","Oct","Nov","Dec"
        ];

        const formatted = analytics.map(item => ({
            month: `${monthNames[item._id.month - 1]} ${item._id.year}`,
            count: item.count
        }));

        res.status(200).json({
            success: true,
            data: formatted
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

/* =========================
   PROJECT MONTHLY ANALYTICS
========================= */
const getMonthlyProjectAnalytics = async (req, res) => {
    try {

        const analytics = await Project.aggregate([
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" }
                    },
                    count: { $sum: 1 }
                }
            },
            {
                $sort: { "_id.year": 1, "_id.month": 1 }
            }
        ]);

        const monthNames = [
            "Jan","Feb","Mar","Apr","May","Jun",
            "Jul","Aug","Sep","Oct","Nov","Dec"
        ];

        const formatted = analytics.map(item => ({
            month: `${monthNames[item._id.month - 1]} ${item._id.year}`,
            count: item.count
        }));

        res.status(200).json({
            success: true,
            data: formatted
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

/* =========================
   COMBINED ANALYTICS
========================= */
const getAnalytics = async (req, res) => {
    try {

        const contactAnalytics = await Contact.aggregate([
            {
                $match: { isDeleted: false }
            },
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" }
                    },
                    count: { $sum: 1 }
                }
            }
        ]);

        const projectAnalytics = await Project.aggregate([
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" }
                    },
                    count: { $sum: 1 }
                }
            }
        ]);

        const monthNames = [
            "Jan","Feb","Mar","Apr","May","Jun",
            "Jul","Aug","Sep","Oct","Nov","Dec"
        ];

        const format = (data) =>
            data.map(item => ({
                month: `${monthNames[item._id.month - 1]} ${item._id.year}`,
                count: item.count
            }));

        res.status(200).json({
            success: true,
            data: {
                contacts: format(contactAnalytics),
                projects: format(projectAnalytics)
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    getDashboardStats,
    getMonthlyContactAnalytics,
    getMonthlyProjectAnalytics,
    getAnalytics
};