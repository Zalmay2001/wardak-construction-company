const mongoose = require("mongoose");

const testimonialSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        position: {
            type: String,
            required: true,
            trim: true
        },

        message: {
            type: String,
            required: true
        },

        image: {
            type: String,
            default: ""
        },
        isDeleted: {
    type: Boolean,
    default: false
}
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Testimonial", testimonialSchema);