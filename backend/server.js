const express = require("express");
const app = express();

const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const mongoose = require("mongoose");
require("dotenv").config();
const path = require("path");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");

const errorHandler = require("./middleware/errorMiddleware");

/**
 * =========================
 * 1. RATE LIMITING
 * =========================
 */
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10000, // limit each IP
    message: "Too many requests from this IP, try again later."
});

/**
 * =========================
 * 2. CORE MIDDLEWARE
 * =========================
 */
app.use(
    helmet({
        crossOriginResourcePolicy: {
            policy: "cross-origin"
        }
    })
);

// ✅ FLEXIBLE CORS - Allows multiple origins
const allowedOrigins = [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5500',
    'http://127.0.0.1:5500',
    'http://localhost:5501',
    'http://127.0.0.1:5501',
    process.env.CLIENT_URL
].filter(Boolean);

app.use(cors({
    origin: function (origin, callback) {
        // Allow requests with no origin (like mobile apps, Postman)
        if (!origin) {
            return callback(null, true);
        }

        // Check if origin is allowed
        if (allowedOrigins.includes(origin) || process.env.NODE_ENV === 'development') {
            callback(null, true);
        } else {
            console.warn('❌ CORS blocked for origin:', origin);
            callback(new Error('CORS not allowed'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

app.use(limiter);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/**
 * =========================
 * 3. STATIC FILES
 * =========================
 */
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

/**
 * =========================
 * 4. SWAGGER DOCS
 * =========================
 */
app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec)
);

/**
 * =========================
 * 5. ROUTES
 * =========================
 */
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const testimonialRoutes = require("./routes/testimonialRoutes");
const projectRoutes = require("./routes/projectRoutes");
const serviceRoutes = require("./routes/serviceRoutes");
const contactRoutes = require("./routes/contactRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const { initScheduledCleanup } = require('./services/cleanupService');


app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/testimonials", testimonialRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/contacts", contactRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/analytics", analyticsRoutes);


// Error handling middleware (should be last)
app.use(errorHandler);

/**
 * =========================
 * 6. HOME ROUTE
 * =========================
 */
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "BuildPro API is running 🚀",
        endpoints: {
            auth: "/api/auth",
            users: "/api/users",
            testimonials: "/api/testimonials",
            projects: "/api/projects",
            services: "/api/services",
            contacts: "/api/contacts",
            dashboard: "/api/dashboard",
            analytics: "/api/analytics",
            docs: "/api-docs"
        }
    });
});

/**
 * =========================
 * 7. 404 HANDLER
 * =========================
 */
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route ${req.originalUrl} not found`
    });
});

/**
 * =========================
 * 8. DATABASE CONNECTION
 * =========================
 */
mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
        console.log("✅ MongoDB Connected Successfully");
    })
    .catch((error) => {
        console.error("❌ MongoDB Connection Error:", error);
        process.exit(1);
    });

mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
        console.log("✅ MongoDB Connected Successfully");

        // ✅ Start the scheduled cleanup
        initScheduledCleanup();
    })
    .catch((error) => {
        console.error("❌ MongoDB Connection Error:", error);
        process.exit(1);
    });

/**
 * =========================
 * 9. START SERVER
 * =========================
 */
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📚 API Docs: http://localhost:${PORT}/api-docs`);
    console.log(`🏠 Home: http://localhost:${PORT}`);
});

