
"use strict";

// Get product ID from URL
const params = new URLSearchParams(window.location.search);
const productId = params.get("id");

// Product will be loaded from API
let product = null;
const container = document.getElementById("product-details");
const toast = document.getElementById("toast");

let quantity = 1;
let selectedRating = 0;

// Currency formatter
function formatPrice(price) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(price);
}

// Reviews storage key for each product
function getReviewKey() {
    return `shopease-reviews-${product.id}`;
}

// Get saved reviews
function getReviews() {
    try {
        const reviews = JSON.parse(
            localStorage.getItem(getReviewKey())
        ) || [];

        return Array.isArray(reviews) ? reviews : [];

    } catch {
        return [];
    }
}

// Save reviews
function saveReviews(reviews) {
    localStorage.setItem(
        getReviewKey(),
        JSON.stringify(reviews)
    );
}

// Calculate average rating
function getAverageRating(reviews) {
    if (reviews.length === 0) {
        return product.rating;
    }

    const total = reviews.reduce(
        (sum, review) => sum + review.rating,
        0
    );

    return (total / reviews.length).toFixed(1);
}

// Securely display user-entered text
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Show product information
function renderProduct() {

    if (!product) {
        container.innerHTML = `
            <div>
                <h2>Product Not Found</h2>
                <p>Sorry, this product does not exist.</p>
                <a href="index.html" class="details-link">
                    Return to Shop →
                </a>
            </div>
        `;
        return;
    }

    document.title = `${product.name} | ShopEase`;

    const reviews = getReviews();
    const averageRating = getAverageRating(reviews);

    container.innerHTML = `
        <div class="details-image">
            <img src="${product.image}" alt="${product.name}">
        </div>

        <div class="details-info">

            <span class="eyebrow">
                SHOPEASE COLLECTION
            </span>

            <h1>${product.name}</h1>

            <div class="details-rating">
                ★★★★★ (${averageRating}/5)
                <span>(${reviews.length} reviews)</span>
            </div>

            <div class="details-price">
                ${formatPrice(product.price)}
            </div>

            <span class="details-category">
                ${product.category}
            </span>

            <p class="details-description">
                ${product.description}
            </p>

            <label class="quantity-label">
                Select Quantity
            </label>

            <div class="details-quantity">

                <button id="decrease">−</button>

                <input
                    type="number"
                    id="quantity"
                    value="1"
                    min="1"
                    max="10"
                >

                <button id="increase">+</button>

            </div>

            <button
                class="details-add-btn"
                id="add-to-cart"
            >
                Add to Cart — ${formatPrice(product.price)}
            </button>

            <a href="index.html#products" class="details-link">
                ← Continue Shopping
            </a>

        </div>

        <section class="reviews-section" id="reviews-section">
        </section>
    `;

    setupProductEvents();
    renderReviews();
}

// Update quantity
function updateQuantity(value) {

    quantity = Math.max(1, Math.min(10, value));

    document.getElementById("quantity").value = quantity;

    document.getElementById("add-to-cart").textContent =
        `Add to Cart — ${formatPrice(product.price * quantity)}`;
}

// Handle product events
function setupProductEvents() {

    document.getElementById("decrease").addEventListener("click", () => {
        updateQuantity(quantity - 1);
    });

    document.getElementById("increase").addEventListener("click", () => {
        updateQuantity(quantity + 1);
    });

    document.getElementById("quantity").addEventListener("change", event => {
        const value = Number(event.target.value);

        updateQuantity(
            Number.isFinite(value) && Number.isInteger(value)
                ? value
                : 1
        );
    });

    document.getElementById("add-to-cart").addEventListener("click", addToCart);
}

// Add product to shared cart
function addToCart() {

    let cart = [];

    try {
        cart = JSON.parse(
            localStorage.getItem("shopease-cart")
        ) || [];

        if (!Array.isArray(cart)) {
            cart = [];
        }

    } catch {
        cart = [];
    }

    const existingItem = cart.find(
        item => item.id === product.id
    );

    if (existingItem) {
        existingItem.quantity = Math.min(
            99,
            existingItem.quantity + quantity
        );
    } else {
        cart.push({
            id: product.id,
            quantity: quantity
        });
    }

    localStorage.setItem(
        "shopease-cart",
        JSON.stringify(cart)
    );

    showToast("Product added to your shopping cart!");
}

// Render reviews section
function renderReviews() {

    const section = document.getElementById("reviews-section");

    if (!section) return;

    const reviews = getReviews();
    const averageRating = getAverageRating(reviews);

    section.innerHTML = `
        <div class="reviews-heading">
            <h2>Customer Reviews</h2>

            <div class="average-rating">
                <strong>${averageRating}</strong>
                <span>★</span>
                <p>${reviews.length} Customer Reviews</p>
            </div>
        </div>

        <div class="review-form-container">

            <h3>Write a Review</h3>

            <form id="review-form">

                <label for="review-name">Your Name</label>

                <input
                    type="text"
                    id="review-name"
                    placeholder="Enter your name"
                    maxlength="40"
                    required
                >

                <label>Your Rating</label>

                <div class="rating-input" id="rating-input">

                    ${[1, 2, 3, 4, 5].map(number => `
                        <button
                            type="button"
                            class="rating-star"
                            data-rating="${number}"
                            aria-label="Rate ${number} out of 5"
                        >★</button>
                    `).join("")}

                </div>

                <p id="rating-message">Select your rating</p>

                <label for="review-text">Your Review</label>

                <textarea
                    id="review-text"
                    placeholder="Share your experience with this product..."
                    rows="4"
                    maxlength="500"
                    required
                ></textarea>

                <button type="submit" class="submit-review-btn">
                    Submit Review
                </button>

            </form>

        </div>

        <div class="reviews-list">

            <h3>What Customers Say</h3>

            ${
                reviews.length === 0
                ? `
                    <p class="no-reviews">
                        No reviews yet. Be the first to review this product!
                    </p>
                `
                : reviews.slice().reverse().map(review => `
                    <div class="review-card">

                        <div class="review-card-header">

                            <strong>${escapeHTML(review.name)}</strong>

                            <span class="review-stars">
    ${"★".repeat(Number(review.rating))}
    ${"☆".repeat(5 - Number(review.rating))}
</span>

                           

                        </div>

                        <p class="review-date">
                            ${escapeHTML(review.date)}
                        </p>

                        <p class="review-comment">
                            ${escapeHTML(review.comment)}
                        </p>

                    </div>
                `).join("")
            }

        </div>
    `;

    setupReviewEvents();
}

// Handle rating selection and review submission
function setupReviewEvents() {

    const ratingButtons = document.querySelectorAll(".rating-star");

    ratingButtons.forEach(button => {

        button.addEventListener("click", () => {

            selectedRating = Number(button.dataset.rating);

            updateRatingStars();

            document.getElementById("rating-message").textContent =
                `You selected ${selectedRating} out of 5 stars`;

        });

    });

    document.getElementById("review-form").addEventListener("submit", event => {

        event.preventDefault();

        const name = document.getElementById("review-name").value.trim();
        const comment = document.getElementById("review-text").value.trim();

        if (selectedRating === 0) {
            showToast("Please select a star rating!");
            return;
        }

        if (!name || !comment) {
            showToast("Please fill in all review fields!");
            return;
        }

        const reviews = getReviews();

        reviews.push({
            name: name,
            rating: selectedRating,
            comment: comment,
            date: new Date().toLocaleDateString("en-IN")
        });

        saveReviews(reviews);

        selectedRating = 0;

        renderReviews();

        // Update rating displayed near product name
        const ratingElement = document.querySelector(".details-rating");

        if (ratingElement) {
            ratingElement.innerHTML = `
                ★★★★★ (${getAverageRating(reviews)}/5)
                <span>(${reviews.length} reviews)</span>
            `;
        }

        showToast("Thank you! Your review has been submitted.");
    });
}

// Update selected stars
function updateRatingStars() {

    document.querySelectorAll(".rating-star").forEach(button => {

        const rating = Number(button.dataset.rating);

        button.classList.toggle(
            "active",
            rating <= selectedRating
        );

    });
}

// Notification
function showToast(message) {

    toast.textContent = message;

    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}


// Initialize product details from MongoDB API
async function initializeProductDetails() {
    try {
        const response = await fetch(
            "https://shopease-ecommerce-1-2esg.onrender.com/api/products"
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load products");
        }

        const products = Array.isArray(data)
            ? data
            : (data.products || []);

        product = products.find(
            item => String(item._id || item.id) === String(productId)
        ) || null;

        if (product) {
            product.id = String(product._id || product.id);
        }

        renderProduct();

    } catch (error) {
        console.error("Product loading error:", error);

        container.innerHTML = `
            <div>
                <h2>Unable to Load Product</h2>
                <p>Please check your backend server and try again.</p>
                <a href="index.html" class="details-link">
                    Return to Shop →
                </a>
            </div>
        `;
    }
}

initializeProductDetails();

