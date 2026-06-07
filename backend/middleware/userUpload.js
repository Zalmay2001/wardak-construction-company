const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, "uploads/users/");
    },
    filename: function (req, file, cb) {
        const uniqueName = Date.now() + "-" + file.originalname;
        cb(null, uniqueName);
    }
});