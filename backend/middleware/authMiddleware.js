const jwt = require("jsonwebtoken");

const protect = (req, res, next) => {
    let token;

    // Check header
    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith("Bearer")
    ) {
        token = req.headers.authorization.split(" ")[1];
    }

    // No token
    if (!token) {
        return res.status(401).json({
            success: false,
            message: "No token, access denied"
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        req.user = decoded; // store user info
        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Token is invalid or expired"
        });
    }
};

module.exports = protect;