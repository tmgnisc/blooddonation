// Mobile hamburger toggle for the public site nav (.nav-links / .auth-buttons)
document.addEventListener("DOMContentLoaded", function () {
  const nav = document.querySelector(".nav");
  const toggle = document.querySelector(".menu-toggle");

  if (!nav || !toggle) return;

  toggle.addEventListener("click", function () {
    const isOpen = nav.classList.toggle("menu-open");
    toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    toggle.innerHTML = isOpen
      ? '<i class="fa-solid fa-xmark"></i>'
      : '<i class="fa-solid fa-bars"></i>';
  });

  nav.querySelectorAll(".nav-links a").forEach(function (link) {
    link.addEventListener("click", function () {
      nav.classList.remove("menu-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
    });
  });
});

// Mobile off-canvas sidebar for app/dashboard pages
document.addEventListener("DOMContentLoaded", function () {
  const sidebar = document.querySelector(".sidebar");
  const sidebarToggle = document.querySelector(".sidebar-toggle");
  const backdrop = document.querySelector(".sidebar-backdrop");

  if (!sidebar || !sidebarToggle || !backdrop) return;

  function closeSidebar() {
    sidebar.classList.remove("open");
    backdrop.classList.remove("show");
    sidebarToggle.setAttribute("aria-expanded", "false");
  }

  function openSidebar() {
    sidebar.classList.add("open");
    backdrop.classList.add("show");
    sidebarToggle.setAttribute("aria-expanded", "true");
  }

  sidebarToggle.addEventListener("click", function () {
    if (sidebar.classList.contains("open")) {
      closeSidebar();
    } else {
      openSidebar();
    }
  });

  backdrop.addEventListener("click", closeSidebar);

  sidebar.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", closeSidebar);
  });
});

// Public-nav logout (shown in place of Login/Register once signed in)
document.addEventListener("DOMContentLoaded", function () {
  const navLogoutBtn = document.getElementById("navLogoutBtn");
  if (!navLogoutBtn) return;

  navLogoutBtn.addEventListener("click", function (e) {
    e.preventDefault();
    if (!confirm("Are you sure you want to logout?")) return;

    // Visiting logout.html clears the server-side session too (see
    // routes/pages.py:logout_page).
    window.location.href = "logout.html";
  });
});
