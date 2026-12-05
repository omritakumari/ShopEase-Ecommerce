
"use strict";

// SHOW / HIDE PASSWORD
document.querySelectorAll(".toggle-password").forEach(button => {
    button.addEventListener("click", () => {
        const input = document.getElementById(button.dataset.target);

        if (!input) return;

        const isHidden = input.type === "password";
        input.type = isHidden ? "text" : "password";
        button.textContent = isHidden ? "Hide" : "Show";
    });
});


// MESSAGE HELPER
function showMessage(element, text, type = "success") {
    if (!element) return;

    element.textContent = text;
    element.style.color =
        type === "error" ? "#dc2626" : "#15803d";
}


// GET REGISTERED USERS
function getUsers() {
    try {
        return JSON.parse(localStorage.getItem("shopease_users")) || [];
    } catch {
        return [];
    }
}


// REGISTRATION

 // REGISTRATION WITH BACKEND
const registerForm = document.getElementById("register-form");

if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const name = document.getElementById("register-name").value.trim();
        const email = document.getElementById("register-email").value.trim().toLowerCase();
        const password = document.getElementById("register-password").value;
        const confirmPassword = document.getElementById("confirm-password").value;
        const terms = document.getElementById("terms").checked;
        const message = document.getElementById("register-message");

        if (name.length < 2) {
            showMessage(message, "Please enter your full name.", "error");
            return;
        }

        if (password.length < 8) {
            showMessage(message, "Password must contain at least 8 characters.", "error");
            return;
        }

        if (password !== confirmPassword) {
            showMessage(message, "Passwords do not match.", "error");
            return;
        }

        if (!terms) {
            showMessage(message, "Please accept Terms and Conditions.", "error");
            return;
        }

        try {
            showMessage(message, "Creating your account...");

            const response = await fetch("http://localhost:5001/api/auth/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ name, email, password })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Registration failed");
            }

            showMessage(message, "Account created successfully! Please login.");

            registerForm.reset();

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1200);

        } catch (error) {
            showMessage(message, error.message, "error");
        }
    });
}


// LOGIN WITH BACKEND
const loginForm = document.getElementById("login-form");

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.getElementById("login-email").value.trim().toLowerCase();
        const password = document.getElementById("login-password").value;
        const rememberMe = document.getElementById("remember-me").checked;
        const message = document.getElementById("login-message");

        if (!email || !password) {
            showMessage(message, "Please fill in all fields.", "error");
            return;
        }

        try {
            showMessage(message, "Logging in...");

            const response = await fetch("http://localhost:5001/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Login failed");
            }

            const loginData = {
                name: data.user.name,
                email: data.user.email,
                role: data.user.role
            };

            // Clear previous login data
            localStorage.removeItem("shopease_loggedInUser");
            sessionStorage.removeItem("shopease_loggedInUser");
            localStorage.removeItem("shopease_token");
            sessionStorage.removeItem("shopease_token");

            // Save login data and JWT token
            const storage = rememberMe ? localStorage : sessionStorage;

            storage.setItem("shopease_loggedInUser", JSON.stringify(loginData));
            storage.setItem("shopease_token", data.token);

            showMessage(message, "Login successful! Redirecting...");

            setTimeout(() => {
                window.location.href = "index.html";
            }, 1000);

        } catch (error) {
            showMessage(message, error.message, "error");
        }
    });
}



// FORGOT PASSWORD
const forgotPassword = document.getElementById("forgot-password");

if (forgotPassword) {
    forgotPassword.addEventListener("click", event => {
        event.preventDefault();
        alert("Password recovery will be added later.");
    });
}

// UPDATE HEADER AFTER LOGIN

// UPDATE HEADER AFTER LOGIN
const authActions = document.querySelector(".auth-actions");

if (authActions) {

    const loggedInUser =
        JSON.parse(localStorage.getItem("shopease_loggedInUser") || "null") ||
        JSON.parse(sessionStorage.getItem("shopease_loggedInUser") || "null");

    if (loggedInUser) {

        authActions.innerHTML = `
            <a href="account.html" class="login-link">
                My Account
            </a>

            <button type="button" id="logout-btn" class="signup-btn">
                Logout
            </button>
        `;

        document.getElementById("logout-btn").addEventListener("click", () => {

            localStorage.removeItem("shopease_loggedInUser");
            sessionStorage.removeItem("shopease_loggedInUser");

            window.location.href = "index.html";
        });
    }
}
