const Contact = require("../models/contact");
const asyncHandler = require("../middleware/asyncHandler");
const { logActivity } = require("../utils/logService");
const transporter = require("../utils/emailService");

// =========================
// CREATE CONTACT (PUBLIC)
// =========================
const createContact = asyncHandler(async (req, res) => {
    const contact = await Contact.create({
        name: req.body.name,
        email: req.body.email,
        phone: req.body.phone,
        subject: req.body.subject,
        message: req.body.message
    });

    res.status(201).json({
        success: true,
        data: contact
    });

    setImmediate(() => {
        logActivity({
            userId: null,
            action: 'CONTACT_FORM_SUBMITTED',
            details: {
                contactId: contact._id,
                name: contact.name,
                email: contact.email,
                subject: contact.subject
            },
            req
        });
    });

    if (process.env.EMAIL_USER) {
        setImmediate(() => {
            const adminEmail = process.env.ADMIN_EMAIL || process.env.EMAIL_USER;
            transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: adminEmail,
                subject: `📩 New Contact Message: ${contact.subject || 'No Subject'}`,
                html: `
                    <h2>New Contact Form Submission - Wardak Construction</h2>
                    <p><strong>Name:</strong> ${contact.name}</p>
                    <p><strong>Email:</strong> ${contact.email}</p>
                    <p><strong>Phone:</strong> ${contact.phone || 'N/A'}</p>
                    <p><strong>Subject:</strong> ${contact.subject || 'N/A'}</p>
                    <p><strong>Message:</strong></p>
                    <p style="white-space: pre-wrap;">${contact.message}</p>
                    <hr>
                    <p><strong>Submitted:</strong> ${new Date().toLocaleString()}</p>
                    <p><strong>IP:</strong> ${req.ip || req.connection?.remoteAddress || 'unknown'}</p>
                `
            }).catch(err => console.error('[CONTACT EMAIL ERROR]', err.message));
        });
    }
});

// =========================
// GET ALL CONTACTS (ADMIN)
// =========================
const getContacts = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const search = req.query.search || "";
    const isRead = req.query.isRead;

    const query = {
        isDeleted: false,
        $or: [
            { name: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
            { subject: { $regex: search, $options: "i" } }
        ]
    };

    if (isRead !== undefined) {
        query.isRead = isRead === "true";
    }

    const totalContacts = await Contact.countDocuments(query);
    const contacts = await Contact.find(query)
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        page,
        limit,
        totalContacts,
        totalPages: Math.ceil(totalContacts / limit),
        data: contacts
    });
});

// =========================
// GET SINGLE CONTACT
// =========================
const getContactById = asyncHandler(async (req, res) => {
    const contact = await Contact.findOne({
        _id: req.params.id,
        isDeleted: false
    });

    if (!contact) {
        return res.status(404).json({
            success: false,
            message: "Message not found"
        });
    }

    res.status(200).json({
        success: true,
        data: contact
    });
});

// =========================
// UPDATE READ STATUS
// =========================
const updateContact = asyncHandler(async (req, res) => {
    const contact = await Contact.findOneAndUpdate(
        {
            _id: req.params.id,
            isDeleted: false
        },
        { isRead: req.body.isRead },
        { returnDocument: 'after', runValidators: true }
    );

    if (!contact) {
        return res.status(404).json({
            success: false,
            message: "Message not found"
        });
    }

    res.status(200).json({
        success: true,
        data: contact
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'CONTACT_READ_STATUS_CHANGED',
            details: {
                contactId: contact._id,
                isRead: contact.isRead,
                email: contact.email
            },
            req
        });
    });
});

// =========================
// CONTACT STATS
// =========================
const getContactStats = asyncHandler(async (req, res) => {
    const totalContacts = await Contact.countDocuments({ isDeleted: false });
    const readContacts = await Contact.countDocuments({ isRead: true, isDeleted: false });
    const unreadContacts = await Contact.countDocuments({ isRead: false, isDeleted: false });

    res.status(200).json({
        success: true,
        data: {
            totalContacts,
            readContacts,
            unreadContacts
        }
    });
});

// =========================
// MARK ALL AS READ
// =========================
const markAllAsRead = asyncHandler(async (req, res) => {
    const result = await Contact.updateMany(
        { isRead: false, isDeleted: false },
        { $set: { isRead: true } }
    );

    res.status(200).json({
        success: true,
        message: "All contacts marked as read",
        modifiedCount: result.modifiedCount
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'CONTACTS_MARKED_ALL_READ',
            details: { modifiedCount: result.modifiedCount },
            req
        });
    });
});

// =========================
// SOFT DELETE (Move to Trash)
// =========================
const deleteContact = asyncHandler(async (req, res) => {
    const contact = await Contact.findOne({
        _id: req.params.id,
        isDeleted: false
    });

    if (!contact) {
        return res.status(404).json({
            success: false,
            message: "Message not found"
        });
    }

    contact.isDeleted = true;
    await contact.save();

    res.status(200).json({
        success: true,
        message: "Message moved to trash"
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'CONTACT_DELETED',
            details: {
                contactId: contact._id,
                email: contact.email,
                name: contact.name
            },
            req
        });
    });
});

// =========================
// GET TRASHED CONTACTS
// =========================
const getTrashContacts = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = { isDeleted: true };
    const total = await Contact.countDocuments(filter);

    const contacts = await Contact.find(filter)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

    res.status(200).json({
        success: true,
        data: contacts,
        meta: { page, limit, total, totalPages: Math.ceil(total / limit) }
    });
});

// =========================
// GET TRASH COUNT (For Badges)
// =========================
const getTrashCount = asyncHandler(async (req, res) => {
    const count = await Contact.countDocuments({ isDeleted: true });
    res.status(200).json({
        success: true,
        count: count
    });
});

// =========================
// RESTORE CONTACT
// =========================
const restoreContact = asyncHandler(async (req, res) => {
    const contact = await Contact.findOne({
        _id: req.params.id,
        isDeleted: true
    });

    if (!contact) {
        return res.status(404).json({
            success: false,
            message: "Contact not found in trash"
        });
    }

    contact.isDeleted = false;
    await contact.save();

    res.status(200).json({
        success: true,
        message: "Contact restored successfully",
        data: contact
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'CONTACT_RESTORED',
            details: {
                contactId: contact._id,
                email: contact.email,
                name: contact.name
            },
            req
        });
    });
});

// =========================
// PURGE CONTACT (Permanent Delete)
// =========================
const purgeContact = asyncHandler(async (req, res) => {
    const contact = await Contact.findOne({
        _id: req.params.id,
        isDeleted: true
    });

    if (!contact) {
        return res.status(404).json({
            success: false,
            message: "Contact not found in trash"
        });
    }

    await contact.deleteOne();

    res.status(200).json({
        success: true,
        message: "Contact permanently deleted"
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'CONTACT_PURGED',
            details: {
                contactId: contact._id,
                email: contact.email,
                name: contact.name
            },
            req
        });
    });
});

// =========================
// EMPTY ALL TRASH (Bulk Purge)
// =========================
const emptyTrash = asyncHandler(async (req, res) => {
    const contacts = await Contact.find({ isDeleted: true });

    if (contacts.length === 0) {
        return res.status(200).json({
            success: true,
            message: "Trash is already empty",
            count: 0
        });
    }

    await Contact.deleteMany({ isDeleted: true });

    res.status(200).json({
        success: true,
        message: `${contacts.length} contacts permanently deleted`,
        count: contacts.length
    });

    setImmediate(() => {
        logActivity({
            userId: req.user?.id || null,
            action: 'CONTACTS_EMPTY_TRASH',
            details: {
                count: contacts.length
            },
            req
        });
    });
});

module.exports = {
    createContact,
    getContacts,
    getContactById,
    updateContact,
    deleteContact,
    getContactStats,
    markAllAsRead,
    getTrashContacts,
    getTrashCount,
    restoreContact,
    purgeContact,
    emptyTrash
};