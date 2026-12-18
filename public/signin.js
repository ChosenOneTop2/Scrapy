(function () {
  "use strict";

  const form = document.getElementById("signinForm");
  const emailInput = document.getElementById("loginEmail");
  const passwordInput = document.getElementById("loginPassword");
  const emailError = document.getElementById("loginEmailError");
  const passwordError = document.getElementById("loginPasswordError");
  const alertBox = document.getElementById("formAlert");
  const alertText = document.getElementById("formAlertText");
  const submitBtn = document.getElementById("signinSubmit");
  const toggleBtn = document.getElementById("togglePassword");

  if (!form || !emailInput || !passwordInput || !submitBtn || !window.Scrapy) return;

  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  let busy = false;

  function setAlert(type, message) {
    alertBox.className = "form-alert is-" + type;
    alertText.textContent = message;
    alertBox.hidden = false;
  }

  function hideAlert() {
    alertBox.hidden = true;
    alertText.textContent = "";
  }

  function setFieldError(input, errorEl, message) {
    if (message) {
      input.setAttribute("aria-invalid", "true");
      errorEl.textContent = message;
    } else {
      input.removeAttribute("aria-invalid");
      errorEl.textContent = "";
    }
  }

  function validate() {
    const errors = {};
    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    if (!email) {
      errors.email = "Enter your email address.";
    } else if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
      errors.email = "Enter a valid email address, like you@company.com.";
    }
    if (!password) {
      errors.password = "Enter your password.";
    }
    return errors;
  }

  function applyErrors(errors) {
    setFieldError(emailInput, emailError, errors.email || "");
    setFieldError(passwordInput, passwordError, errors.password || "");
    if (errors.email) {
      emailInput.focus();
    } else if (errors.password) {
      passwordInput.focus();
    }
  }

  function setBusy(value) {
    busy = value;
    submitBtn.disabled = value;
    submitBtn.textContent = value ? "Signing in\u2026" : "Sign in";
  }

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const showing = passwordInput.type === "text";
      passwordInput.type = showing ? "password" : "text";
      toggleBtn.textContent = showing ? "Show" : "Hide";
      toggleBtn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
      toggleBtn.setAttribute("aria-pressed", String(!showing));
      passwordInput.focus();
    });
  }

  [emailInput, passwordInput].forEach((input) => {
    input.addEventListener("input", () => {
      const errorEl = input === emailInput ? emailError : passwordError;
      setFieldError(input, errorEl, "");
      hideAlert();
    });
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get("expired") === "1") {
    setAlert("info", "Your session ended. Sign in again to continue.");
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  } else if (params.get("signedout") === "1") {
    setAlert("info", "You have been signed out.");
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy) return;
    hideAlert();
    const errors = validate();
    applyErrors(errors);
    if (Object.keys(errors).length) return;

    setBusy(true);
    try {
      const data = await window.Scrapy.login(emailInput.value.trim(), passwordInput.value);
      const user = data.user || {};
      submitBtn.textContent = "Signed in, opening your desk\u2026";
      const target = user.role === "company" ? "dashboard.html?view=company" : "dashboard.html";
      window.location.assign(target);
    } catch (error) {
      setBusy(false);
      if (error && error.field === "email" && error.message) {
        setFieldError(emailInput, emailError, error.message);
        emailInput.focus();
      } else if (error && error.field === "password" && error.message) {
        setFieldError(passwordInput, passwordError, error.message);
        passwordInput.focus();
      } else {
        setAlert("error", (error && error.message) || "Sign in did not complete. Try again.");
      }
    }
  });
})();
