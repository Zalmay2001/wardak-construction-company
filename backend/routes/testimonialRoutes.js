const express = require("express");
const router = express.Router();

const {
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
} = require("../controllers/testimonialController");

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");
const upload = require("../middleware/testimonialUpload");

// ================================================================
// TRASH ROUTES (MUST BE BEFORE /:id ROUTES)
// ================================================================

/**
 * GET /api/testimonials/trash
 * Get all soft-deleted testimonials (Admin only)
 */
router.get("/trash", protect, adminOnly, getTrashTestimonials);

/**
 * GET /api/testimonials/trash/count
 * Get count of trashed testimonials for badge (Admin only)
 */
router.get("/trash/count", protect, adminOnly, getTrashCount);

/**
 * PUT /api/testimonials/restore/:id
 * Restore a testimonial from trash (Admin only)
 */
router.put("/restore/:id", protect, adminOnly, restoreTestimonial);

/**
 * DELETE /api/testimonials/purge/:id
 * Permanently delete a specific testimonial from trash (Admin only)
 */
router.delete("/purge/:id", protect, adminOnly, purgeTestimonial);

/**
 * DELETE /api/testimonials/empty-trash
 * Empty entire testimonial trash (Admin only)
 */
router.delete("/empty-trash", protect, adminOnly, emptyTrash);

// ================================================================
// CRUD ROUTES (KEEP AT THE BOTTOM)
// ================================================================

/**
 * @swagger
 * /api/testimonials:
 *   post:
 *     summary: Create a new testimonial
 *     tags: [Testimonials]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - message
 *             properties:
 *               name:
 *                 type: string
 *               position:
 *                 type: string
 *               message:
 *                 type: string
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Testimonial created successfully
 */
router.post(
    "/",
    protect,
    adminOnly,
    upload.single("image"),
    createTestimonial
);

/**
 * @swagger
 * /api/testimonials:
 *   get:
 *     summary: Get all testimonials
 *     tags: [Testimonials]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Number of records per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by name, position, or message
 *     responses:
 *       200:
 *         description: List of testimonials
 */
router.get("/", getTestimonials);

/**
 * @swagger
 * /api/testimonials/{id}:
 *   get:
 *     summary: Get testimonial by ID
 *     tags: [Testimonials]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Testimonial found
 *       404:
 *         description: Testimonial not found
 */
router.get("/:id", getTestimonialById);

/**
 * @swagger
 * /api/testimonials/{id}:
 *   put:
 *     summary: Update testimonial
 *     tags: [Testimonials]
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
 *               name:
 *                 type: string
 *               position:
 *                 type: string
 *               message:
 *                 type: string
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Testimonial updated successfully
 */
router.put(
    "/:id",
    protect,
    adminOnly,
    upload.single("image"),
    updateTestimonial
);

/**
 * @swagger
 * /api/testimonials/{id}:
 *   delete:
 *     summary: Delete testimonial
 *     tags: [Testimonials]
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
 *         description: Testimonial deleted successfully
 */
router.delete(
    "/:id",
    protect,
    adminOnly,
    deleteTestimonial
);

module.exports = router;