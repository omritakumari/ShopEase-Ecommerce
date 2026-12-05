

"use strict";

// ===============================
// ELEMENTS
// ===============================

const ordersContainer = document.getElementById("orders-container");

// ===============================
// LOGIN USER
// ===============================

function getLoggedInUser() {
    try {
        return JSON.parse(
            localStorage.getItem("shopease_loggedInUser") ||
            sessionStorage.getItem("shopease_loggedInUser") ||
            "null"
        );
    } catch {
        return null;
    }
}

// ===============================
// AUTH TOKEN
// ===============================

function getToken() {
    return (
        localStorage.getItem("shopease_token") ||
        sessionStorage.getItem("shopease_token")
    );
}

// ===============================
// FORMAT PRICE
// ===============================

function formatPrice(price) {
    return "₹" + Number(price || 0).toLocaleString("en-IN");
}

// ===============================
// TRACKING TIMELINE
// ===============================

function createTrackingTimeline(order) {
    const stages = [
        "Pending",
        "Processing",
        "Shipped",
        "Delivered"
    ];

    const currentStatus = order.orderStatus || "Pending";

    const timeline = document.createElement("div");
    timeline.className = "tracking-timeline";

    if (currentStatus === "Cancelled") {
        const cancelled = document.createElement("p");
        cancelled.className = "cancelled-status";
        cancelled.textContent = "✕ Order Cancelled";
        timeline.appendChild(cancelled);
        return timeline;
    }

    const currentIndex = stages.indexOf(currentStatus);
    const safeIndex = currentIndex === -1 ? 0 : currentIndex;

    stages.forEach((stage, index) => {
        const step = document.createElement("div");
        step.className = "tracking-step";

        if (index < safeIndex) {
            step.classList.add("completed");
        } else if (index === safeIndex) {
            step.classList.add("active");
        }

        const circle = document.createElement("div");
        circle.className = "tracking-circle";
        circle.textContent = index < safeIndex ? "✓" : index + 1;

        const content = document.createElement("div");
        content.className = "tracking-content";

        const title = document.createElement("strong");
        title.textContent =
            stage === "Pending" ? "Order Placed" : stage;

        const descriptions = [
            "Your order has been received.",
            "Your order is being prepared.",
            "Your order is on its way.",
            "Your order has been delivered."
        ];

        const description = document.createElement("p");
        description.textContent = descriptions[index];

        content.append(title, description);
        step.append(circle, content);
        timeline.appendChild(step);
    });

    return timeline;
}

// ===============================
// CANCEL ORDER
// ===============================

async function cancelOrder(orderId, button) {
    const confirmed = confirm(
        "Are you sure you want to cancel this order?"
    );

    if (!confirmed) return;

    const token = getToken();

    if (!token) {
        alert("Please login again.");
        window.location.href = "login.html";
        return;
    }

    try {
        button.disabled = true;
        button.textContent = "Cancelling...";

        const response = await fetch(
            `https://shopease-ecommerce-1-2esg.onrender.com/api/orders/${orderId}/cancel`,
            {
                method: "PUT",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Order cancellation failed."
            );
        }

        alert("Your order has been cancelled successfully!");

        await loadOrders();

    } catch (error) {
        alert(error.message);
        button.disabled = false;
        button.textContent = "Cancel Order";
    }
}

// ===============================
// RENDER ORDERS
// ===============================

function renderOrders(orders) {
    ordersContainer.innerHTML = "";

    if (!Array.isArray(orders) || orders.length === 0) {
        ordersContainer.textContent =
            "You haven't placed any orders yet.";
        return;
    }

    // Latest orders first
    orders.sort((a, b) =>
        new Date(b.createdAt) - new Date(a.createdAt)
    );

    orders.forEach(order => {
        const card = document.createElement("div");
        card.className = "order-card";

        // Order ID
        const heading = document.createElement("h3");
        heading.textContent = `Order ID: ${order._id}`;

        // Date
        const date = document.createElement("p");
        date.textContent =
            "Date: " +
            new Date(order.createdAt).toLocaleString("en-IN");

        // Status
        const status = document.createElement("p");
        status.className = "order-status";
        status.textContent =
            "Order Status: " + (order.orderStatus || "Pending");

        // Tracking
        const trackingHeading = document.createElement("h4");
        trackingHeading.textContent = "Track Your Order";

        const timeline = createTrackingTimeline(order);

        // Payment
        const payment = document.createElement("p");
        payment.textContent =
            "Payment Method: " + (order.paymentMethod || "COD") +
            " | Payment Status: " + (order.paymentStatus || "Pending");

        // Products
        const itemsHeading = document.createElement("h4");
        itemsHeading.textContent = "Ordered Products";

        const itemsList = document.createElement("ul");

        (Array.isArray(order.items) ? order.items : []).forEach(item => {
            const li = document.createElement("li");

            li.textContent =
                `${item.name} × ${item.quantity} — ` +
                formatPrice(item.price * item.quantity);

            itemsList.appendChild(li);
        });

        // Total
        const total = document.createElement("h3");
        total.textContent =
            "Total: " + formatPrice(order.totalAmount);

        // Address
        const address = document.createElement("p");
        address.textContent =
            "Delivery Address: " +
            (order.shippingAddress || "N/A");

        card.append(
            heading,
            date,
            status,
            trackingHeading,
            timeline,
            payment,
            itemsHeading,
            itemsList,
            total,
            address
        );

        // Cancel button for eligible orders
        const currentStatus = order.orderStatus || "Pending";

        if (["Pending", "Processing"].includes(currentStatus)) {
            const cancelButton = document.createElement("button");

            cancelButton.type = "button";
            cancelButton.className = "cancel-order-btn";
            cancelButton.textContent = "Cancel Order";

            cancelButton.addEventListener("click", () => {
                cancelOrder(order._id, cancelButton);
            });

            card.appendChild(cancelButton);
        }

        ordersContainer.appendChild(card);
    });
}

// ===============================
// LOAD ORDERS FROM MONGODB
// ===============================

async function loadOrders() {
    if (!ordersContainer) {
        console.error("orders-container not found!");
        return;
    }

    const user = getLoggedInUser();

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    const token = getToken();

    if (!token) {
        ordersContainer.textContent =
            "Please login again to view your orders.";
        return;
    }

    try {
        ordersContainer.textContent = "Loading your orders...";

        const response = await fetch(
            "https://shopease-ecommerce-1-2esg.onrender.com/api/orders/my-orders",
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Could not load your orders."
            );
        }

        renderOrders(data.orders);

        console.log("Order history loaded successfully!");

    } catch (error) {
        ordersContainer.textContent = error.message;
        console.error("Order history error:", error);
    }
}

// ===============================
// INITIALIZE
// ===============================

loadOrders();


