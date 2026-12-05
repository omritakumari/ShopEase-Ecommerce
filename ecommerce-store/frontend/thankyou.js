
"use strict";

const successMessage = document.getElementById("success-message");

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

function formatPrice(price) {
    return "₹" + Number(price).toLocaleString("en-IN");
}

function showOrderDetails() {
    const user = getLoggedInUser();

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const orderId = params.get("orderId");

    if (!orderId) {
        successMessage.textContent = "Order details not found.";
        return;
    }

    const ordersKey = `shopease-orders-${user.email.toLowerCase()}`;

    let orders = [];

    try {
        orders = JSON.parse(localStorage.getItem(ordersKey)) || [];
    } catch {
        orders = [];
    }

    const order = orders.find(item => item.orderId === orderId);

    if (!order) {
        successMessage.textContent = "We couldn't find this order.";
        return;
    }

    const details = document.createElement("div");
    details.className = "success-details";

    function addParagraph(label, value) {
        const p = document.createElement("p");
        const strong = document.createElement("strong");
        strong.textContent = label + ": ";
        p.append(strong, document.createTextNode(value));
        details.appendChild(p);
    }

    addParagraph("Order ID", order.orderId);
    addParagraph(
        "Order Date",
        new Date(order.orderDate).toLocaleString("en-IN")
    );
    addParagraph("Customer", order.customerName);
    addParagraph("Payment Method", order.paymentMethod);
    addParagraph("Payment Status", order.paymentStatus);
    addParagraph("Delivery Address", order.address);

    const heading = document.createElement("h3");
    heading.textContent = "Order Summary";
    details.appendChild(heading);

    (Array.isArray(order.items) ? order.items : []).forEach(item => {
        const row = document.createElement("div");
        row.className = "success-item";

        const name = document.createElement("span");
        name.textContent = `${item.name} × ${item.quantity}`;

        const price = document.createElement("strong");
        price.textContent = formatPrice(item.price * item.quantity);

        row.append(name, price);
        details.appendChild(row);
    });

    const total = document.createElement("p");
    total.className = "success-total";
    total.textContent = "Total: " + formatPrice(order.total);

    details.appendChild(total);

    successMessage.replaceChildren(details);
}

showOrderDetails();
