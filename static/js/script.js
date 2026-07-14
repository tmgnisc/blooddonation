// Shared helper: persist the donor's availability toggle to the server.
// Used by both the dashboard.js and myprofile.js sections below, since
// both pages show/toggle the same underlying User.is_available field.
async function persistAvailability(isAvailable) {
    const response = await fetch("/api/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_available: isAvailable })
    });
    if (!response.ok) {
        throw new Error("Failed to update availability");
    }
    return response.json();
}

//home.js
// Donate / Find buttons on the homepage hero.
// Guarded with existence checks — this file is shared across many pages
// that don't have these elements, and an unguarded querySelector() call
// here used to throw and silently kill every section below it on those
// pages (nothing past this point ever ran except on index.html).
document.addEventListener("DOMContentLoaded", function () {
    const donateBtn = document.querySelector(".donate-btn");
    if (donateBtn) {
        donateBtn.addEventListener("click", function () {
            alert("Thank you for donating blood ");
        });
    }

    const findBtn = document.querySelector(".find-btn");
    if (findBtn) {
        findBtn.addEventListener("click", function () {
            alert("Searching blood donors...");
        });
    }
});


//myrequests.js
document.addEventListener("DOMContentLoaded", function () {
    const buttons = document.querySelectorAll(".tabs button");
    const rows = document.querySelectorAll("tbody tr");

    buttons.forEach(button => {
        button.addEventListener("click", () => {
            buttons.forEach(btn => btn.classList.remove("active"));
            button.classList.add("active");

            const filter = button.innerText.toLowerCase();

            rows.forEach(row => {
                const badge = row.querySelector("td:nth-child(5) .badge");
                if (!badge) return;
                const status = badge.innerText.toLowerCase();

                if (filter === "all" || status === filter) {
                    row.style.display = "";
                } else {
                    row.style.display = "none";
                }
            });
        });
    });
});


//mydonations.js
document.addEventListener("DOMContentLoaded", () => {

    // Sidebar Active Menu
    const menuItems = document.querySelectorAll(".sidebar ul li");
    menuItems.forEach(item => {
        item.addEventListener("click", () => {
            menuItems.forEach(menu => menu.classList.remove("active"));
            item.classList.add("active");
        });
    });

    // Animate Progress Bar up to its server-rendered target width
    const progressBar = document.querySelector(".progress-bar");
    if (progressBar) {
        const target = parseInt(progressBar.style.width) || 0;
        let width = 0;
        progressBar.style.width = "0%";
        const animation = setInterval(() => {
            if (width >= target) {
                clearInterval(animation);
            } else {
                width++;
                progressBar.style.width = width + "%";
            }
        }, 15);
    }

    // Card Hover Effect
    document.querySelectorAll(".card").forEach(card => {
        card.addEventListener("mouseenter", () => {
            card.style.transform = "translateY(-6px)";
            card.style.transition = ".3s";
        });
        card.addEventListener("mouseleave", () => {
            card.style.transform = "translateY(0)";
        });
    });

    // Milestone Hover
    document.querySelectorAll(".milestone").forEach(item => {
        item.addEventListener("mouseenter", () => {
            item.style.transform = "translateX(6px)";
            item.style.transition = ".3s";
        });
        item.addEventListener("mouseleave", () => {
            item.style.transform = "translateX(0px)";
        });
    });

    // Timeline Hover
    document.querySelectorAll(".timeline-item").forEach(item => {
        item.addEventListener("mouseenter", () => {
            item.style.background = "#fafafa";
            item.style.borderRadius = "12px";
            item.style.padding = "10px";
        });
        item.addEventListener("mouseleave", () => {
            item.style.background = "transparent";
            item.style.padding = "0px";
        });
    });

    // Counter Animation
    document.querySelectorAll(".card h2").forEach(counter => {
        let text = counter.innerText;
        if (text.includes("days")) return;

        let target = parseInt(text);
        if (Number.isNaN(target)) return;
        let count = 0;
        counter.innerText = "0";

        const update = () => {
            if (count < target) {
                count++;
                counter.innerText = count;
                setTimeout(update, 120);
            } else {
                counter.innerText = text;
            }
        };
        update();
    });

    // Avatar Click
    const avatar = document.querySelector(".avatar");
    if (avatar) {
        avatar.addEventListener("click", () => alert("Profile Menu"));
    }
});


// donations.js (CRUD for "Log a Donation" on mydonations.html)
document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("donationForm");
    if (!form) return;

    const feedback = document.getElementById("donationFormMessage");
    const idField = document.getElementById("donationId");
    const dateField = document.getElementById("donationDate");
    const hospitalField = document.getElementById("donationHospital");
    const locationField = document.getElementById("donationLocation");
    const notesField = document.getElementById("donationNotes");
    const submitBtn = document.getElementById("donationSubmitBtn");
    const cancelEditBtn = document.getElementById("donationCancelEditBtn");
    const formTitle = document.getElementById("donationFormTitle");

    function resetForm() {
        form.reset();
        idField.value = "";
        submitBtn.textContent = "Log Donation";
        cancelEditBtn.style.display = "none";
        formTitle.textContent = "Log a Donation";
    }

    cancelEditBtn.addEventListener("click", resetForm);

    document.querySelectorAll(".edit-donation-btn").forEach(function (button) {
        button.addEventListener("click", function () {
            idField.value = button.dataset.id;
            dateField.value = button.dataset.date;
            hospitalField.value = button.dataset.hospital;
            locationField.value = button.dataset.location;
            notesField.value = button.dataset.notes;
            submitBtn.textContent = "Update Donation";
            cancelEditBtn.style.display = "inline-block";
            formTitle.textContent = "Edit Donation";
            form.scrollIntoView({ behavior: "smooth", block: "start" });
        });
    });

    document.querySelectorAll(".delete-donation-btn").forEach(function (button) {
        button.addEventListener("click", async function () {
            if (!confirm("Delete this donation record?")) return;

            try {
                const response = await fetch(`/api/donations/${button.dataset.id}`, { method: "DELETE" });
                const result = await response.json();
                if (response.ok) {
                    window.location.reload();
                } else {
                    alert(result.message || "Could not delete donation.");
                }
            } catch (error) {
                console.error(error);
                alert("Cannot connect to the server.");
            }
        });
    });

    form.addEventListener("submit", async function (e) {
        e.preventDefault();

        const data = {
            donation_date: dateField.value,
            hospital_name: hospitalField.value.trim(),
            location: locationField.value.trim(),
            notes: notesField.value.trim()
        };

        if (feedback) {
            feedback.textContent = "";
            feedback.style.color = "";
        }

        const editingId = idField.value;
        const url = editingId ? `/api/donations/${editingId}` : "/api/donations";
        const method = editingId ? "PUT" : "POST";

        try {
            const response = await fetch(url, {
                method: method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data)
            });
            const result = await response.json();

            if (response.ok) {
                window.location.reload();
            } else if (feedback) {
                feedback.style.color = "#d62828";
                feedback.textContent = result.message || "Could not save donation.";
            } else {
                alert(result.message || "Could not save donation.");
            }
        } catch (error) {
            console.error(error);
            if (feedback) {
                feedback.style.color = "#d62828";
                feedback.textContent = "Cannot connect to the server.";
            } else {
                alert("Cannot connect to the server.");
            }
        }
    });
});


//changepassword.js
document.addEventListener("DOMContentLoaded", function () {

    const password = document.getElementById("password");
    const strengthFill = document.getElementById("strength-fill");
    const strengthText = document.getElementById("strength-text");

    if (password && strengthFill && strengthText) {
        password.addEventListener("keyup", function () {
            let value = password.value;
            let strength = 0;

            if (value.length >= 8) strength += 25;
            if (/[A-Z]/.test(value)) strength += 25;
            if (/[0-9]/.test(value)) strength += 25;
            if (/[^A-Za-z0-9]/.test(value)) strength += 25;

            strengthFill.style.width = strength + "%";

            if (strength === 0) {
                strengthFill.style.background = "#ddd";
                strengthText.innerHTML = "Password strength";
            } else if (strength <= 25) {
                strengthFill.style.background = "#ff3b30";
                strengthText.innerHTML = "Weak Password";
            } else if (strength <= 50) {
                strengthFill.style.background = "#ff9500";
                strengthText.innerHTML = "Medium Password";
            } else if (strength <= 75) {
                strengthFill.style.background = "#f4c20d";
                strengthText.innerHTML = "Good Password";
            } else {
                strengthFill.style.background = "#28a745";
                strengthText.innerHTML = "Strong Password";
            }
        });
    }

    // Sidebar Active Menu
    document.querySelectorAll(".sidebar ul li").forEach(item => {
        item.addEventListener("click", function () {
            document.querySelectorAll(".sidebar ul li").forEach(menu => menu.classList.remove("active"));
            this.classList.add("active");
        });
    });

    // Button Hover Animation
    const submitButton = document.querySelector(".password-card button");
    if (submitButton) {
        submitButton.addEventListener("mouseenter", function () {
            submitButton.style.transform = "translateY(-2px)";
        });
        submitButton.addEventListener("mouseleave", function () {
            submitButton.style.transform = "translateY(0px)";
        });
    }

    // Avatar Click
    const avatar = document.querySelector(".avatar");
    if (avatar) {
        avatar.addEventListener("click", function () {
            alert("Profile menu will open here.");
        });
    }

    // Form Validation + Submit
    const form = document.getElementById("changePasswordForm");
    if (form) {
        const feedback = document.getElementById("changePasswordMessage");

        form.addEventListener("submit", async function (e) {
            e.preventDefault();

            const currentPassword = document.getElementById("currentPassword").value;
            const newPassword = document.getElementById("password").value;
            const confirmPassword = document.getElementById("confirmPassword").value;

            if (feedback) {
                feedback.textContent = "";
                feedback.style.color = "";
            }

            if (currentPassword === "" || newPassword === "" || confirmPassword === "") {
                alert("Please fill in all fields.");
                return;
            }
            if (newPassword.length < 8) {
                alert("Password must be at least 8 characters.");
                return;
            }
            if (newPassword !== confirmPassword) {
                alert("Passwords do not match.");
                return;
            }

            try {
                const response = await fetch("/api/change-password", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ currentPassword, newPassword })
                });
                const result = await response.json();

                if (response.ok) {
                    form.reset();
                    if (strengthFill && strengthText) {
                        strengthFill.style.width = "0%";
                        strengthFill.style.background = "#ddd";
                        strengthText.innerHTML = "Password strength";
                    }
                    if (feedback) {
                        feedback.style.color = "#198754";
                        feedback.textContent = result.message || "Password updated successfully!";
                    } else {
                        alert(result.message || "Password updated successfully!");
                    }
                } else if (feedback) {
                    feedback.style.color = "#d62828";
                    feedback.textContent = result.message || "Could not update password.";
                } else {
                    alert(result.message || "Could not update password.");
                }
            } catch (error) {
                console.error(error);
                if (feedback) {
                    feedback.style.color = "#d62828";
                    feedback.textContent = "Cannot connect to the server.";
                } else {
                    alert("Cannot connect to the server.");
                }
            }
        });
    }
});


//dashboard.js
document.addEventListener("DOMContentLoaded", function () {

    const statusBtn = document.getElementById("statusBtn");
    const statusText = document.querySelector(".available");

    if (statusBtn && statusText) {
        statusBtn.addEventListener("click", async function () {
            const goingAvailable = statusText.innerHTML.includes("Unavailable");
            statusBtn.disabled = true;

            try {
                await persistAvailability(goingAvailable);

                if (goingAvailable) {
                    statusText.innerHTML = "● Available";
                    statusText.style.background = "#dff6e8";
                    statusText.style.color = "#198754";
                    statusBtn.innerHTML = "Set Unavailable";
                } else {
                    statusText.innerHTML = "● Unavailable";
                    statusText.style.background = "#fde2e2";
                    statusText.style.color = "#c62828";
                    statusBtn.innerHTML = "Set Available";
                }
            } catch (error) {
                console.error(error);
                alert("Could not update availability. Please try again.");
            } finally {
                statusBtn.disabled = false;
            }
        });
    }

    // Accept a nearby request
    document.querySelectorAll(".accept-btn").forEach(function (button) {
        button.addEventListener("click", async function () {
            const requestId = button.dataset.requestId;
            button.disabled = true;
            button.textContent = "Accepting...";

            try {
                const response = await fetch(`/api/requests/${requestId}/accept`, { method: "POST" });
                const result = await response.json();
                alert(result.message || "Done.");
                if (response.ok) {
                    window.location.reload();
                } else {
                    button.disabled = false;
                    button.textContent = "Accept";
                }
            } catch (error) {
                console.error(error);
                alert("Cannot connect to the server.");
                button.disabled = false;
                button.textContent = "Accept";
            }
        });
    });

    // Sidebar Active Menu
    document.querySelectorAll(".sidebar ul li").forEach(item => {
        item.addEventListener("click", function () {
            document.querySelectorAll(".sidebar ul li").forEach(i => i.classList.remove("active"));
            this.classList.add("active");
        });
    });

    // Card Hover Animation
    document.querySelectorAll(".card").forEach(card => {
        card.addEventListener("mouseenter", () => card.style.transform = "translateY(-5px)");
        card.addEventListener("mouseleave", () => card.style.transform = "translateY(0)");
    });

    // Table Row Hover
    document.querySelectorAll("tbody tr").forEach(row => {
        row.addEventListener("mouseenter", () => row.style.background = "#fafafa");
        row.addEventListener("mouseleave", () => row.style.background = "");
    });

    console.log("Welcome to JeevanConnect Dashboard");
});


//myprofile.js
document.addEventListener("DOMContentLoaded", function () {

    const toggleBtn = document.getElementById("toggleBtn");
    const status = document.getElementById("status");

    if (toggleBtn && status) {
        toggleBtn.addEventListener("click", async function () {
            const goingAvailable = status.innerHTML.includes("Unavailable");
            toggleBtn.disabled = true;

            try {
                await persistAvailability(goingAvailable);

                if (goingAvailable) {
                    status.innerHTML = "● Available";
                    status.style.background = "#dff6e8";
                    status.style.color = "#198754";
                    toggleBtn.innerHTML = "Set Unavailable";
                } else {
                    status.innerHTML = "● Unavailable";
                    status.style.background = "#fde2e2";
                    status.style.color = "#c62828";
                    toggleBtn.innerHTML = "Set Available";
                }
            } catch (error) {
                console.error(error);
                alert("Could not update availability. Please try again.");
            } finally {
                toggleBtn.disabled = false;
            }
        });
    }

    const uploadBtn = document.querySelector(".upload-btn");
    if (uploadBtn) {
        uploadBtn.addEventListener("click", function () {
            const input = document.createElement("input");
            input.type = "file";
            input.accept = "image/*";
            input.click();
            input.onchange = function () {
                if (input.files.length > 0) {
                    alert("Photo selected: " + input.files[0].name);
                }
            };
        });
    }

    const form = document.getElementById("profileForm");
    if (form) {
        const feedback = document.getElementById("profileFormMessage");

        form.addEventListener("submit", async function (e) {
            e.preventDefault();

            const data = {
                name: document.getElementById("profileName").value.trim(),
                phone: document.getElementById("profilePhone").value.trim(),
                email: document.getElementById("profileEmail").value.trim(),
                age: document.getElementById("profileAge").value,
                blood_group: document.getElementById("profileBloodGroup").value,
                address: document.getElementById("profileAddress").value.trim()
            };

            if (feedback) {
                feedback.textContent = "";
                feedback.style.color = "";
            }

            try {
                const response = await fetch("/api/profile", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(data)
                });
                const result = await response.json();

                if (response.ok) {
                    if (feedback) {
                        feedback.style.color = "#198754";
                        feedback.textContent = result.message || "Saved.";
                    }
                    setTimeout(() => window.location.reload(), 600);
                } else if (feedback) {
                    feedback.style.color = "#d62828";
                    feedback.textContent = result.message || "Could not save changes.";
                } else {
                    alert(result.message || "Could not save changes.");
                }
            } catch (error) {
                console.error(error);
                if (feedback) {
                    feedback.style.color = "#d62828";
                    feedback.textContent = "Cannot connect to the server.";
                } else {
                    alert("Cannot connect to the server.");
                }
            }
        });

        const cancelBtn = document.querySelector(".form-card .cancel-btn");
        if (cancelBtn) {
            cancelBtn.addEventListener("click", function () {
                if (confirm("Discard unsaved changes?")) {
                    form.reset();
                }
            });
        }
    }

    // Sidebar Active Menu
    document.querySelectorAll(".sidebar ul li").forEach(item => {
        item.addEventListener("click", function () {
            document.querySelectorAll(".sidebar ul li").forEach(i => i.classList.remove("active"));
            this.classList.add("active");
        });
    });

    // Input Focus Effect
    document.querySelectorAll("input, select").forEach(input => {
        input.addEventListener("focus", function () { this.style.borderColor = "#c62828"; });
        input.addEventListener("blur", function () { this.style.borderColor = "#ddd"; });
    });

    console.log("My Profile Loaded");
});


// registration.js
document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("registerForm");
    if (!form) return;

    form.addEventListener("submit", async function (e) {
        e.preventDefault();

        const data = {
            name: document.getElementById("name").value.trim(),
            email: document.getElementById("email").value.trim(),
            phone: document.getElementById("phone").value.trim(),
            password: document.getElementById("password").value,
            blood_group: document.getElementById("blood_group").value,
            age: document.getElementById("age").value,
            address: document.getElementById("address").value.trim()
        };

        if (!data.name || !data.email || !data.phone ||
            !data.password || !data.blood_group || !data.age || !data.address) {
            alert("Please fill all fields.");
            return;
        }

        if (data.age < 18) {
            alert("You must be at least 18 years old.");
            return;
        }

        try {
            const response = await fetch("/api/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                alert("Registration Successful!");
                form.reset();
                window.location.href = "dashboard.html";
            } else {
                alert(result.message || "Registration Failed.");
            }
        } catch (error) {
            console.error(error);
            alert("Cannot connect to the server.");
        }
    });
});


// requestBlood.js
document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("bloodRequestForm");
    if (!form) return;

    const feedback = document.getElementById("requestFormMessage");

    form.addEventListener("submit", async function (e) {
        e.preventDefault();

        const data = {
            requesterName: document.getElementById("requesterName").value.trim(),
            requesterEmail: document.getElementById("requesterEmail").value.trim(),
            patientName: document.getElementById("patientName").value.trim(),
            bloodGroup: document.getElementById("bloodGroup").value,
            location: document.getElementById("location").value.trim(),
            contactNumber: document.getElementById("contactNumber").value.trim(),
            urgencyLevel: document.getElementById("urgencyLevel").value,
            message: document.getElementById("message").value.trim()
        };

        if (feedback) {
            feedback.textContent = "";
            feedback.style.color = "";
        }

        try {
            const response = await fetch("/api/requests", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                if (feedback) {
                    feedback.style.color = "#198754";
                    feedback.textContent = result.message || "Request submitted successfully.";
                } else {
                    alert(result.message || "Request submitted successfully.");
                }
                form.reset();
            } else if (feedback) {
                feedback.style.color = "#d62828";
                feedback.textContent = result.message || "Could not submit your request.";
            } else {
                alert(result.message || "Could not submit your request.");
            }
        } catch (error) {
            console.error(error);
            if (feedback) {
                feedback.style.color = "#d62828";
                feedback.textContent = "Cannot connect to the server.";
            } else {
                alert("Cannot connect to the server.");
            }
        }
    });
});
