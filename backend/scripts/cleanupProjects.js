const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const Project = require('../models/project');

async function cleanupOrphanedImages() {
    await mongoose.connect(process.env.MONGO_URI);

    // Get all project image paths from database (including soft-deleted)
    const projects = await Project.find({}, 'image');
    const dbImages = projects
        .map(p => p.image)
        .filter(img => img && img.startsWith('/uploads/projects/'))
        .map(img => path.basename(img));

    console.log(`📁 Found ${dbImages.length} images referenced in database.`);

    const uploadDir = path.join(__dirname, '../uploads/projects');
    const files = fs.readdirSync(uploadDir);

    let deletedCount = 0;
    for (const file of files) {
        if (!dbImages.includes(file)) {
            const filePath = path.join(uploadDir, file);
            fs.unlinkSync(filePath);
            console.log(`🗑️ Deleted orphaned image: ${file}`);
            deletedCount++;
        }
    }

    console.log(`✅ Cleanup complete. Deleted ${deletedCount} orphaned images.`);
    process.exit(0);
}

cleanupOrphanedImages().catch(err => {
    console.error('❌ Error:', err);
    process.exit(1);
});