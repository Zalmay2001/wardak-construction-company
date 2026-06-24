const express = require("express");
const router = express.Router();

const validate = require("../middleware/validationMiddleware");
const { contactValidation } = require("../validators/contactValidator");

const {
    createContact,
    getContacts,
    getContactById,
    updateContact,
    deleteContact,
    getContactStats,
    getTrashContacts,
    getTrashCount,
    restoreContact,
    purgeContact,
    emptyTrash
} = require("../controllers/contactController");

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");

// ================================================================
// TRASH ROUTES (MUST BE BEFORE /:id ROUTES)
// ================================================================

/**
 * GET /api/contacts/trash
 * Get all soft-deleted contacts (Admin only)
 */
router.get("/trash", protect, adminOnly, getTrashContacts);

/**
 * GET /api/contacts/trash/count
 * Get count of trashed contacts for badge (Admin only)
 */
router.get("/trash/count", protect, adminOnly, getTrashCount);

/**
 * PUT /api/contacts/restore/:id
 * Restore a contact from trash (Admin only)
 */
router.put("/restore/:id", protect, adminOnly, restoreContact);

/**
 * DELETE /api/contacts/purge/:id
 * Permanently delete a specific contact from trash (Admin only)
 */
router.delete("/purge/:id", protect, adminOnly, purgeContact);

/**
 * DELETE /api/contacts/empty-trash
 * Empty entire contact trash (Admin only)
 */
router.delete("/empty-trash", protect, adminOnly, emptyTrash);

// ================================================================
// OTHER ROUTES
// ================================================================

/**
 * GET /api/contacts/stats
 * Get contacts statistics (Admin only)
 */
router.get("/stats", protect, adminOnly, getContactStats);

/**
 * @swagger
 * /api/contacts:
 *   post:
 *     summary: Send contact message
 *     tags:
 *       - Contacts
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - subject
 *               - message
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               subject:
 *                 type: string
 *               message:
 *                 type: string
 *     responses:
 *       201:
 *         description: Message sent successfully
 */
router.post(
    "/",
    contactValidation,
    validate,
    createContact
);

/**
 * @swagger
 * /api/contacts:
 *   get:
 *     summary: Get all contact messages (Admin only)
 *     tags:
 *       - Contacts
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *         name: search
 *         schema:
 *           type: string
 *         description: Search contacts by name, email, or subject
 *       - in: query
 *         name: isRead
 *         schema:
 *           type: boolean
 *         description: Filter messages by read or unread status
 *     responses:
 *       200:
 *         description: List of contact messages
 */
router.get("/", protect, adminOnly, getContacts);

/**
 * @swagger
 * /api/contacts/{id}:
 *   get:
 *     summary: Get contact message by ID (Admin only)
 *     tags:
 *       - Contacts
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
 *         description: Contact message found
 */
router.get("/:id", protect, adminOnly, getContactById);

/**
 * @swagger
 * /api/contacts/{id}:
 *   put:
 *     summary: Mark message as read/unread (Admin only)
 *     tags:
 *       - Contacts
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               isRead:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Message updated successfully
 */
router.put("/:id", protect, adminOnly, updateContact);

/**
 * @swagger
 * /api/contacts/{id}:
 *   delete:
 *     summary: Delete contact message (Admin only)
 *     tags:
 *       - Contacts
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
 *         description: Message deleted successfully
 */
router.delete("/:id", protect, adminOnly, deleteContact);

module.exports = router;