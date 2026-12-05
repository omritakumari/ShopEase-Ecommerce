
"use strict";

const products = window.products;

function getCurrentUser() {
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

function getCartKey() {
    const user = getCurrentUser();

    return user
        ? `shopease-cart-${user.email.toLowerCase()}`
        : "shopease-cart-guest";
}

function loadCart() {
    try {
        const savedCart = JSON.parse(
            localStorage.getItem(getCartKey()) || "[]"
        );

        if (!Array.isArray(savedCart)) return [];

        return savedCart.filter(item =>
            products.some(product => product.id === item.id) &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0
        );
    } catch {
        return [];
    }
}

function saveCart() {
    localStorage.setItem(
        getCartKey(),
        JSON.stringify(cart)
    );
}

let cart = loadCart();

const cartItemsContainer =
    document.getElementById("cart-page-items");

const subtotalElement =
    document.getElementById("cart-page-subtotal");

const totalElement =
    document.getElementById("cart-page-total");

function formatPrice(price) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(price);
}

function renderCartPage() {
    cartItemsContainer.innerHTML = "";

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = `
            <div class="empty-page-cart">
                <h2>Your Cart is Empty 🛍️</h2>
                <p>You haven't added any products yet.</p>
                <a href="index.html">Start Shopping →</a>
            </div>
        `;

        subtotalElement.textContent = "₹0";
        totalElement.textContent = "₹0";

        return;
    }

    let subtotal = 0;

    cart.forEach(item => {
        const product = products.find(
            product => product.id === item.id
        );

        if (!product) return;

        const itemTotal = product.price * item.quantity;
        subtotal += itemTotal;

        const div = document.createElement("div");

        div.className = "page-cart-item";

        div.innerHTML = `
            <img src="${product.image}" alt="${product.name}">

            <div class="page-item-details">

                <h3>${product.name}</h3>

                <p class="page-item-price">
                    ${formatPrice(itemTotal)}
                </p>

                <div class="page-quantity">

                    <button data-action="decrease"
                        data-id="${item.id}">−</button>

                    <span>${item.quantity}</span>

                    <button data-action="increase"
                        data-id="${item.id}">+</button>

                </div>

                <button class="page-remove"
                    data-action="remove"
                    data-id="${item.id}">
                    Remove
                </button>

            </div>
        `;

        cartItemsContainer.appendChild(div);
    });

    subtotalElement.textContent = formatPrice(subtotal);
    totalElement.textContent = formatPrice(subtotal);
}

cartItemsContainer.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    const id = Number(button.dataset.id);
    const action = button.dataset.action;

    const item = cart.find(item => item.id === id);

    if (!item) return;

    if (action === "increase") {
        item.quantity++;
    }

    if (action === "decrease") {
        item.quantity--;

        if (item.quantity <= 0) {
            cart = cart.filter(item => item.id !== id);
        }
    }

    if (action === "remove") {
        cart = cart.filter(item => item.id !== id);
    }

    saveCart();
    renderCartPage();
});

document.getElementById("cart-checkout-btn")
    .addEventListener("click", () => {

        if (cart.length === 0) {
            alert("Your cart is empty!");
            return;
        }

        if (!getCurrentUser()) {
            alert("Please login before checkout.");
            window.location.href = "login.html";
            return;
        }

        window.location.href = "checkout.html";
    });

renderCartPage();
