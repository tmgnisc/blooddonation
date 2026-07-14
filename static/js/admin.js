document.addEventListener("DOMContentLoaded", function () {

    // Logout
    const logoutBtn = document.getElementById("adminLogoutBtn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", async function (e) {
            e.preventDefault();
            if (!confirm("Are you sure you want to logout?")) return;

            try {
                await fetch("/api/admin/logout", { method: "POST" });
            } catch (error) {
                console.error(error);
            }
            window.location.href = "login.html";
        });
    }

    // Assign donor to a request
    document.querySelectorAll(".assign-btn").forEach(function (button) {
        button.addEventListener("click", async function () {
            const requestId = button.dataset.requestId;
            const select = document.querySelector(`.donor-select[data-request-id="${requestId}"]`);
            const donorId = select ? select.value : "";

            if (!donorId) {
                alert("Please select a donor first.");
                return;
            }

            button.disabled = true;
            button.textContent = "Assigning...";

            try {
                const response = await fetch(`/api/admin/requests/${requestId}/assign`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ donor_id: Number(donorId) })
                });
                const result = await response.json();
                alert(result.message || "Done.");
                if (response.ok) {
                    window.location.reload();
                } else {
                    button.disabled = false;
                    button.textContent = "Assign & Notify";
                }
            } catch (error) {
                console.error(error);
                alert("Cannot connect to the server.");
                button.disabled = false;
                button.textContent = "Assign & Notify";
            }
        });
    });

    // Mark completed / cancelled
    document.querySelectorAll(".status-btn").forEach(function (button) {
        button.addEventListener("click", async function () {
            const requestId = button.dataset.requestId;
            const status = button.dataset.status;

            try {
                const response = await fetch(`/api/admin/requests/${requestId}/status`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ status })
                });
                const result = await response.json();
                if (response.ok) {
                    window.location.reload();
                } else {
                    alert(result.message || "Could not update status.");
                }
            } catch (error) {
                console.error(error);
                alert("Cannot connect to the server.");
            }
        });
    });

});
