// Adds a show/hide eye icon to every password input on the page.
// Wraps the input in .password-field (if not already wrapped) and
// toggles its type between "password" and "text" on click.
document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll('input[type="password"]').forEach(function (input) {
        let wrapper = input.parentElement;
        if (!wrapper.classList.contains("password-field")) {
            wrapper = document.createElement("div");
            wrapper.className = "password-field";
            input.parentNode.insertBefore(wrapper, input);
            wrapper.appendChild(input);
        }

        const icon = document.createElement("i");
        icon.className = "fa-solid fa-eye password-toggle";
        icon.setAttribute("role", "button");
        icon.setAttribute("aria-label", "Show password");
        wrapper.appendChild(icon);

        icon.addEventListener("click", function () {
            const isHidden = input.type === "password";
            input.type = isHidden ? "text" : "password";
            icon.classList.toggle("fa-eye", !isHidden);
            icon.classList.toggle("fa-eye-slash", isHidden);
            icon.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
        });
    });
});
