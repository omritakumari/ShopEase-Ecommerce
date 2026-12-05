

const express = require("express");
const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");
const Order = require("../models/Order");

const router = express.Router();

// Admin Dashboard API
router.get("/dashboard", protect, adminOnly, (req, res) => {
    res.json({
        success: true,
        message: "Welcome to ShopEase Admin Dashboard!"
    });
});

// Get All Orders API
router.get("/orders", protect, adminOnly, async (req, res) => {
    try {
        const orders = await Order.find()
            .populate("user", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: orders.length,
            orders
        });

    } catch (error) {
        console.error("Get All Orders Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch orders"
        });
    }
});

module.exports = router;
