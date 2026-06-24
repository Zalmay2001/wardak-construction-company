const express = require("express");
const router = express.Router();

const {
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
} = require("../controllers/serviceController");

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");
const upload = require("../middleware/serviceUpload");

// ================================================================
// TRASH ROUTES (MUST BE BEFORE /:id ROUTES)
// ================================================================

/**
 * GET /api/services/trash
 * Get all soft-deleted services (Admin only)
 */
router.get("/trash", protect, adminOnly, getTrash);

/**
 * GET /api/services/trash/count
 * Get count of trashed services for badge (Admin only)
 */
router.get("/trash/count", protect, adminOnly, getTrashCount);

/**
 * PUT /api/services/restore/:id
 * Restore a service from trash (Admin only)
 */
router.put("/restore/:id", protect, adminOnly, restoreService);

/**
 * DELETE /api/services/purge/:id
 * Permanently delete a specific service from trash (Admin only)
 */
router.delete("/purge/:id", protect, adminOnly, purgeService);

/**
 * DELETE /api/services/empty-trash
 * Empty entire service trash (Admin only)
 */
router.delete("/empty-trash", protect, adminOnly, emptyTrash);

// ================================================================
// CRUD ROUTES (KEEP AT THE BOTTOM)
// ================================================================

/**
 * @swagger
 * /api/services:
 *   get:
 *     summary: Get all services
 *     tags: [Services]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by title or description
 *     responses:
 *       200:
 *         description: List of services
 *       500:
 *         description: Server error
 */
router.get("/", getServices);

/**
 * @swagger
 * /api/services:
 *   post:
 *     summary: Create a new service
 *     tags: [Services]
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
 *               active:
 *                 type: boolean
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Service created successfully
 *       500:
 *         description: Server error
 */
router.post(
    "/",
    protect,
    adminOnly,
    upload.single("image"),
    createService
);

/**
 * @swagger
 * /api/services/{id}:
 *   get:
 *     summary: Get single service by ID
 *     tags: [Services]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Service found
 *       404:
 *         description: Service not found
 *       500:
 *         description: Server error
 */
router.get("/:id", getServiceById);

/**
 * @swagger
 * /api/services/{id}:
 *   put:
 *     summary: Update a service
 *     tags: [Services]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: false
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               active:
 *                 type: boolean
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Service updated successfully
 *       404:
 *         description: Service not found
 *       500:
 *         description: Server error
 */
router.put(
    "/:id",
    protect,
    adminOnly,
    upload.single("image"),
    updateService
);

/**
 * @swagger
 * /api/services/{id}:
 *   delete:
 *     summary: Delete a service
 *     tags: [Services]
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
 *         description: Service deleted successfully
 *       404:
 *         description: Service not found
 *       500:
 *         description: Server error
 */
router.delete(
    "/:id",
    protect,
    adminOnly,
    deleteService
);

module.exports = router;