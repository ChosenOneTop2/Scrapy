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

  if (!form || !emailInput || !passwordInput || !submitBtn) {
    return;
  }

  function showAlert(type, message) {
    alertBox.className = "form-alert is-" + type;
    alertText.textContent = message;
    alertBox.hidden = false;
  }

  function hideAlert() {
    alertBox.hidden = true;
    alertText.textContent = "";
  }

  function setFieldError(input, errorEl, message) {
    input.setAttribute("aria-invalid", "true");
    errorEl.textContent = message;
    errorEl.hidden = false;
  }

  function clearFieldError(input, errorEl) {
    input.removeAttribute("aria-invalid");
    errorEl.textContent = "";
    errorEl.hidden = true;
  }

  function setLoading(loading) {
    submitBtn.disabled = loading;
    submitBtn.textContent = loading ? "Signing in…" : "Sign in";
    form.setAttribute("aria-busy", String(loading));
  }

  function buildUser(account, email) {
    if (account) {
      return {
        first_name: String(account.first_name || "").trim(),
        last_name: String(account.last_name || "").trim(),
        email: String(account.email || email).trim(),
        search_terms: Array.isArray(account.search_terms) ? account.search_terms.map(String) : []
      };
    }
    const parts = Scrapy.nameFromEmail(email).split(" ").filter(Boolean);
    return {
      first_name: parts[0] || "",
      last_name: parts.slice(1).join(" "),
      email,
      search_terms: []
    };
  }

  const params = new URLSearchParams(window.location.search);
  const presetEmail = params.get("email") || "";
  const created = params.get("created") === "1";
  const expired = params.get("expired") === "1";
  const demoHint = params.get("demo") === "1";

  if (presetEmail) {
    emailInput.value = presetEmail;
  }
  if (created && demoHint) {
    showAlert("info", "Your account is saved in this browser. The live Scrapy service is offline, so signing in opens a demo session with sample leads.");
  } else if (created) {
    showAlert("success", "Your account is ready. Sign in to open your dashboard.");
  } else if (expired) {
    showAlert("info", "Your session ended. Sign in again to continue.");
  }

  emailInput.addEventListener("input", () => clearFieldError(emailInput, emailError));
  passwordInput.addEventListener("input", () => clearFieldError(passwordInput, passwordError));

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const showing = passwordInput.type === "text";
      passwordInput.type = showing ? "password" : "text";
      toggleBtn.setAttribute("aria-pressed", String(!showing));
      toggleBtn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
      toggleBtn.textContent = showing ? "Show" : "Hide";
    });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideAlert();

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let firstInvalid = null;

    clearFieldError(emailInput, emailError);
    clearFieldError(passwordInput, passwordError);

    if (!email) {
      setFieldError(emailInput, emailError, "Enter your email address.");
      firstInvalid = firstInvalid || emailInput;
    } else if (!Scrapy.emailLooksValid(email)) {
      setFieldError(emailInput, emailError, "Enter a valid email address, like you@agency.com.");
      firstInvalid = firstInvalid || emailInput;
    }

    if (!password) {
      setFieldError(passwordInput, passwordError, "Enter your password.");
      firstInvalid = firstInvalid || passwordInput;
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    setLoading(true);

    try {
      const payload = await Scrapy.request("/login", {
        method: "POST",
        timeout: demoHint ? 3000 : undefined,
        body: JSON.stringify({ email, password })
      });
      const token = Scrapy.extractToken(payload);

      if (!token) {
        const message =
          (payload && typeof payload.message === "string" && payload.message) ||
          "We couldn’t sign you in. Check your email and password and try again.";
        showAlert("error", message);
        setLoading(false);
        return;
      }

      const user = Scrapy.extractUser(payload, email);
      const saved = Scrapy.Session.findAccount(email);
      if (saved) {
        user.first_name = user.first_name || saved.first_name || "";
        user.last_name = user.last_name || saved.last_name || "";
        if (!user.search_terms.length && Array.isArray(saved.search_terms)) {
          user.search_terms = saved.search_terms.map(String);
        }
      }
      if (!user.first_name && !user.last_name) {
        const derived = buildUser(null, email);
        user.first_name = derived.first_name;
        user.last_name = derived.last_name;
      }

      Scrapy.Session.save(token, user, false);
      window.location.href = "dashboard.html";
    } catch (error) {
      if (error && error.offline) {
        const account = Scrapy.Session.findAccount(email);
        const user = buildUser(account, email);
        const token = "demo-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        Scrapy.Session.save(token, user, true);
        window.location.href = "dashboard.html";
        return;
      }
      showAlert(
        "error",
        (error && error.message) || "We couldn’t sign you in. Check your email and password and try again."
      );
      setLoading(false);
    }
  });
})();
