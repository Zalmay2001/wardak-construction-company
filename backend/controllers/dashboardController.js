const User = require("../models/user");
const Project = require("../models/project");
const Service = require("../models/service");
const Testimonial = require("../models/testimonial");
const Contact = require("../models/contact");

const getDashboardStats = async (req, res) => {
    try {

        const users = await User.countDocuments();

        const projects = await Project.countDocuments();

        const services = await Service.countDocuments();

        const testimonials =
            await Testimonial.countDocuments();

        const contacts =
            await Contact.countDocuments();

        const unreadContacts =
            await Contact.countDocuments({
                isRead: false
            });

        res.status(200).json({
            success: true,
            data: {
                users,
                projects,
                services,
                testimonials,
                contacts,
                unreadContacts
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
    getDashboardStats
};