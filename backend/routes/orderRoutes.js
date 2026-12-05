
const express = require("express");
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");
const protect = require("../middleware/authMiddleware");
const admin = require("../middleware/adminMiddleware");

const router = express.Router();

// CREATE ORDER
router.post("/", protect, async (req, res) => {
    try {
        const { items, shippingAddress, paymentMethod } = req.body;

        if (!Array.isArray(items) || items.length === 0 || !shippingAddress) {
            return res.status(400).json({
                success: false,
                message: "Items and shipping address are required"
            });
        }

        const orderItems = [];
        let totalAmount = 0;

        for (const item of items) {
            if (!mongoose.isValidObjectId(item.product) ||
                !Number.isInteger(item.quantity) || item.quantity < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid product ID or quantity"
                });
            }

            const product = await Product.findOne({
                _id: item.product,
                isActive: true
            });

            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: "Product not found"
                });
            }

            if (product.stock < item.quantity) {
                return res.status(400).json({
                    success: false,
                    message: `Insufficient stock for ${product.name}`
                });
            }

            orderItems.push({
                product: product._id,
                name: product.name,
                price: product.price,
                quantity: item.quantity,
                image: product.image
            });

            totalAmount += product.price * item.quantity;
        }

        // Reduce stock only after all items have been validated.
        for (const item of orderItems) {
            const updated = await Product.findOneAndUpdate(
                {
                    _id: item.product,
                    isActive: true,
                    stock: { $gte: item.quantity }
                },
                { $inc: { stock: -item.quantity } },
                { new: true }
            );

            if (!updated) {
                // Restore stock already reduced for this order.
                for (const previous of orderItems) {
                    if (previous.product.equals(item.product)) break;

                    await Product.updateOne(
                        { _id: previous.product },
                        { $inc: { stock: previous.quantity } }
                    );
                }

                return res.status(400).json({
                    success: false,
                    message: "Stock changed. Please try again."
                });
            }
        }

        const order = await Order.create({
            user: req.user._id,
            items: orderItems,
            totalAmount,
            shippingAddress,
            paymentMethod: paymentMethod || "COD"
        });

        res.status(201).json({
            success: true,
            message: "Order placed successfully",
            order
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// GET LOGGED-IN USER ORDERS
router.get("/my-orders", protect, async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user._id })
            .populate("items.product", "name price image");

        res.status(200).json({
            success: true,
            count: orders.length,
            orders
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// GET ALL ORDERS (ADMIN ONLY)
router.get("/", protect, admin, async (req, res) => {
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
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// GET SINGLE ORDER DETAILS (ADMIN ONLY)
router.get("/:id", protect, admin, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        const order = await Order.findById(req.params.id)
            .populate("user", "name email")
            .populate("items.product", "name price image");

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        res.status(200).json({
            success: true,
            order
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch order details"
        });
    }
});

// UP
router.put("/:id/status", protect, admin, async (req, res) => {
    try {
        const allowedStatuses = [
            "Pending",
            "Processing",
            "Shipped",
            "Delivered",
            "Cancelled"
        ];

        const { orderStatus } = req.body;

        if (!allowedStatuses.includes(orderStatus)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status"
            });
        }

        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (order.orderStatus === "Cancelled") {
            return res.status(400).json({
                success: false,
                message: "Cancelled order cannot be updated again"
            });
        }

        if (orderStatus === "Cancelled") {
            if (!["Pending", "Processing"].includes(order.orderStatus)) {
                return res.status(400).json({
                    success: false,
                    message: "Only Pending or Processing orders can be cancelled"
                });
            }

            // Restore product stock
            for (const item of order.items) {
                await Product.updateOne(
                    { _id: item.product },
                    { $inc: { stock: item.quantity } }
                );
            }
        }

        order.orderStatus = orderStatus;
        await order.save();

        res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            order
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});


// CANCEL USER ORDER
router.put("/:id/cancel", protect, async (req, res) => {
    try {
        const order = await Order.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (!["Pending", "Processing"].includes(order.orderStatus)) {
            return res.status(400).json({
                success: false,
                message: "This order cannot be cancelled"
            });
        }

        for (const item of order.items) {
            await Product.updateOne(
                { _id: item.product },
                { $inc: { stock: item.quantity } }
            );
        }

        order.orderStatus = "Cancelled";
        await order.save();

        res.status(200).json({
            success: true,
            message: "Order cancelled successfully",
            order
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;
