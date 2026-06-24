const fs = require("fs");
const path = require("path");

const deleteImage = (imagePath, folder) => {
    if (!imagePath) return;

    const imageName = imagePath.split("/").pop();

    const fullPath = path.join(__dirname, `../uploads/${folder}`, imageName);

    if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
    }
};

module.exports = { deleteImage };