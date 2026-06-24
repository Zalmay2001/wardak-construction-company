const cron = require('node-cron');
const fs = require('fs');
const path = require('path');

// Import all models
const Project = require('../models/project');
const Service = require('../models/service');
const Testimonial = require('../models/testimonial');
const Contact = require('../models/contact');

// Helper function to delete old soft-deleted items
const deleteOldSoftDeleted = async (model, modelName, uploadFolder) => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const items = await model.find({
        isDeleted: true,
        updatedAt: { $lt: thirtyDaysAgo }
    });

    let count = 0;
    for (const item of items) {
        // Delete associated image if exists
        if (item.image) {
            const imageName = item.image.split('/').pop();
            if (imageName) {
                const imagePath = path.join(__dirname, '..', uploadFolder, imageName);
                if (fs.existsSync(imagePath)) {
                    fs.unlinkSync(imagePath);
                    console.log(`🗑️ Deleted image for ${modelName}: ${imageName}`);
                }
            }
        }
        await item.deleteOne();
        count++;
    }

    if (count > 0) {
        console.log(`🧹 ${modelName}: Permanently deleted ${count} items older than 30 days.`);
    }
    return count;
};

// Main cleanup function
const runCleanup = async () => {
    console.log('🧹 Starting scheduled cleanup for soft-deleted items older than 30 days...');
    const startTime = Date.now();

    try {
        const projectCount = await deleteOldSoftDeleted(Project, 'Project', '../uploads/projects');
        const serviceCount = await deleteOldSoftDeleted(Service, 'Service', '../uploads/services');
        const testimonialCount = await deleteOldSoftDeleted(Testimonial, 'Testimonial', '../uploads/testimonials');
        const contactCount = await deleteOldSoftDeleted(Contact, 'Contact', null); // Contacts don't have images

        const total = projectCount + serviceCount + testimonialCount + contactCount;
        const duration = ((Date.now() - startTime) / 1000).toFixed(2);
        console.log(`✅ Cleanup complete. Removed ${total} items in ${duration}s.`);
    } catch (error) {
        console.error('❌ Cleanup error:', error);
    }
};

// Initialize scheduled cron job
const initScheduledCleanup = () => {
    // Run every day at 2:00 AM (server time)
    cron.schedule('0 2 * * *', runCleanup, {
        timezone: "Asia/Kabul" // Adjust to your timezone
    });
    console.log('⏰ Scheduled cleanup set for 2:00 AM daily.');

    // Optional: Run once on startup (with a 10-second delay)
    setTimeout(runCleanup, 10000);
};

module.exports = { initScheduledCleanup, runCleanup };