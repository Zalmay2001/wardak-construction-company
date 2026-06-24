const Testimonial = require("../models/testimonial");
const fs = require("fs");
const path = require("path");
const asyncHandler = require("../middleware/asyncHandler");
const getFullImageUrl = require("../utils/getFullImageUrl");
const { logActivity } = require("../utils/logService");

// =========================
// CREATE TESTIMONIAL
// =========================
const createTestimonial = asyncHandler(async (req, res) => {
    const testimonial = await Testimonial.create({
        name: req.body.name?.trim(),
        position: req.body.position?.trim(),
        message: req.body.message?.trim(),
        image: req.file ? `/uploads/testimonials/${req.file.filename}` : null,
        isDeleted: false
    });

    res.status(201).json({
        success: true,
        data: {
            ...testimonial.toObject(),
            image: getFullImageUrl(req, testimonial.image)
        }
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'TESTIMONIAL_ADDED',
            details: {
                testimonialId: testimonial._id,
                author: testimonial.name
            },
            req
        });
    });
});

// =========================
// GET ALL TESTIMONIALS
// =========================
const getTestimonials = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const search = req.query.search?.trim() || "";

    const filter = { isDeleted: false };
    if (search) {
        filter.$or = [
            { name: { $regex: search, $options: "i" } },
            { position: { $regex: search, $options: "i" } },
            { message: { $regex: search, $options: "i" } }
        ];
    }

    const totalTestimonials = await Testimonial.countDocuments(filter);
    const testimonials = await Testimonial.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

    res.status(200).json({
        success: true,
        page,
        limit,
        totalTestimonials,
        totalPages: Math.ceil(totalTestimonials / limit),
        data: testimonials.map(t => ({
            ...t.toObject(),
            image: getFullImageUrl(req, t.image)
        }))
    });
});

// =========================
// GET SINGLE TESTIMONIAL
// =========================
const getTestimonialById = asyncHandler(async (req, res) => {
    const testimonial = await Testimonial.findOne({
        _id: req.params.id,
        isDeleted: false
    });

    if (!testimonial) {
        return res.status(404).json({
            success: false,
            message: "Testimonial not found"
        });
    }

    res.status(200).json({
        success: true,
        data: {
            ...testimonial.toObject(),
            image: getFullImageUrl(req, testimonial.image)
        }
    });
});

// =========================
// UPDATE TESTIMONIAL
// =========================
const updateTestimonial = asyncHandler(async (req, res) => {
    const testimonial = await Testimonial.findById(req.params.id);

    if (!testimonial) {
        return res.status(404).json({
            success: false,
            message: "Testimonial not found"
        });
    }

    if (req.body.name) testimonial.name = req.body.name.trim();
    if (req.body.position) testimonial.position = req.body.position.trim();
    if (req.body.message) testimonial.message = req.body.message.trim();

    if (req.file) {
        if (testimonial.image) {
            const imageName = testimonial.image.split("/").pop();
            const imagePath = path.join(__dirname, "../uploads/testimonials", imageName);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }
        testimonial.image = `/uploads/testimonials/${req.file.filename}`;
    }

    await testimonial.save();

    res.status(200).json({
        success: true,
        data: {
            ...testimonial.toObject(),
            image: getFullImageUrl(req, testimonial.image)
        }
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'TESTIMONIAL_UPDATED',
            details: {
                testimonialId: testimonial._id,
                author: testimonial.name
            },
            req
        });
    });
});

// =========================
// SOFT DELETE (Move to Trash)
// =========================
const deleteTestimonial = asyncHandler(async (req, res) => {
    const testimonial = await Testimonial.findOne({
        _id: req.params.id,
        isDeleted: false
    });

    if (!testimonial) {
        return res.status(404).json({
            success: false,
            message: "Testimonial not found"
        });
    }

    testimonial.isDeleted = true;
    await testimonial.save();

    res.status(200).json({
        success: true,
        message: "Testimonial moved to trash"
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'TESTIMONIAL_DELETED',
            details: {
                testimonialId: testimonial._id,
                author: testimonial.name
            },
            req
        });
    });
});

// =========================
// GET TRASHED TESTIMONIALS
// =========================
const getTrashTestimonials = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = { isDeleted: true };
    const total = await Testimonial.countDocuments(filter);

    const testimonials = await Testimonial.find(filter)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

    const updatedTestimonials = testimonials.map(t => ({
        ...t,
        image: getFullImageUrl(req, t.image)
    }));

    res.status(200).json({
        success: true,
        data: updatedTestimonials,
        meta: { page, limit, total, totalPages: Math.ceil(total / limit) }
    });
});

// =========================
// GET TRASH COUNT (For Badges)
// =========================
const getTrashCount = asyncHandler(async (req, res) => {
    const count = await Testimonial.countDocuments({ isDeleted: true });
    res.status(200).json({
        success: true,
        count: count
    });
});

// =========================
// RESTORE TESTIMONIAL
// =========================
const restoreTestimonial = asyncHandler(async (req, res) => {
    const testimonial = await Testimonial.findOne({
        _id: req.params.id,
        isDeleted: true
    });

    if (!testimonial) {
        return res.status(404).json({
            success: false,
            message: "Testimonial not found in trash"
        });
    }

    testimonial.isDeleted = false;
    await testimonial.save();

    res.status(200).json({
        success: true,
        message: "Testimonial restored successfully",
        data: {
            ...testimonial.toObject(),
            image: getFullImageUrl(req, testimonial.image)
        }
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'TESTIMONIAL_RESTORED',
            details: {
                testimonialId: testimonial._id,
                author: testimonial.name
            },
            req
        });
    });
});

// =========================
// PURGE TESTIMONIAL (Permanent Delete)
// =========================
const purgeTestimonial = asyncHandler(async (req, res) => {
    const testimonial = await Testimonial.findOne({
        _id: req.params.id,
        isDeleted: true
    });

    if (!testimonial) {
        return res.status(404).json({
            success: false,
            message: "Testimonial not found in trash"
        });
    }

    if (testimonial.image) {
        const imageName = testimonial.image.split("/").pop();
        const imagePath = path.join(__dirname, "../uploads/testimonials", imageName);
        if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
        }
    }

    await testimonial.deleteOne();

    res.status(200).json({
        success: true,
        message: "Testimonial permanently deleted"
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'TESTIMONIAL_PURGED',
            details: {
                testimonialId: testimonial._id,
                author: testimonial.name
            },
            req
        });
    });
});

// =========================
// EMPTY ALL TRASH (Bulk Purge)
// =========================
const emptyTrash = asyncHandler(async (req, res) => {
    const testimonials = await Testimonial.find({ isDeleted: true });

    if (testimonials.length === 0) {
        return res.status(200).json({
            success: true,
            message: "Trash is already empty",
            count: 0
        });
    }

    testimonials.forEach(t => {
        if (t.image) {
            const imageName = t.image.split("/").pop();
            const imagePath = path.join(__dirname, "../uploads/testimonials", imageName);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }
    });

    await Testimonial.deleteMany({ isDeleted: true });

    res.status(200).json({
        success: true,
        message: `${testimonials.length} testimonials permanently deleted`,
        count: testimonials.length
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'TESTIMONIALS_EMPTY_TRASH',
            details: {
                count: testimonials.length
            },
            req
        });
    });
});

module.exports = {
    createTestimonial,
    getTestimonials,
    getTestimonialById,
    updateTestimonial,
    deleteTestimonial,
    getTrashTestimonials,
    getTrashCount,
    restoreTestimonial,
    purgeTestimonial,
    emptyTrash
};