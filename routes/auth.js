
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import authenticate from "../middleware/auth.js";

const router = express.Router();

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cookieOptions() {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/"
    };
}

// Register user
router.post("/register", async (req, res) => {

    const { name, email, password } = req.body || {};

    if (
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof password !== "string"
    ) {
        return res.status(400).json({
            error: "All fields are required."
        });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || cleanName.length > 80) {
        return res.status(400).json({
            error: "Please enter a valid name."
        });
    }

    if (!emailPattern.test(cleanEmail) || cleanEmail.length > 254) {
        return res.status(400).json({
            error: "Please enter a valid email."
        });
    }

    if (
        password.length < 8 ||
        Buffer.byteLength(password, "utf8") > 72
    ) {
        return res.status(400).json({
            error: "Password must contain at least 8 characters and no more than 72 UTF-8 bytes."
        });
    }

    try {

        const existingUser = await User.findOne({
            email: cleanEmail
        });

        if (existingUser) {
            return res.status(409).json({
                error: "Email is already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        await User.create({
            name: cleanName,
            email: cleanEmail,
            password: hashedPassword
        });

        res.status(201).json({
            message: "Registration successful. Please login."
        });

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                error: "Email is already registered."
            });
        }

        console.error("Registration error:", error.name);

        res.status(500).json({
            error: "Registration failed. Please try again."
        });
    }
});

// Login user
router.post("/login", async (req, res) => {

    const { email, password } = req.body || {};

    if (
        typeof email !== "string" ||
        typeof password !== "string" ||
        !email.trim() ||
        email.length > 254 ||
        !password ||
        Buffer.byteLength(password, "utf8") > 72
    ) {
        return res.status(400).json({
            error: "Please enter valid credentials."
        });
    }

    try {

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");

        if (!user || !(await bcrypt.compare(password, user.password))) {

            return res.status(401).json({
                error: "Invalid email or password."
            });

        }

        const token = jwt.sign(
            { id: user._id.toString() },
            process.env.JWT_SECRET,
            {
                algorithm: "HS256",
                expiresIn: "1d"
            }
        );

        res.cookie("codemate_token", token, {
            ...cookieOptions(),
            maxAge: 24 * 60 * 60 * 1000
        });

        res.json({
            message: "Login successful."
        });

    } catch (error) {

        console.error("Login error:", error.name);

        res.status(500).json({
            error: "Login failed. Please try again."
        });
    }
});

// Current user
router.get("/me", authenticate, async (req, res) => {

    res.set("Cache-Control", "no-store");

    try {

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(401).json({
                error: "User not found."
            });
        }

        res.json({
            user: {
                id: user._id.toString(),
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {

        res.status(500).json({
            error: "Unable to retrieve user."
        });
    }
});

// Logout user
router.post("/logout", (req, res) => {

    res.clearCookie("codemate_token", cookieOptions());

    res.json({
        message: "Logged out successfully."
    });
});

export default router;

