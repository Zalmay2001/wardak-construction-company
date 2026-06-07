const Project = require("../models/project");
const fs = require("fs");
const path = require("path");

// Create Project
const createProject = async (req, res) => {
    try {
        const project = await Project.create({
            title: req.body.title,
            description: req.body.description,
            location: req.body.location,
            category: req.body.category,
            completed: req.body.completed,
            image: req.file
                ? `/uploads/projects/${req.file.filename}`
                : ""
        });

        res.status(201).json({
            success: true,
            data: project
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get All Projects
const getProjects = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const totalProjects = await Project.countDocuments();

        const projects = await Project.find()
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            success: true,
            page,
            limit,
            totalProjects,
            totalPages: Math.ceil(totalProjects / limit),
            data: projects
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get Single Project
const getProjectById = async (req, res) => {
    try {
        const project = await Project.findById(req.params.id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found"
            });
        }

        res.status(200).json({
            success: true,
            data: project
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Update Project
const updateProject = async (req, res) => {
    try {
        const project = await Project.findById(req.params.id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found"
            });
        }

        // Delete old image if new image uploaded
        if (req.file) {

            // Delete old image if it exists
            if (project.image) {

                const imageName = project.image.split("/").pop();

                const imagePath = path.join(
                    __dirname,
                    "../uploads/projects",
                    imageName
                );

                if (fs.existsSync(imagePath)) {
                    fs.unlinkSync(imagePath);
                }
            }

            // Save new image path
            project.image = `/uploads/projects/${req.file.filename}`;
        }
        project.title = req.body.title || project.title;
        project.description =
            req.body.description || project.description;
        project.location =
            req.body.location || project.location;
        project.category =
            req.body.category || project.category;

        if (req.body.completed !== undefined) {
            project.completed = req.body.completed;
        }


        await project.save();

        res.status(200).json({
            success: true,
            data: project
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Delete Project
const deleteProject = async (req, res) => {
    try {
        const project = await Project.findById(req.params.id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found"
            });
        }

        // Delete image file
        if (project.image) {
            const imagePath = path.join(
                __dirname,
                "..",
                project.image
            );

            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        await project.deleteOne();

        res.status(200).json({
            success: true,
            message: "Project deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
module.exports = {
    createProject,
    getProjects,
    getProjectById,
    updateProject,
    deleteProject
};