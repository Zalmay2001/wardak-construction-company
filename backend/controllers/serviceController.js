const Service = require("../models/service");
const fs = require("fs");
const path = require("path");

// Create Service
const createService = async (req, res) => {
    try {

        const service = await Service.create({
            title: req.body.title,
            description: req.body.description,
            active: req.body.active,
            image: req.file
                ? `/uploads/services/${req.file.filename}`
                : ""
        });

        res.status(201).json({
            success: true,
            data: service
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get All Services
const getServices = async (req, res) => {
    try {

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const totalServices =
            await Service.countDocuments();

        const services = await Service.find()
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            success: true,
            page,
            limit,
            totalServices,
            totalPages:
                Math.ceil(totalServices / limit),
            data: services
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get Single Service
const getServiceById = async (req, res) => {
    try {

        const service = await Service.findById(req.params.id);

        if (!service) {
            return res.status(404).json({
                success: false,
                message: "Service not found"
            });
        }

        res.status(200).json({
            success: true,
            data: service
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Update Service
const updateService = async (req, res) => {
    try {

        const service = await Service.findById(req.params.id);

        if (!service) {
            return res.status(404).json({
                success: false,
                message: "Service not found"
            });
        }

        service.title =
            req.body.title || service.title;

        service.description =
            req.body.description || service.description;

        if (req.body.active !== undefined) {
            service.active = req.body.active;
        }

        // Update image only if new image uploaded
        if (req.file) {

            // Delete old image
            if (service.image) {

                const imageName =
                    service.image.split("/").pop();

                const imagePath = path.join(
                    __dirname,
                    "../uploads/services",
                    imageName
                );

                if (fs.existsSync(imagePath)) {
                    fs.unlinkSync(imagePath);
                }
            }

            service.image =
                `/uploads/services/${req.file.filename}`;
        }

        await service.save();

        res.status(200).json({
            success: true,
            data: service
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Delete Service
const deleteService = async (req, res) => {
    try {

        const service = await Service.findById(req.params.id);

        if (!service) {
            return res.status(404).json({
                success: false,
                message: "Service not found"
            });
        }

        // Delete image file
        if (service.image) {

            const imageName =
                service.image.split("/").pop();

            const imagePath = path.join(
                __dirname,
                "../uploads/services",
                imageName
            );

            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        await service.deleteOne();

        res.status(200).json({
            success: true,
            message: "Service deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    createService,
    getServices,
    getServiceById,
    updateService,
    deleteService
};