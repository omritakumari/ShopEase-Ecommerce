

"use strict";

/* =================================
   1. PRODUCTS
================================= */

const products = window.products;

if (!Array.isArray(products)) {
    console.error("Products not loaded! Check products.js");
}

/* =================================
   2. DOM ELEMENTS
================================= */

const elements = {
    productContainer: document.getElementById("product-container"),
    productTotal: document.getElementById("product-total"),
    emptyMessage: document.getElementById("empty-message"),

    searchInput: document.getElementById("search-input"),

    cartCount: document.getElementById("cart-count"),
    cartOpen: document.getElementById("cart-open"),
    cartClose: document.getElementById("cart-close"),
    cartDrawer: document.getElementById("cart-drawer"),
    cartOverlay: document.getElementById("cart-overlay"),

    cartItems: document.getElementById("cart-items"),
    cartTotal: document.getElementById("cart-total"),
    cartSubtitle: document.getElementById("cart-subtitle"),

    checkoutBtn: document.getElementById("checkout-btn"),
    toast: document.getElementById("toast"),

    menuBtn: document.getElementById("menu-btn"),
    navigation: document.getElementById("navigation")
};

/* =================================
   3. CURRENT USER
================================= */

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

/* =================================
   4. LOCAL STORAGE KEYS
================================= */

function getCartKey() {
    const user = getCurrentUser();

    return user
        ? `shopease-cart-${user.email.toLowerCase()}`
        : "shopease-cart-guest";
}

function getWishlistKey() {
    const user = getCurrentUser();

    return user
        ? `shopease-wishlist-${user.email.toLowerCase()}`
        : "shopease-wishlist-guest";
}

/* =================================
   5. WISHLIST
================================= */

function loadWishlist() {
    try {
        const savedWishlist = JSON.parse(
            localStorage.getItem(getWishlistKey()) || "[]"
        );

        if (!Array.isArray(savedWishlist)) return [];

        return savedWishlist.filter(id =>
            products.some(product => product.id === id)
        );

    } catch (error) {
        console.error("Unable to load wishlist:", error);
        return [];
    }
}

let wishlist = loadWishlist();

function saveWishlist() {
    localStorage.setItem(
        getWishlistKey(),
        JSON.stringify(wishlist)
    );
}

function toggleWishlist(productId) {

    const product = products.find(
        item => item.id === productId
    );

    if (!product) return;

    if (wishlist.includes(productId)) {

        wishlist = wishlist.filter(
            id => id !== productId
        );

        showToast(`${product.name} removed from wishlist!`);

    } else {

        wishlist.push(productId);

        showToast(`${product.name} added to wishlist!`);
    }

    saveWishlist();
    renderProducts();
}

/* =================================
   6. CART
================================= */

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

    } catch (error) {
        console.error("Unable to load cart:", error);
        return [];
    }
}

let cart = loadCart();

function saveCart() {
    localStorage.setItem(
        getCartKey(),
        JSON.stringify(cart)
    );
}

/* =================================
   7. APPLICATION STATE
================================= */

let activeCategory = "All";
let searchQuery = "";
let sortOption = "default";
let priceFilter = "all";
let toastTimer;
/* =================================
   8. FORMAT CURRENCY
================================= */

function formatPrice(price) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(price);
}

function getProductAverageRating(product) {

    const reviewKey = `shopease-reviews-${product.id}`;

    try {
        const reviews = JSON.parse(
            localStorage.getItem(reviewKey) || "[]"
        );

        if (!Array.isArray(reviews) || reviews.length === 0) {
            return {
                average: Number(product.rating),
                count: 0
            };
        }

        const validReviews = reviews.filter(review =>
            Number.isFinite(Number(review.rating)) &&
            Number(review.rating) >= 1 &&
            Number(review.rating) <= 5
        );

        if (validReviews.length === 0) {
            return {
                average: Number(product.rating),
                count: 0
            };
        }

        const total = validReviews.reduce(
            (sum, review) => sum + Number(review.rating),
            0
        );

        return {
            average: total / validReviews.length,
            count: validReviews.length
        };

    } catch {
        return {
            average: Number(product.rating),
            count: 0
        };
    }
}

function generateRatingStars(rating) {

    const roundedRating = Math.round(rating);

    return (
        "★".repeat(roundedRating) +
        "☆".repeat(5 - roundedRating)
    );
}



/* =================================
   9. DISPLAY PRODUCTS
================================= */

function renderProducts() {

    let filteredProducts = products.filter(product => {

        const matchesCategory =
            activeCategory === "All" ||
            product.category === activeCategory;


const matchesSearch =
    product.name.toLowerCase().includes(searchQuery) ||
    product.category.toLowerCase().includes(searchQuery);

let matchesPrice = true;

if (priceFilter === "under-500") {
    matchesPrice = product.price < 500;
}

else if (priceFilter === "500-1000") {
    matchesPrice = product.price >= 500 &&
                   product.price <= 1000;
}

else if (priceFilter === "1000-2000") {
    matchesPrice = product.price > 1000 &&
                   product.price <= 2000;
}

else if (priceFilter === "2000-5000") {
    matchesPrice = product.price > 2000 &&
                   product.price <= 5000;
}

return matchesCategory && matchesSearch && matchesPrice;


    });

    // PRODUCT SORTING

    if (sortOption === "price-low") {

        filteredProducts.sort(
            (a, b) => a.price - b.price
        );

    } else if (sortOption === "price-high") {

        filteredProducts.sort(
            (a, b) => b.price - a.price
        );

    
 } else if (sortOption === "rating") {

    filteredProducts.sort((a, b) => {

        const ratingA = getProductAverageRating(a).average;
        const ratingB = getProductAverageRating(b).average;

        return ratingB - ratingA;

    });
}

    elements.productContainer.innerHTML = "";

    elements.productTotal.textContent =
        `${filteredProducts.length} Products`;

    elements.emptyMessage.hidden =
        filteredProducts.length !== 0;

    filteredProducts.forEach(product => {

        const card = document.createElement("article");

        card.className = "product-card";

        card.innerHTML = `

            <div class="product-image">

                <img
                    src="${product.image}"
                    alt="${product.name}"
                    loading="lazy"
                    onerror="this.style.display='none'"
                >

                <span class="product-tag">
                    ${product.tag}
                </span>

                <button
                    class="wishlist-btn"
                    data-action="wishlist"
                    data-id="${product.id}"
                    aria-label="Add to wishlist"
                    title="Add to Wishlist"
                >
                    ${wishlist.includes(product.id) ? "❤️" : "♡"}
                </button>

            </div>

            <div class="product-info">

                <h3>${product.name}</h3>

<div class="product-rating">
    <span class="rating-stars">
        ${generateRatingStars(getProductAverageRating(product).average)}
    </span>

    <span class="rating-number">
        ${getProductAverageRating(product).average.toFixed(1)}
    </span>

    <span class="rating-count">
        (${getProductAverageRating(product).count})
    </span>
</div>


      

                

                <div class="product-bottom">

                    <span class="product-price">
                        ${formatPrice(product.price)}
                    </span>

                    <button
                        class="add-btn"
                        data-action="add"
                        data-id="${product.id}"
                    >
                        + Add to Cart
                    </button>

                </div>

                <a
                    class="details-link"
                    href="product-details.html?id=${product.id}"
                >
                    View Product Details →
                </a>

            </div>
        `;

        elements.productContainer.appendChild(card);
    });
}



/* =================================
   10. ADD TO CART
================================= */

function addToCart(productId) {

    const product = products.find(
        item => item.id === productId
    );

    if (!product) return;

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

    saveCart();
    updateCart();

    showToast(`${product.name} added to cart!`);
}

/* =================================
   11. UPDATE CART
================================= */

function updateCart() {

    const totalItems = cart.reduce(
        (total, item) => total + item.quantity,
        0
    );

    const totalPrice = cart.reduce(
        (total, item) => {

            const product = products.find(
                product => product.id === item.id
            );

            return total + (
                product.price * item.quantity
            );

        },
        0
    );

    if (elements.cartCount) {
        elements.cartCount.textContent = totalItems;
    }

    if (elements.cartSubtitle) {
        elements.cartSubtitle.textContent =
            `${totalItems} items`;
    }

    if (elements.cartTotal) {
        elements.cartTotal.textContent =
            formatPrice(totalPrice);
    }

    renderCartItems();
}

/* =================================
   12. DISPLAY CART ITEMS
================================= */

function renderCartItems() {

    if (!elements.cartItems) return;

    elements.cartItems.innerHTML = "";

    if (cart.length === 0) {

        elements.cartItems.innerHTML = `
            <div class="empty-cart">
                <h3>Your cart is empty 🛍️</h3>
                <p>Start adding products you love!</p>
            </div>
        `;

        return;
    }

    cart.forEach(item => {

        const product = products.find(
            product => product.id === item.id
        );

        if (!product) return;

        const cartItem = document.createElement("div");

        cartItem.className = "cart-item";

        cartItem.innerHTML = `

            <img
                src="${product.image}"
                alt="${product.name}"
            >

            <div class="cart-item-details">

                <h4>${product.name}</h4>

                <strong>
                    ${formatPrice(product.price * item.quantity)}
                </strong>

                <div class="quantity-controls">

                    <button
                        data-action="decrease"
                        data-id="${item.id}"
                        aria-label="Decrease quantity"
                    >−</button>

                    <span>${item.quantity}</span>

                    <button
                        data-action="increase"
                        data-id="${item.id}"
                        aria-label="Increase quantity"
                    >+</button>

                </div>

                <button
                    class="remove-btn"
                    data-action="remove"
                    data-id="${item.id}"
                >
                    Remove
                </button>

            </div>
        `;

        elements.cartItems.appendChild(cartItem);
    });
}

/* =================================
   13. CHANGE QUANTITY
================================= */

function changeQuantity(productId, amount) {

    const item = cart.find(
        item => item.id === productId
    );

    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {

        cart = cart.filter(
            item => item.id !== productId
        );
    }

    saveCart();
    updateCart();
}

/* =================================
   14. REMOVE FROM CART
================================= */

function removeFromCart(productId) {

    cart = cart.filter(
        item => item.id !== productId
    );

    saveCart();
    updateCart();

    showToast("Product removed from cart.");
}

/* =================================
   15. CART DRAWER
================================= */

function openCart() {

    if (!elements.cartDrawer || !elements.cartOverlay) return;

    elements.cartDrawer.classList.add("open");
    elements.cartOverlay.classList.add("open");

    document.body.style.overflow = "hidden";
}

function closeCart() {

    if (!elements.cartDrawer || !elements.cartOverlay) return;

    elements.cartDrawer.classList.remove("open");
    elements.cartOverlay.classList.remove("open");

    document.body.style.overflow = "";
}

/* =================================
   16. CATEGORY FILTER
================================= */

document.querySelectorAll(".category-card").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".category-card")
            .forEach(card => card.classList.remove("active"));

        button.classList.add("active");

        activeCategory = button.dataset.category;

        renderProducts();

        document.getElementById("products")
            ?.scrollIntoView({ behavior: "smooth" });
    });

});

/* =================================
   17. PRODUCT SEARCH
================================= */

if (elements.searchInput) {

    elements.searchInput.addEventListener("input", event => {

        searchQuery = event.target.value
            .trim()
            .toLowerCase();

        renderProducts();
    });
}

/* =================================
   PRODUCT SORTING EVENT
================================= */

const sortProducts =
    document.getElementById("sort-products");

if (sortProducts) {

    sortProducts.addEventListener("change", event => {

        sortOption = event.target.value;

        renderProducts();

    });
}

/* =================================
   PRODUCT PRICE FILTER EVENT
================================= */

const priceFilterElement =
    document.getElementById("price-filter");

if (priceFilterElement) {

    priceFilterElement.addEventListener("change", event => {

        priceFilter = event.target.value;

        renderProducts();

    });
}




/* =================================
   18. PRODUCT BUTTON EVENTS
================================= */

if (elements.productContainer) {

    elements.productContainer.addEventListener("click", event => {

        const button = event.target.closest("[data-action]");

        if (!button) return;

        const productId = button.dataset.id;
        const action = button.dataset.action;

        if (action === "add") {
            addToCart(productId);
        }

        if (action === "wishlist") {
            toggleWishlist(productId);
        }
    });
}

/* =================================
   19. CART BUTTON EVENTS
================================= */

if (elements.cartItems) {

    elements.cartItems.addEventListener("click", event => {

        const button = event.target.closest("[data-action]");

        if (!button) return;


        const productId = button.dataset.id;
        const action = button.dataset.action;

        if (action === "increase") {
            changeQuantity(productId, 1);
        }

        if (action === "decrease") {
            changeQuantity(productId, -1);
        }

        if (action === "remove") {
            removeFromCart(productId);
        }
    });
}

elements.cartOpen?.addEventListener("click", openCart);
elements.cartClose?.addEventListener("click", closeCart);
elements.cartOverlay?.addEventListener("click", closeCart);

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        closeCart();
    }
});

/* =================================
   20. MOBILE MENU
================================= */

elements.menuBtn?.addEventListener("click", () => {

    elements.navigation?.classList.toggle("open");

});

elements.navigation?.addEventListener("click", event => {

    if (event.target.closest("a")) {
        elements.navigation.classList.remove("open");
    }

});

/* =================================
   21. TOAST NOTIFICATION
================================= */

function showToast(message) {

    if (!elements.toast) {
        console.log(message);
        return;
    }

    elements.toast.textContent = message;

    elements.toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {

        elements.toast.classList.remove("show");

    }, 2500);
}

/* =================================
   22. CHECKOUT
================================= */

function goToCheckout() {

    if (cart.length === 0) {

        showToast("Your shopping cart is empty!");

        return;
    }

    if (!getCurrentUser()) {

        alert("Please login before checkout.");

        window.location.href = "login.html";

        return;
    }

    window.location.href = "checkout.html";
}

elements.checkoutBtn?.addEventListener("click", goToCheckout);

/* =================================
   23. INITIALIZE APPLICATION
================================= */

async function initializeApp() {

    try {
        const response = await fetch("https://shopease-ecommerce-1-2esg.onrender.com/api/products");
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load products");
        }

        window.products = data.products.map(product => ({
            ...product,
            id: product._id
        }));

        // Update product data used by existing functions
        products.splice(0, products.length, ...window.products);

        // Remove cart and wishlist entries for products no longer available
        cart = loadCart();
        wishlist = loadWishlist();

        renderProducts();
        updateCart();

        console.log("Products loaded from MongoDB!");

    } catch (error) {
        console.error("Product loading error:", error);
        showToast("Unable to load products. Please try again.");
    }
}

initializeApp();
/* =================================
   24. OPEN CART FROM ACCOUNT
================================= */

const urlParams = new URLSearchParams(window.location.search);

if (urlParams.get("openCart") === "true") {

    if (elements.cartOpen) {
        elements.cartOpen.click();
    }

    window.history.replaceState(
        {},
        document.title,
        "index.html"
    );
}
