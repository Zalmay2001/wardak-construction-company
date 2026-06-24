const Project = require("../models/project");
const getFullImageUrl = require("../utils/getFullImageUrl");
const asyncHandler = require("../middleware/asyncHandler");
const fs = require("fs");
const path = require("path");
const { logActivity } = require("../utils/logService");

// =========================
// CREATE PROJECT
// =========================
const createProject = asyncHandler(async (req, res) => {
    const { title, description, location, category, completed } = req.body;

    if (!title) {
        return res.status(400).json({
            success: false,
            message: "Missing required field: 'title' is required."
        });
    }

    const project = await Project.create({
        title: title.trim(),
        description: description?.trim() || "",
        location: location?.trim() || "",
        category: category?.trim() || "Uncategorized",
        completed: completed === "true" || completed === true,
        image: req.file ? `/uploads/projects/${req.file.filename}` : ""
    });

    const response = project.toObject();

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
            action: 'PROJECT_CREATED',
            details: {
                projectId: project._id,
                title: project.title,
                category: project.category
            },
            req
        });
    });
});

// =========================
// GET ALL PROJECTS
// =========================
const getProjects = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const search = req.query.search || "";
    const category = req.query.category;
    const completed = req.query.completed;

    const filter = { isDeleted: false };

    if (search) {
        filter.$or = [
            { title: { $regex: search, $options: "i" } },
            { description: { $regex: search, $options: "i" } },
            { location: { $regex: search, $options: "i" } },
            { category: { $regex: search, $options: "i" } }
        ];
    }

    if (category) filter.category = category;
    if (completed !== undefined && completed !== "") {
        filter.completed = completed === "true";
    }

    const totalProjects = await Project.countDocuments(filter);
    const sort = req.query.sort || "-createdAt";

    const projects = await Project.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean();

    const updatedProjects = projects.map(project => ({
        ...project,
        image: getFullImageUrl(req, project.image)
    }));

    res.status(200).json({
        success: true,
        data: updatedProjects,
        meta: {
            page,
            limit,
            totalProjects,
            totalPages: Math.ceil(totalProjects / limit)
        }
    });
});

// =========================
// GET SINGLE PROJECT
// =========================
const getProjectById = asyncHandler(async (req, res) => {
    const project = await Project.findOne({
        _id: req.params.id,
        isDeleted: false
    });

    if (!project) {
        return res.status(404).json({
            success: false,
            message: "Project not found"
        });
    }

    const response = project.toObject();

    res.status(200).json({
        success: true,
        data: {
            ...response,
            image: getFullImageUrl(req, response.image)
        }
    });
});

// =========================
// UPDATE PROJECT
// =========================
const updateProject = asyncHandler(async (req, res) => {
    const project = await Project.findById(req.params.id);

    if (!project) {
        return res.status(404).json({
            success: false,
            message: "Project not found"
        });
    }

    project.title = req.body.title ?? project.title;
    project.description = req.body.description ?? project.description;
    project.location = req.body.location ?? project.location;
    project.category = req.body.category ?? project.category;

    if (req.body.completed !== undefined) {
        project.completed = req.body.completed === "true" || req.body.completed === true;
    }

    if (req.file) {
        if (project.image) {
            const imageName = project.image.split("/").pop();
            const oldPath = path.join(__dirname, "../uploads/projects", imageName);
            if (fs.existsSync(oldPath)) {
                fs.unlinkSync(oldPath);
            }
        }
        project.image = `/uploads/projects/${req.file.filename}`;
    }

    await project.save();

    const response = project.toObject();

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
            action: 'PROJECT_UPDATED',
            details: {
                projectId: project._id,
                title: project.title,
                updatedFields: Object.keys(req.body)
            },
            req
        });
    });
});

// =========================
// SOFT DELETE (Move to Trash)
// =========================
const deleteProject = asyncHandler(async (req, res) => {
    const project = await Project.findOne({
        _id: req.params.id,
        isDeleted: false
    });

    if (!project) {
        return res.status(404).json({
            success: false,
            message: "Project not found"
        });
    }

    project.isDeleted = true;
    await project.save();

    res.status(200).json({
        success: true,
        message: "Project moved to trash successfully"
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'PROJECT_DELETED',
            details: {
                projectId: project._id,
                title: project.title
            },
            req
        });
    });
});

// =========================
// GET TRASHED PROJECTS
// =========================
const getTrashProjects = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = { isDeleted: true };
    const total = await Project.countDocuments(filter);

    const projects = await Project.find(filter)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

    const updatedProjects = projects.map(project => ({
        ...project,
        image: getFullImageUrl(req, project.image)
    }));

    res.status(200).json({
        success: true,
        data: updatedProjects,
        meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    });
});

// =========================
// GET TRASH COUNT (For Badges)
// =========================
const getTrashCount = asyncHandler(async (req, res) => {
    const count = await Project.countDocuments({ isDeleted: true });
    res.status(200).json({
        success: true,
        count: count
    });
});

// =========================
// RESTORE PROJECT
// =========================
const restoreProject = asyncHandler(async (req, res) => {
    const project = await Project.findOne({
        _id: req.params.id,
        isDeleted: true
    });

    if (!project) {
        return res.status(404).json({
            success: false,
            message: "Project not found in trash"
        });
    }

    project.isDeleted = false;
    await project.save();

    res.status(200).json({
        success: true,
        message: "Project restored successfully",
        data: {
            ...project.toObject(),
            image: getFullImageUrl(req, project.image)
        }
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'PROJECT_RESTORED',
            details: {
                projectId: project._id,
                title: project.title
            },
            req
        });
    });
});

// =========================
// PURGE PROJECT (Permanent Delete)
// =========================
const purgeProject = asyncHandler(async (req, res) => {
    const project = await Project.findOne({
        _id: req.params.id,
        isDeleted: true
    });

    if (!project) {
        return res.status(404).json({
            success: false,
            message: "Project not found in trash"
        });
    }

    if (project.image) {
        const imageName = project.image.split("/").pop();
        const imagePath = path.join(__dirname, "../uploads/projects", imageName);
        if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
        }
    }

    await project.deleteOne();

    res.status(200).json({
        success: true,
        message: "Project permanently deleted"
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'PROJECT_PURGED',
            details: {
                projectId: project._id,
                title: project.title
            },
            req
        });
    });
});

// =========================
// EMPTY ALL TRASH (Bulk Purge)
// =========================
const emptyTrash = asyncHandler(async (req, res) => {
    const projects = await Project.find({ isDeleted: true });

    if (projects.length === 0) {
        return res.status(200).json({
            success: true,
            message: "Trash is already empty",
            count: 0
        });
    }

    projects.forEach(project => {
        if (project.image) {
            const imageName = project.image.split("/").pop();
            const imagePath = path.join(__dirname, "../uploads/projects", imageName);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }
    });

    await Project.deleteMany({ isDeleted: true });

    res.status(200).json({
        success: true,
        message: `${projects.length} projects permanently deleted`,
        count: projects.length
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'PROJECTS_EMPTY_TRASH',
            details: {
                count: projects.length
            },
            req
        });
    });
});

module.exports = {
    createProject,
    getProjects,
    getProjectById,
    updateProject,
    deleteProject,
    getTrashProjects,
    getTrashCount,
    restoreProject,
    purgeProject,
    emptyTrash
};