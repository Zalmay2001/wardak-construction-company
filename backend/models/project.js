const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true
    },

    location: {
      type: String,
      required: true
    },

    category: {
      type: String,
      default: "Uncategorized"   // ✅ Auto-default when missing
      // NO "required: true" – it's now optional
    },

    image: {
      type: String,
      default: ""
    },

    completed: {
      type: Boolean,
      default: false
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

module.exports = mongoose.model("Project", projectSchema);