const { body } = require("express-validator");

const contactValidation = [
    body("name")
        .trim()
        .notEmpty()
        .withMessage("Name is required")
        .isLength({ min: 2 })
        .withMessage("Name must be at least 2 characters"),

    body("email")
        .isEmail()
        .withMessage("Valid email is required"),
    body("phone")
        .trim()
        .notEmpty()
        .withMessage("Phone number is required")
        .matches(/^\+?[0-9]{10,15}$/)
        .withMessage(
            "Please enter a valid phone number"
        ),

    body("subject")
        .trim()
        .notEmpty()
        .withMessage("Subject is required"),

    body("message")
        .trim()
        .notEmpty()
        .withMessage("Message is required")
];

module.exports = {
    contactValidation
};