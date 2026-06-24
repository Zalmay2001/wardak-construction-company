const mongoose = require("mongoose");

const serviceSchema = new mongoose.Schema(
    {
        title: { type: String, required: true },
        description: { type: String, required: true },
        image: { type: String, default: "" },
        active: { type: Boolean, default: true },
        isDeleted: { type: Boolean, default: false }
    },
    { timestamps: true }
);

// IMPORTANT: prevent model overwrite in dev (VERY IMPORTANT FIX)
module.exports =
    mongoose.models.Service || mongoose.model("Service", serviceSchema);