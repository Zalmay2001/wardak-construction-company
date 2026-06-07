const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            minlength: 2,
            maxlength: 50
        },

        email: {
            type: String,
            required: true,
            unique: true,
            match: [
                /^\S+@\S+\.\S+$/,
                "Please enter a valid email"
            ]
        },

        password: {
            type: String,
            required: true,
            minlength: 6
        },

        age: {
            type: Number,
            default: 0
        },

        role: {
            type: String,
            enum: ["user", "admin"],
            default: "user"
        },
        refreshToken: {
            type: String,
            default: null
        },
        resetPasswordToken: {
            type: String,
            default: null
        },

        resetPasswordExpires: {
            type: Date,
            default: null
        },
        image: {
            type: String,
            default: null
        }

    },


    {
        timestamps: true
    }
);

// 🔥 HIDE PASSWORD FROM ALL RESPONSES (IMPORTANT FIX)
userSchema.set("toJSON", {
    transform: function (doc, ret) {
        delete ret.password;
        return ret;
    }
});

module.exports = mongoose.model("User", userSchema);