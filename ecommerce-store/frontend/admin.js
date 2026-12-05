

"use strict";

// API URLs

const ORDER_API = "https://shopease-ecommerce-1-2esg.onrender.com/api/orders";
const PRODUCT_API = "https://shopease-ecommerce-1-2esg.onrender.com/api/products";

// HTML elements
const ordersContainer = document.getElementById("admin-orders");
const messageBox = document.getElementById("admin-message");
const refreshButton = document.getElementById("refresh-orders");
let adminProductsCache = [];

const addProductForm = document.getElementById("add-product-form");
const productsContainer = document.getElementById("admin-products");
const refreshProductsButton = document.getElementById("refresh-products");

// Get login token
function getToken() {
    return (
        localStorage.getItem("shopease_token") ||
        sessionStorage.getItem("shopease_token")
    );
}

// Show messages
function showMessage(message, success = false) {
    messageBox.textContent = message;
    messageBox.style.color = success ? "green" : "red";
}

// Escape HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// ------------------------------
// ADMIN ORDER MANAGEMENT
// ------------------------------

async function loadAdminOrders() {
    const token = getToken();

    if (!token) {
        showMessage("Please login as admin first.");
        ordersContainer.innerHTML = "";
        return;
    }

    try {
        ordersContainer.innerHTML =
            "<tr><td colspan='6'>Loading orders...</td></tr>";

        const response = await fetch(ORDER_API, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load orders.");
        }

        const orders = data.orders || [];

        if (orders.length === 0) {
            ordersContainer.innerHTML =
                "<tr><td colspan='6'>No orders found.</td></tr>";
            return;
        }

        ordersContainer.innerHTML = orders.map(order => `
            <tr>
                <td>${escapeHTML(order._id)}</td>
                <td>${escapeHTML(order.user?.name || "Customer")}</td>
                <td>₹${escapeHTML(order.totalAmount)}</td>
                <td>${escapeHTML(order.paymentMethod || "COD")}</td>
                <td>${escapeHTML(order.orderStatus)}</td>
                <td>
                    <select id="status-${escapeHTML(order._id)}">
                        ${["Pending", "Processing", "Shipped", "Delivered", "Cancelled"]
                            .map(status => `
                                <option value="${status}"
                                    ${order.orderStatus === status ? "selected" : ""}>
                                    ${status}
                                </option>
                            `).join("")}
                    </select>
                    <button
    type="button"
    onclick="updateOrderStatus('${escapeHTML(order._id)}')">
    Update
</button>




        

                    
                </td>
            </tr>
        `).join("");

        showMessage("Orders loaded successfully.", true);

    } catch (error) {
        ordersContainer.innerHTML = "";
        showMessage(error.message);
    }
}

// Update order status
async function updateOrderStatus(orderId) {
    const token = getToken();
    const statusSelect = document.getElementById(`status-${orderId}`);

    if (!token || !statusSelect) {
        showMessage("Please login as admin first.");
        return;
    }

    try {
        const response = await fetch(`${ORDER_API}/${encodeURIComponent(orderId)}/status`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                orderStatus: statusSelect.value
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Status update failed.");
        }

        showMessage("Order status updated successfully!", true);
        await loadAdminOrders();

    } catch (error) {
        showMessage(error.message);
    }
}

refreshButton.addEventListener("click", loadAdminOrders);

// ------------------------------
// ADD NEW PRODUCT
// ------------------------------

addProductForm.addEventListener("submit", async event => {
    event.preventDefault();

    const token = getToken();

    if (!token) {
        showMessage("Please login as admin first.");
        return;
    }

    const productData = {
        name: document.getElementById("product-name").value.trim(),
        category: document.getElementById("product-category").value.trim(),
        price: Number(document.getElementById("product-price").value),
        rating: Number(document.getElementById("product-rating").value || 0),
        tag: document.getElementById("product-tag").value.trim(),
        image: document.getElementById("product-image").value.trim(),
        description: document.getElementById("product-description").value.trim(),
        stock: Number(document.getElementById("product-stock").value)
    };
    

    try {
        const response = await fetch(PRODUCT_API, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(productData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Product could not be added.");
        }

        showMessage("Product added successfully!", true);
        addProductForm.reset();

        await loadAdminProducts();

    } catch (error) {
        showMessage(error.message);
    }
});

// ------------------------------
// LOAD AND DISPLAY PRODUCTS
// ------------------------------

async function loadAdminProducts() {
    try {
        productsContainer.textContent = "Loading products...";

        const response = await fetch(PRODUCT_API);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load products.");
        }

        const products = Array.isArray(data)
            ? data
            : (data.products || []);
            adminProductsCache = products;

        if (products.length === 0) {
            productsContainer.textContent = "No products found.";
            return;
        }

productsContainer.innerHTML = products.map(product => {
    const productId = product._id || product.id;

    return `
        <div class="admin-product-card">
            <h3>${escapeHTML(product.name)}</h3>

            <p>Category: ${escapeHTML(product.category)}</p>
            <p>Price: ₹${escapeHTML(product.price)}</p>
            <p>Stock: ${escapeHTML(product.stock)}</p>

            <button
                type="button"
                class="edit-product-btn"
                data-product-id="${escapeHTML(productId)}">
                Edit Product
            </button>

            <button
                type="button"
                class="delete-product-btn"
                data-product-id="${escapeHTML(productId)}">
                Delete Product
            </button>
        </div>
    `;
}).join("");



    } catch (error) {
        productsContainer.textContent = error.message;
    }
}

// ------------------------------
// DELETE PRODUCT
// ------------------------------

productsContainer.addEventListener("click", async event => {
    const button = event.target.closest(".delete-product-btn");

    if (!button) return;

    const productId = button.dataset.productId;

    const confirmed = confirm(
        "Are you sure you want to delete this product?"
    );

    if (!confirmed) return;

    const token = getToken();

    if (!token) {
        showMessage("Please login as admin first.");
        return;
    }

    try {
        button.disabled = true;

        const response = await fetch(
            `${PRODUCT_API}/${encodeURIComponent(productId)}`,
            {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Product deletion failed.");
        }

        showMessage("Product deleted successfully!", true);

        await loadAdminProducts();

    } catch (error) {
        button.disabled = false;
        showMessage(error.message);
    }
});

// Refresh products
refreshProductsButton.addEventListener("click", loadAdminProducts);

// ------------------------------
// INITIALIZE DASHBOARD
// ------------------------------

loadAdminOrders();
loadAdminProducts();


// ------------------------------
// EDIT PRODUCT
// ------------------------------

const editProductSection = document.getElementById("edit-product-section");
const editProductForm = document.getElementById("edit-product-form");

const editFields = {
    id: document.getElementById("edit-product-id"),
    name: document.getElementById("edit-product-name"),
    category: document.getElementById("edit-product-category"),
    price: document.getElementById("edit-product-price"),
    rating: document.getElementById("edit-product-rating"),
    tag: document.getElementById("edit-product-tag"),
    image: document.getElementById("edit-product-image"),
    description: document.getElementById("edit-product-description"),
    stock: document.getElementById("edit-product-stock")
};

// Open edit form
productsContainer.addEventListener("click", event => {
    const button = event.target.closest(".edit-product-btn");

    if (!button) return;

    const productId = button.dataset.productId;

    const product = adminProductsCache.find(
        item => String(item._id || item.id) === String(productId)
    );

    if (!product) {
        showMessage("Product not found.");
        return;
    }

    editFields.id.value = productId;
    editFields.name.value = product.name || "";
    editFields.category.value = product.category || "";
    editFields.price.value = product.price ?? 0;
    editFields.rating.value = product.rating ?? 0;
    editFields.tag.value = product.tag || "";
    editFields.image.value = product.image || "";
    editFields.description.value = product.description || "";
    editFields.stock.value = product.stock ?? 0;

    editProductSection.hidden = false;

    editProductSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});

// Cancel editing
document.getElementById("cancel-edit-product").addEventListener("click", () => {
    editProductForm.reset();
    editProductSection.hidden = true;
});

// Save product changes
editProductForm.addEventListener("submit", async event => {
    event.preventDefault();

    const token = getToken();

    if (!token) {
        showMessage("Please login as admin first.");
        return;
    }

    const productId = editFields.id.value;

    const updatedProduct = {
        name: editFields.name.value.trim(),
        category: editFields.category.value.trim(),
        price: Number(editFields.price.value),
        rating: Number(editFields.rating.value),
        tag: editFields.tag.value.trim(),
        image: editFields.image.value.trim(),
        description: editFields.description.value.trim(),
        stock: Number(editFields.stock.value)
    };

    try {
        const response = await fetch(
            `${PRODUCT_API}/${encodeURIComponent(productId)}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(updatedProduct)
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Product update failed.");
        }

        showMessage("Product updated successfully!", true);

        editProductForm.reset();
        editProductSection.hidden = true;

        await loadAdminProducts();

    } catch (error) {
        showMessage(error.message);
    }
});
