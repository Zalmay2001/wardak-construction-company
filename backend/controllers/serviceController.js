const Service = require("../models/service");
const getFullImageUrl = require("../utils/getFullImageUrl");
const asyncHandler = require("../middleware/asyncHandler");
const fs = require("fs");
const path = require("path");
const { logActivity } = require("../utils/logService");

// =========================
// CREATE SERVICE
// =========================
const createService = asyncHandler(async (req, res) => {
    const { title, description, active } = req.body;

    if (!title) {
        return res.status(400).json({
            success: false,
            message: "Missing required field: 'title' is required."
        });
    }

    const service = await Service.create({
        title: title.trim(),
        description: description?.trim() || "",
        active: active === "true" || active === true || active === undefined ? true : false,
        image: req.file ? `/uploads/services/${req.file.filename}` : ""
    });

    const response = service.toObject();

    res.status(201).json({
        success: true,
        data: {
            ...response,
            image: getFullImageUrl(req, response.image)
        }
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'SERVICE_CREATED',
            details: {
                serviceId: service._id,
                title: service.title,
                active: service.active
            },
            req
        });
    });
});

// =========================
// GET ALL SERVICES
// =========================
const getServices = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const search = req.query.search || "";

    const filter = { isDeleted: false };

    if (search) {
        filter.$or = [
            { title: { $regex: search, $options: "i" } },
            { description: { $regex: search, $options: "i" } }
        ];
    }

    const totalServices = await Service.countDocuments(filter);
    const sort = req.query.sort || "-createdAt";

    const services = await Service.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean();

    const updatedServices = services.map(service => ({
        ...service,
        image: getFullImageUrl(req, service.image)
    }));

    res.status(200).json({
        success: true,
        data: updatedServices,
        meta: {
            page,
            limit,
            totalServices,
            totalPages: Math.ceil(totalServices / limit)
        }
    });
});

// =========================
// GET SINGLE SERVICE
// =========================
const getServiceById = asyncHandler(async (req, res) => {
    const service = await Service.findOne({
        _id: req.params.id,
        isDeleted: false
    });

    if (!service) {
        return res.status(404).json({
            success: false,
            message: "Service not found"
        });
    }

    const response = service.toObject();

    res.status(200).json({
        success: true,
        data: {
            ...response,
            image: getFullImageUrl(req, response.image)
        }
    });
});

// =========================
// UPDATE SERVICE
// =========================
const updateService = asyncHandler(async (req, res) => {
    const service = await Service.findOne({
        _id: req.params.id,
        isDeleted: false
    });

    if (!service) {
        return res.status(404).json({
            success: false,
            message: "Service not found"
        });
    }

    if (req.body.title !== undefined) service.title = req.body.title.trim();
    if (req.body.description !== undefined) service.description = req.body.description.trim();
    if (req.body.active !== undefined) {
        service.active = req.body.active === "true" || req.body.active === true;
    }

    if (req.file) {
        if (service.image) {
            const imageName = service.image.split("/").pop();
            const oldPath = path.join(__dirname, "../uploads/services", imageName);
            if (fs.existsSync(oldPath)) {
                fs.unlinkSync(oldPath);
            }
        }
        service.image = `/uploads/services/${req.file.filename}`;
    }

    await service.save();

    const response = service.toObject();

    res.status(200).json({
        success: true,
        data: {
            ...response,
            image: getFullImageUrl(req, response.image)
        }
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'SERVICE_UPDATED',
            details: {
                serviceId: service._id,
                title: service.title,
                active: service.active,
                updatedFields: Object.keys(req.body)
            },
            req
        });
    });
});

// =========================
// SOFT DELETE (Move to Trash)
// =========================
const deleteService = asyncHandler(async (req, res) => {
    const service = await Service.findOne({
        _id: req.params.id,
        isDeleted: false
    });

    if (!service) {
        return res.status(404).json({
            success: false,
            message: "Service not found"
        });
    }

    service.isDeleted = true;
    await service.save();

    res.status(200).json({
        success: true,
        message: "Service moved to trash successfully"
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'SERVICE_DELETED',
            details: {
                serviceId: service._id,
                title: service.title
            },
            req
        });
    });
});

// =========================
// GET TRASHED SERVICES
// =========================
const getTrash = asyncHandler(async (req, res) => {
    const trashedServices = await Service.find({ isDeleted: true })
        .sort({ updatedAt: -1 })
        .lean();

    const formattedServices = trashedServices.map(service => ({
        ...service,
        image: getFullImageUrl(req, service.image)
    }));

    res.status(200).json({
        success: true,
        data: formattedServices,
        count: formattedServices.length
    });
});

// =========================
// GET TRASH COUNT (For Badges)
// =========================
const getTrashCount = asyncHandler(async (req, res) => {
    const count = await Service.countDocuments({ isDeleted: true });
    res.status(200).json({
        success: true,
        count: count
    });
});

// =========================
// RESTORE SERVICE
// =========================
const restoreService = asyncHandler(async (req, res) => {
    const service = await Service.findOne({
        _id: req.params.id,
        isDeleted: true
    });

    if (!service) {
        return res.status(404).json({
            success: false,
            message: "Service not found in trash"
        });
    }

    service.isDeleted = false;
    await service.save();

    res.status(200).json({
        success: true,
        message: "Service restored successfully",
        data: {
            ...service.toObject(),
            image: getFullImageUrl(req, service.image)
        }
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'SERVICE_RESTORED',
            details: {
                serviceId: service._id,
                title: service.title
            },
            req
        });
    });
});

// =========================
// PURGE SERVICE (Permanent Delete)
// =========================
const purgeService = asyncHandler(async (req, res) => {
    const service = await Service.findOne({
        _id: req.params.id,
        isDeleted: true
    });

    if (!service) {
        return res.status(404).json({
            success: false,
            message: "Service not found in trash"
        });
    }

    if (service.image) {
        const imageName = service.image.split("/").pop();
        const imagePath = path.join(__dirname, "../uploads/services", imageName);
        if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
        }
    }

    await service.deleteOne();

    res.status(200).json({
        success: true,
        message: "Service permanently deleted"
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'SERVICE_PURGED',
            details: {
                serviceId: service._id,
                title: service.title
            },
            req
        });
    });
});

// =========================
// EMPTY ALL TRASH (Bulk Purge)
// =========================
const emptyTrash = asyncHandler(async (req, res) => {
    const trashedServices = await Service.find({ isDeleted: true });

    if (trashedServices.length === 0) {
        return res.status(200).json({
            success: true,
            message: "Trash is already empty",
            count: 0
        });
    }

    trashedServices.forEach(service => {
        if (service.image) {
            const imageName = service.image.split("/").pop();
            const imagePath = path.join(__dirname, "../uploads/services", imageName);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }
    });

    await Service.deleteMany({ isDeleted: true });

    res.status(200).json({
        success: true,
        message: `${trashedServices.length} services permanently deleted`,
        count: trashedServices.length
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'SERVICES_EMPTY_TRASH',
            details: {
                count: trashedServices.length
            },
            req
        });
    });
});

module.exports = {
    createService,
    getServices,
    getServiceById,
    updateService,
    deleteService,
    getTrash,
    getTrashCount,
    restoreService,
    purgeService,
    emptyTrash
};