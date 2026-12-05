
"use strict";

const profileForm = document.getElementById("profile-form");
const profileMessage = document.getElementById("profile-message");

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

const currentUser = getCurrentUser();

if (currentUser && currentUser.email) {
    const profileKey =
        `shopease-profile-${currentUser.email.toLowerCase()}`;

    let profile = {};

    try {
        profile = JSON.parse(localStorage.getItem(profileKey)) || {};
    } catch {
        profile = {};
    }

    document.getElementById("profile-name").value =
        profile.name || currentUser.name || "";

    document.getElementById("profile-phone").value =
        profile.phone || "";

    document.getElementById("profile-address").value =
        profile.address || "";
}

profileForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const user = getCurrentUser();

    if (!user || !user.email) {
        window.location.href = "login.html";
        return;
    }

    const name = document.getElementById("profile-name").value.trim();
    const phone = document.getElementById("profile-phone").value.trim();
    const address = document.getElementById("profile-address").value.trim();

    if (!name || !/^[0-9]{10}$/.test(phone) || !address) {
        profileMessage.textContent =
            "Please enter a valid name, 10-digit phone number and address.";
        profileMessage.style.color = "#dc2626";
        return;
    }

    const profile = {
        name,
        phone,
        address
    };

    const email = user.email.toLowerCase();
    const profileKey = `shopease-profile-${email}`;

    localStorage.setItem(profileKey, JSON.stringify(profile));

    // Update the logged-in user's name
    user.name = name;

    if (localStorage.getItem("shopease_loggedInUser")) {
        localStorage.setItem(
            "shopease_loggedInUser",
            JSON.stringify(user)
        );
    } else {
        sessionStorage.setItem(
            "shopease_loggedInUser",
            JSON.stringify(user)
        );
    }

    // Update the saved user's name without changing the password
    try {
        const users = JSON.parse(
            localStorage.getItem("shopease_users") || "[]"
        );

        const savedUser = users.find(
            item => item.email.toLowerCase() === email
        );

        if (savedUser) {
            savedUser.name = name;
            localStorage.setItem("shopease_users", JSON.stringify(users));
        }
    } catch (error) {
        console.error("Unable to update saved user name:", error);
    }

    profileMessage.textContent = "Profile saved successfully!";
    profileMessage.style.color = "#16834a";

    const accountName = document.getElementById("user-name");

    if (accountName) {
        accountName.textContent = name;
    }
});
