(function () {
  "use strict";

  const MAX_TERMS = 4;
  const MIN_TERMS = 3;
  let termsOffline = false;

  const form = document.getElementById("signupForm");
  const firstNameInput = document.getElementById("firstName");
  const lastNameInput = document.getElementById("lastName");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const submitBtn = document.getElementById("signupSubmit");
  const alertBox = document.getElementById("formAlert");
  const alertText = document.getElementById("formAlertText");
  const termsContainer = document.getElementById("searchTermsContainer");
  const termsState = document.getElementById("termsState");
  const termsNote = document.getElementById("termsNote");
  const termsError = document.getElementById("termsError");
  const termsCount = document.getElementById("termsCount");

  if (!form || !termsContainer) {
    return;
  }

  const fields = [
    { input: firstNameInput, error: document.getElementById("firstNameError") },
    { input: lastNameInput, error: document.getElementById("lastNameError") },
    { input: emailInput, error: document.getElementById("emailError") },
    { input: passwordInput, error: document.getElementById("passwordError") }
  ];

  function showAlert(type, message) {
    alertBox.className = "form-alert is-" + type;
    alertText.textContent = message;
    alertBox.hidden = false;
  }

  function hideAlert() {
    alertBox.hidden = true;
    alertText.textContent = "";
  }

  function setError(input, errorEl, message) {
    input.setAttribute("aria-invalid", "true");
    errorEl.textContent = message;
    errorEl.hidden = false;
  }

  function clearError(input, errorEl) {
    input.removeAttribute("aria-invalid");
    errorEl.textContent = "";
    errorEl.hidden = true;
  }

  function clearTermsError() {
    termsError.textContent = "";
    termsError.hidden = true;
  }

  function setTermsError(message) {
    termsError.textContent = message;
    termsError.hidden = false;
  }

  function setLoading(loading) {
    submitBtn.disabled = loading;
    submitBtn.textContent = loading ? "Creating account…" : "Create account";
    form.setAttribute("aria-busy", String(loading));
  }

  function selectedTerms() {
    return Array.from(termsContainer.querySelectorAll("input[name='search_terms']:checked")).map(
      (input) => input.value
    );
  }

  function updateSelection() {
    const inputs = Array.from(termsContainer.querySelectorAll("input[name='search_terms']"));
    const count = inputs.filter((input) => input.checked).length;

    inputs.forEach((input) => {
      input.disabled = !input.checked && count >= MAX_TERMS;
    });

    termsCount.textContent = count + " of " + MAX_TERMS + " chosen";
    if (count >= MIN_TERMS) {
      clearTermsError();
    }
  }

  function renderTerms(names, noteText) {
    termsContainer.textContent = "";
    termsState.hidden = true;
    termsContainer.hidden = false;

    names.forEach((name) => {
      const label = document.createElement("label");
      label.className = "term-chip";

      const input = document.createElement("input");
      input.type = "checkbox";
      input.name = "search_terms";
      input.value = name;

      const box = document.createElement("span");
      box.innerHTML =
        '<svg class="chip-check" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.5"/></svg>';
      box.appendChild(document.createTextNode(name));

      label.appendChild(input);
      label.appendChild(box);
      termsContainer.appendChild(label);
    });

    if (noteText) {
      termsNote.textContent = noteText;
      termsNote.hidden = false;
    } else {
      termsNote.hidden = true;
    }

    termsContainer.addEventListener("change", (event) => {
      if (event.target && event.target.name === "search_terms") {
        updateSelection();
      }
    });

    updateSelection();
  }

  async function loadTerms() {
    try {
      const payload = await Scrapy.request("/categories", { timeout: 6000 });
      const names = Scrapy.extractTerms(payload);
      if (names.length) {
        renderTerms(names, "");
      } else {
        renderTerms(Scrapy.FALLBACK_TERMS, "No categories came back from the service, so common categories are shown instead.");
      }
    } catch (error) {
      termsOffline = true;
      renderTerms(
        Scrapy.FALLBACK_TERMS,
        "The live service isn’t responding, so common categories are shown instead. You can still create an account in this browser."
      );
    }
  }

  fields.forEach((field) => {
    if (!field.input || !field.error) {
      return;
    }
    field.input.addEventListener("input", () => clearError(field.input, field.error));
  });

  loadTerms();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideAlert();

    const firstName = firstNameInput.value.trim();
    const lastName = lastNameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const terms = selectedTerms();
    let firstInvalid = null;

    fields.forEach((field) => clearError(field.input, field.error));
    clearTermsError();

    if (!firstName) {
      setError(firstNameInput, fields[0].error, "Enter your first name.");
      firstInvalid = firstInvalid || firstNameInput;
    }
    if (!lastName) {
      setError(lastNameInput, fields[1].error, "Enter your last name.");
      firstInvalid = firstInvalid || lastNameInput;
    }
    if (!email) {
      setError(emailInput, fields[2].error, "Enter your email address.");
      firstInvalid = firstInvalid || emailInput;
    } else if (!Scrapy.emailLooksValid(email)) {
      setError(emailInput, fields[2].error, "Enter a valid email address, like you@agency.com.");
      firstInvalid = firstInvalid || emailInput;
    }
    if (password.length < 8) {
      setError(passwordInput, fields[3].error, "Use at least 8 characters.");
      firstInvalid = firstInvalid || passwordInput;
    }
    if (terms.length < MIN_TERMS) {
      setTermsError("Choose at least 3 search terms. You have chosen " + terms.length + ".");
      if (!firstInvalid) {
        const firstBox = termsContainer.querySelector("input[name='search_terms']");
        firstInvalid = firstBox || firstNameInput;
      }
    } else if (terms.length > MAX_TERMS) {
      setTermsError("Choose no more than 4 search terms.");
      if (!firstInvalid) {
        firstInvalid = termsContainer.querySelector("input[name='search_terms']");
      }
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const profile = {
      first_name: firstName,
      last_name: lastName,
      email,
      search_terms: terms
    };

    setLoading(true);

    try {
      const payload = await Scrapy.request("/register", {
        method: "POST",
        timeout: termsOffline ? 3000 : undefined,
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          email,
          password,
          search_terms: terms
        })
      });

      Scrapy.Session.saveAccount(profile);
      const token = Scrapy.extractToken(payload);

      if (token) {
        const user = Scrapy.extractUser(payload, email);
        user.first_name = user.first_name || firstName;
        user.last_name = user.last_name || lastName;
        if (!user.search_terms.length) {
          user.search_terms = terms;
        }
        Scrapy.Session.save(token, user, false);
        window.location.href = "dashboard.html";
        return;
      }

      window.location.href = "signin.html?created=1&email=" + encodeURIComponent(email);
    } catch (error) {
      if (error && error.offline) {
        Scrapy.Session.saveAccount(profile);
        window.location.href =
          "signin.html?created=1&demo=1&email=" + encodeURIComponent(email);
        return;
      }
      showAlert(
        "error",
        (error && error.message) || "We couldn’t create your account. Please try again."
      );
      setLoading(false);
    }
  });
})();
