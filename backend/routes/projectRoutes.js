const express = require("express");
const router = express.Router();

const {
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
} = require("../controllers/projectController");

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");
const upload = require("../middleware/projectUpload");

// ================================================================
// TRASH ROUTES (MUST BE BEFORE /:id ROUTES)
// ================================================================

/**
 * GET /api/projects/trash
 * Get all soft-deleted projects (Admin only)
 */
router.get("/trash", protect, adminOnly, getTrashProjects);

/**
 * GET /api/projects/trash/count
 * Get count of trashed projects for badge (Admin only)
 */
router.get("/trash/count", protect, adminOnly, getTrashCount);

/**
 * PUT /api/projects/restore/:id
 * Restore a project from trash (Admin only)
 */
router.put("/restore/:id", protect, adminOnly, restoreProject);

/**
 * DELETE /api/projects/purge/:id
 * Permanently delete a specific project from trash (Admin only)
 */
router.delete("/purge/:id", protect, adminOnly, purgeProject);

/**
 * DELETE /api/projects/empty-trash
 * Empty entire project trash (Admin only)
 */
router.delete("/empty-trash", protect, adminOnly, emptyTrash);

// ================================================================
// CRUD ROUTES (KEEP AT THE BOTTOM)
// ================================================================

/**
 * @swagger
 * /api/projects:
 *   post:
 *     summary: Create a new project (Admin only)
 *     tags:
 *       - Projects
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               location:
 *                 type: string
 *               category:
 *                 type: string
 *               completed:
 *                 type: boolean
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Project created successfully
 */
router.post(
    "/",
    protect,
    adminOnly,
    upload.single("image"),
    createProject
);

/**
 * @swagger
 * /api/projects:
 *   get:
 *     summary: Get all projects
 *     tags:
 *       - Projects
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by title, description, location or category
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category
 *       - in: query
 *         name: completed
 *         schema:
 *           type: boolean
 *         description: Filter by completed status
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of records per page
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           default: -createdAt
 *         description: Sort order (-createdAt or createdAt)
 *     responses:
 *       200:
 *         description: List of projects
 */
router.get("/", protect, getProjects);

/**
 * @swagger
 * /api/projects/{id}:
 *   get:
 *     summary: Get project by ID
 *     tags:
 *       - Projects
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Project found
 *       404:
 *         description: Project not found
 */
router.get("/:id", getProjectById);

/**
 * @swagger
 * /api/projects/{id}:
 *   put:
 *     summary: Update project (Admin only)
 *     tags:
 *       - Projects
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               location:
 *                 type: string
 *               category:
 *                 type: string
 *               completed:
 *                 type: boolean
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Project updated successfully
 */
router.put(
    "/:id",
    protect,
    adminOnly,
    upload.single("image"),
    updateProject
);

/**
 * @swagger
 * /api/projects/{id}:
 *   delete:
 *     summary: Delete project (Admin only)
 *     tags:
 *       - Projects
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Project deleted successfully
 */
router.delete(
    "/:id",
    protect,
    adminOnly,
    deleteProject
);

module.exports = router;