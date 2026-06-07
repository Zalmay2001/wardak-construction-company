const express = require("express");
const router = express.Router();

const {
    createService,
    getServices,
    getServiceById,
    updateService,
    deleteService
} = require("../controllers/serviceController");

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");
const upload = require("../middleware/serviceUpload");

router.post(
    "/",
    protect,
    adminOnly,
    upload.single("image"),
    createService
);
router.get("/", getServices);
router.get("/:id", getServiceById);
router.put(
    "/:id",
    protect,
    adminOnly,
    upload.single("image"),
    updateService
);
router.delete(
    "/:id",
    protect,
    adminOnly,
    deleteService
);

module.exports = router;