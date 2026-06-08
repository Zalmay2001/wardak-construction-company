const Testimonial = require("../models/testimonial");
const fs = require("fs");
const path = require("path");

// Create Testimonial
const createTestimonial = async (req, res) => {
    try {

        const testimonial = await Testimonial.create({
            name: req.body.name,
            position: req.body.position,
            message: req.body.message,
            image: req.file
                ? `/uploads/testimonials/${req.file.filename}`
                : ""
        });

        res.status(201).json({
            success: true,
            data: testimonial
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get All Testimonials
const getTestimonials = async (req, res) => {
    try {

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const totalTestimonials =
            await Testimonial.countDocuments();

        const testimonials = await Testimonial.find()
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            success: true,
            page,
            limit,
            totalTestimonials,
            totalPages:
                Math.ceil(totalTestimonials / limit),
            data: testimonials
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get Single Testimonial
const getTestimonialById = async (req, res) => {
    try {

        const testimonial =
            await Testimonial.findById(req.params.id);

        if (!testimonial) {
            return res.status(404).json({
                success: false,
                message: "Testimonial not found"
            });
        }

        res.status(200).json({
            success: true,
            data: testimonial
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Update Testimonial
const updateTestimonial = async (req, res) => {
    try {

        const testimonial =
            await Testimonial.findById(req.params.id);

        if (!testimonial) {
            return res.status(404).json({
                success: false,
                message: "Testimonial not found"
            });
        }

        testimonial.name =
            req.body.name || testimonial.name;

        testimonial.position =
            req.body.position || testimonial.position;

        testimonial.message =
            req.body.message || testimonial.message;

        if (req.file) {

            if (testimonial.image) {

                const imageName =
                    testimonial.image.split("/").pop();

                const imagePath = path.join(
                    __dirname,
                    "../uploads/testimonials",
                    imageName
                );

                if (fs.existsSync(imagePath)) {
                    fs.unlinkSync(imagePath);
                }
            }

            testimonial.image =
                `/uploads/testimonials/${req.file.filename}`;
        }

        await testimonial.save();

        res.status(200).json({
            success: true,
            data: testimonial
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Delete Testimonial
const deleteTestimonial = async (req, res) => {
    try {

        const testimonial =
            await Testimonial.findById(req.params.id);

        if (!testimonial) {
            return res.status(404).json({
                success: false,
                message: "Testimonial not found"
            });
        }

        if (testimonial.image) {

            const imageName =
                testimonial.image.split("/").pop();

            const imagePath = path.join(
                __dirname,
                "../uploads/testimonials",
                imageName
            );

            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        await testimonial.deleteOne();

        res.status(200).json({
            success: true,
            message: "Testimonial deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    createTestimonial,
    getTestimonials,
    getTestimonialById,
    updateTestimonial,
    deleteTestimonial
};