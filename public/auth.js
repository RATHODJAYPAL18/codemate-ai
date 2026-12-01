
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const authMessage = document.getElementById("authMessage");

function showMessage(message, type) {
    authMessage.textContent = message;
    authMessage.className = type;
}

async function submitAuth(form, endpoint, payload, redirect) {

    const button = form.querySelector("button");
    const originalText = button.textContent;

    if (button.disabled) return;

    button.disabled = true;
    button.textContent = "Processing...";

    try {

        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(20000)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Request failed.");
        }

        showMessage(data.message, "success");

        window.location.replace(redirect);

    } catch (error) {

        showMessage(
            error.name === "TimeoutError"
                ? "Request timed out. Please try again."
                : error.message,
            "error"
        );

    } finally {

        button.disabled = false;
        button.textContent = originalText;

    }
}

if (registerForm) {

    registerForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword =
            document.getElementById("confirmPassword").value;

        if (password !== confirmPassword) {
            showMessage("Passwords do not match.", "error");
            return;
        }

        await submitAuth(
            registerForm,
            "/api/auth/register",
            { name, email, password },
            "/login.html"
        );
    });
}

if (loginForm) {

    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        await submitAuth(
            loginForm,
            "/api/auth/login",
            { email, password },
            "/"
        );
    });
}

