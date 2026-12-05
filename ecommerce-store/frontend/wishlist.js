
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

function getWishlistKey() {
    const user = getCurrentUser();

    return user
        ? `shopease-wishlist-${user.email.toLowerCase()}`
        : "shopease-wishlist-guest";
}

function getCartKey() {
    const user = getCurrentUser();

    return user
        ? `shopease-cart-${user.email.toLowerCase()}`
        : "shopease-cart-guest";
}

function loadWishlist() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(getWishlistKey()) || "[]"
        );

        if (!Array.isArray(saved)) return [];

        return saved.filter(id =>
            products.some(product => product.id === id)
        );
    } catch {
        return [];
    }
}

function saveWishlist() {
    localStorage.setItem(
        getWishlistKey(),
        JSON.stringify(wishlist)
    );
}

function formatPrice(price) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(price);
}

let wishlist = loadWishlist();

const wishlistContainer =
    document.getElementById("wishlist-products");

const wishlistCount =
    document.getElementById("wishlist-count");

function renderWishlist() {

    wishlistContainer.innerHTML = "";

    wishlistCount.textContent =
        `${wishlist.length} Saved Products`;

    if (wishlist.length === 0) {

        wishlistContainer.innerHTML = `
            <div class="wishlist-empty">
                <h2>Your Wishlist is Empty ❤️</h2>
                <p>Add your favorite products to see them here.</p>
                <a href="index.html">Explore Products →</a>
            </div>
        `;

        return;
    }

    wishlist.forEach(id => {

        const product = products.find(
            item => item.id === id
        );

        if (!product) return;

        const card = document.createElement("article");

        card.className = "wishlist-card";

        card.innerHTML = `
            <img src="${product.image}" alt="${product.name}">

            <div class="wishlist-card-info">

                <h3>${product.name}</h3>

                <div class="wishlist-card-price">
                    ${formatPrice(product.price)}
                </div>

                <div class="wishlist-actions">

                    <button
                        class="wishlist-add"
                        data-action="add"
                        data-id="${product.id}"
                    >
                        🛒 Add to Cart
                    </button>

                    <button
                        class="wishlist-remove"
                        data-action="remove"
                        data-id="${product.id}"
                    >
                        ❤️ Remove
                    </button>

                </div>

                <a
                    class="wishlist-details"
                    href="product-details.html?id=${product.id}"
                >
                    View Details →
                </a>

            </div>
        `;

        wishlistContainer.appendChild(card);
    });
}

function addToCart(productId) {

    let cart = [];

    try {
        cart = JSON.parse(
            localStorage.getItem(getCartKey()) || "[]"
        );

        if (!Array.isArray(cart)) cart = [];

    } catch {
        cart = [];
    }

    const existingItem = cart.find(
        item => item.id === productId
    );

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            id: productId,
            quantity: 1
        });
    }

    localStorage.setItem(
        getCartKey(),
        JSON.stringify(cart)
    );

    alert("Product added to cart!");
}

wishlistContainer.addEventListener("click", event => {

    const button = event.target.closest("[data-action]");

    if (!button) return;

    const productId = Number(button.dataset.id);

    const action = button.dataset.action;

    if (action === "add") {
        addToCart(productId);
    }

    if (action === "remove") {

        wishlist = wishlist.filter(
            id => id !== productId
        );

        saveWishlist();
        renderWishlist();
    }

});

renderWishlist();
