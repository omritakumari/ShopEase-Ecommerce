
"use strict";

// ===============================
// USER LOGIN CHECK
// ===============================

const user = JSON.parse(
    localStorage.getItem("shopease_loggedInUser") ||
    sessionStorage.getItem("shopease_loggedInUser") ||
    "null"
);

if (!user) {
    window.location.href = "login.html";
}

// ===============================
// CART SETUP
// ===============================

const cartKey = user
    ? `shopease-cart-${user.email.toLowerCase()}`
    : "shopease-cart-guest";

let products = window.products || [];
let cart = [];

try {
    cart = JSON.parse(localStorage.getItem(cartKey)) || [];
} catch {
    cart = [];
}

// ===============================
// HTML ELEMENTS
// ===============================

const form = document.getElementById("checkout-form");
const itemsContainer = document.getElementById("checkout-items");
const totalElement = document.getElementById("checkout-total");
const message = document.getElementById("order-message");

const submitButton = form
    ? form.querySelector("button[type='submit']")
    : null;

// ===============================
// PRICE FORMAT
// ===============================

function formatPrice(price) {
    return "₹" + Number(price).toLocaleString("en-IN");
}

// ===============================
// GET ORDER DETAILS
// ===============================

function getOrderDetails() {
    let total = 0;
    const validItems = [];

    cart.forEach(item => {
        const product = products.find(
            p => String(p.id) === String(item.id)
        );

        if (
            !product ||
            !Number.isInteger(item.quantity) ||
            item.quantity < 1
        ) {
            return;
        }

        total += Number(product.price) * item.quantity;

        validItems.push({
            id: product.id,
            name: product.name,
            price: product.price,
            quantity: item.quantity,
            image: product.image
        });
    });

    return { validItems, total };
}

// ===============================
// RENDER CHECKOUT
// ===============================

function renderCheckout() {
    const { validItems, total } = getOrderDetails();

    itemsContainer.innerHTML = "";

    if (submitButton) {
        submitButton.disabled = validItems.length === 0;
    }

    if (validItems.length === 0) {
        itemsContainer.textContent = "Your cart is empty.";
        totalElement.textContent = formatPrice(0);
        return;
    }

    validItems.forEach(item => {
        const row = document.createElement("div");
        row.className = "order-item";

        const name = document.createElement("span");
        name.textContent = `${item.name} × ${item.quantity}`;

        const price = document.createElement("strong");
        price.textContent = formatPrice(
            item.price * item.quantity
        );

        row.append(name, price);
        itemsContainer.appendChild(row);
    });

    totalElement.textContent = formatPrice(total);
}

// ===============================
// CUSTOMER DETAILS
// ===============================

if (user) {
    document.getElementById("customer-name").value =
        user.name || "";

    document.getElementById("customer-email").value =
        user.email || "";

    const profileKey =
        `shopease-profile-${user.email.toLowerCase()}`;

    let profile = {};

    try {
        profile = JSON.parse(
            localStorage.getItem(profileKey)
        ) || {};
    } catch {
        profile = {};
    }

    document.getElementById("customer-phone").value =
        profile.phone || "";

    document.getElementById("customer-address").value =
        profile.address || "";
}

// ===============================
// LOAD PRODUCTS FROM MONGODB
// ===============================

async function loadCheckoutProducts() {
    try {
        const response = await fetch(
            "https://shopease-ecommerce-1-2esg.onrender.com/api/products"
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Products could not load"
            );
        }

        products = data.products.map(product => ({
            ...product,
            id: product._id
        }));

        renderCheckout();

        console.log("Checkout products loaded successfully!");

    } catch (error) {
        message.textContent = error.message;
        console.error("Checkout product error:", error);
    }
}

// ===============================
// PLACE ORDER WITH BACKEND
// ===============================

if (form) {
    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const token =
            localStorage.getItem("shopease_token") ||
            sessionStorage.getItem("shopease_token");

        if (!token) {
            message.textContent = "Please login again.";
            return;
        }

        const { validItems } = getOrderDetails();

        if (validItems.length === 0) {
            message.textContent = "Your cart is empty.";
            return;
        }

        const shippingAddress =
            document.getElementById("customer-address")
                .value.trim();

        const paymentMethod =
            document.querySelector(
                'input[name="payment"]:checked'
            )?.value || "COD";

        if (!shippingAddress) {
            message.textContent =
                "Please enter your delivery address.";
            return;
        }

        try {
            submitButton.disabled = true;
            submitButton.textContent = "Placing Order...";
            message.textContent = "Please wait...";

            const response = await fetch("https://shopease-ecommerce-1-2esg.onrender.com/api/orders",
                
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        items: validItems.map(item => ({
                            product: item.id,
                            quantity: item.quantity
                        })),
                        shippingAddress,
                        paymentMethod
                    })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Order could not be placed."
                );
            }

            message.textContent =
                "Order placed successfully!";

            // Clear this user's cart
            localStorage.removeItem(cartKey);
            cart = [];

            renderCheckout();

            console.log("Order created:", data);

            if (data.order && data.order._id) {
                window.location.href =
                    "thankyou.html?orderId=" +
                    encodeURIComponent(data.order._id);
            }

        } catch (error) {
            message.textContent = error.message;
            console.error("Place order error:", error);

        } finally {
            submitButton.disabled =
                getOrderDetails().validItems.length === 0;

            submitButton.textContent = "Place Order";
        }
    });
}

// ===============================
// INITIALIZE CHECKOUT
// ===============================

renderCheckout();
loadCheckoutProducts();
