(function () {
  "use strict";

  const form = document.getElementById("signupForm");
  const roleRadios = Array.from(document.querySelectorAll('input[name="role"]'));
  const roleError = document.getElementById("roleError");
  const firstNameInput = document.getElementById("firstName");
  const lastNameInput = document.getElementById("lastName");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const companyNameInput = document.getElementById("companyName");
  const companyWebsiteInput = document.getElementById("companyWebsite");
  const companyNameField = document.getElementById("companyNameField");
  const companyWebsiteField = document.getElementById("companyWebsiteField");
  const recruiterFields = document.getElementById("recruiterFields");
  const termsContainer = document.getElementById("searchTermsContainer");
  const termsState = document.getElementById("termsState");
  const termsCount = document.getElementById("termsCount");
  const termsError = document.getElementById("termsError");
  const alertBox = document.getElementById("formAlert");
  const alertText = document.getElementById("formAlertText");
  const submitBtn = document.getElementById("signupSubmit");
  const toggleBtn = document.getElementById("togglePassword");

  if (!form || !termsContainer || !submitBtn || !window.Scrapy) return;

  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const MIN_TERMS = 3;
  const MAX_TERMS = 4;
  let categories = [];
  let categoriesLoading = false;
  let busy = false;

  const fieldMap = {
    firstName: { input: firstNameInput, error: document.getElementById("firstNameError") },
    lastName: { input: lastNameInput, error: document.getElementById("lastNameError") },
    email: { input: emailInput, error: document.getElementById("emailError") },
    password: { input: passwordInput, error: document.getElementById("passwordError") },
    companyName: { input: companyNameInput, error: document.getElementById("companyNameError") },
    companyWebsite: { input: companyWebsiteInput, error: document.getElementById("companyWebsiteError") }
  };

  function currentRole() {
    const checked = roleRadios.find((radio) => radio.checked);
    return checked ? checked.value : "";
  }

  function setAlert(type, message) {
    alertBox.className = "form-alert is-" + type;
    alertText.textContent = message;
    alertBox.hidden = false;
  }

  function hideAlert() {
    alertBox.hidden = true;
    alertText.textContent = "";
  }

  function setFieldError(key, message) {
    const target = fieldMap[key];
    if (!target) return;
    if (message) {
      target.input.setAttribute("aria-invalid", "true");
      target.error.textContent = message;
    } else {
      target.input.removeAttribute("aria-invalid");
      target.error.textContent = "";
    }
  }

  function clearFieldErrors(keys) {
    (keys || Object.keys(fieldMap)).forEach((key) => setFieldError(key, ""));
  }

  function selectedTerms() {
    return Array.from(termsContainer.querySelectorAll('input[name="searchTerms"]:checked')).map((input) => input.value);
  }

  function setTermsError(message) {
    termsError.textContent = message || "";
    if (message) {
      termsContainer.setAttribute("aria-invalid", "true");
    } else {
      termsContainer.removeAttribute("aria-invalid");
    }
  }

  function updateTermsCount() {
    const count = selectedTerms().length;
    termsCount.textContent = count + " chosen";
    termsCount.classList.toggle("is-valid", count >= MIN_TERMS && count <= MAX_TERMS);
    if (count >= MIN_TERMS && count <= MAX_TERMS) {
      setTermsError("");
    }
  }

  function createCheckIcon() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.4");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M3 8.5l3.2 3.2L13 4.5");
    svg.append(path);
    return svg;
  }

  function renderCategories(list) {
    termsContainer.replaceChildren();
    list.forEach((category) => {
      const label = document.createElement("label");
      label.className = "term-chip";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.name = "searchTerms";
      input.value = category;
      const check = document.createElement("span");
      check.className = "term-check";
      check.setAttribute("aria-hidden", "true");
      check.append(createCheckIcon());
      const text = document.createElement("span");
      text.textContent = category;
      label.append(input, check, text);
      termsContainer.append(label);
    });
    termsContainer.hidden = false;
    termsState.hidden = true;
    termsState.className = "terms-state";
    termsState.textContent = "";
    updateTermsCount();
  }

  function showTermsLoading() {
    termsState.hidden = false;
    termsState.className = "terms-state";
    termsState.textContent = "Loading categories\u2026";
    termsContainer.hidden = true;
    termsCount.textContent = "0 chosen";
    termsCount.classList.remove("is-valid");
  }

  function showTermsError() {
    termsState.hidden = false;
    termsState.className = "terms-state is-error";
    termsState.replaceChildren();
    const message = document.createElement("span");
    message.textContent = "The categories did not load. Check your connection and try again.";
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn btn-secondary btn-sm";
    retry.textContent = "Try again";
    retry.addEventListener("click", loadCategories);
    termsState.append(message, retry);
    termsContainer.hidden = true;
    termsCount.textContent = "Unavailable";
    termsCount.classList.remove("is-valid");
  }

  async function loadCategories() {
    if (categoriesLoading) return;
    categoriesLoading = true;
    showTermsLoading();
    setTermsError("");
    try {
      const data = await window.Scrapy.getCategories();
      const list = Array.isArray(data.categories) ? data.categories : [];
      if (!list.length) {
        showTermsError();
        return;
      }
      categories = list;
      renderCategories(categories);
    } catch (error) {
      showTermsError();
    } finally {
      categoriesLoading = false;
    }
  }

  function syncRole() {
    const role = currentRole();
    const isCompany = role === "company";
    const isRecruiter = role === "recruiter";
    companyNameField.hidden = !isCompany;
    companyWebsiteField.hidden = !isCompany;
    recruiterFields.hidden = !isRecruiter;
    companyNameInput.required = isCompany;
    if (isCompany) {
      clearFieldErrors(["companyName", "companyWebsite"]);
      setTermsError("");
    } else {
      clearFieldErrors(["companyName", "companyWebsite"]);
    }
    roleError.textContent = "";
  }

  function validate() {
    const errors = {};
    const role = currentRole();
    const firstName = firstNameInput.value.trim();
    const lastName = lastNameInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    if (!firstName) errors.firstName = "Enter your first name.";
    else if (firstName.length > 60) errors.firstName = "Keep your first name under 60 characters.";
    if (!lastName) errors.lastName = "Enter your last name.";
    else if (lastName.length > 60) errors.lastName = "Keep your last name under 60 characters.";
    if (!email) errors.email = "Enter your email address.";
    else if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
      errors.email = "Enter a valid email address, like you@company.com.";
    }
    if (password.length < 8) errors.password = "Use at least 8 characters.";
    else if (password.length > 200) errors.password = "Keep your password under 200 characters.";
    if (role !== "recruiter" && role !== "company") {
      errors.role = "Choose recruiter or company.";
    }

    let companyName = "";
    let companyWebsite = "";
    if (role === "company") {
      companyName = companyNameInput.value.trim().replace(/\s+/g, " ");
      companyWebsite = companyWebsiteInput.value.trim();
      if (companyName.length < 2) errors.companyName = "Enter your company name.";
      else if (companyName.length > 100) errors.companyName = "Keep the company name under 100 characters.";
      if (companyWebsite && companyWebsite.length > 220) {
        errors.companyWebsite = "Enter a valid website address, like https://company.com.";
      } else if (companyWebsite) {
        let candidate = companyWebsite;
        if (!/^https?:\/\//i.test(candidate)) {
          if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s]*)?$/i.test(candidate)) {
            candidate = "https://" + candidate;
          } else {
            candidate = "";
          }
        }
        if (!candidate) {
          errors.companyWebsite = "Enter a valid website address, like https://company.com.";
        } else {
          try {
            const parsed = new URL(candidate);
            if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
              errors.companyWebsite = "Enter a valid website address, like https://company.com.";
            }
          } catch (error) {
            errors.companyWebsite = "Enter a valid website address, like https://company.com.";
          }
        }
      }
    }

    let terms = [];
    if (role === "recruiter") {
      terms = selectedTerms();
      if (!categories.length) {
        errors.searchTerms = "Categories have not loaded yet. Try again once they appear.";
      } else if (terms.length < MIN_TERMS) {
        errors.searchTerms = "Choose at least 3 search categories. You have chosen " + terms.length + ".";
      } else if (terms.length > MAX_TERMS) {
        errors.searchTerms = "Choose no more than 4 search categories.";
      }
    }

    return { errors, role, firstName, lastName, email, password, companyName, companyWebsite, terms };
  }

  function applyErrors(errors) {
    clearFieldErrors(["firstName", "lastName", "email", "password", "companyName", "companyWebsite"]);
    Object.keys(fieldMap).forEach((key) => {
      if (errors[key]) setFieldError(key, errors[key]);
    });
    roleError.textContent = errors.role || "";
    setTermsError(errors.searchTerms || "");

    const order = ["role", "firstName", "lastName", "email", "password", "companyName", "companyWebsite", "searchTerms"];
    for (const key of order) {
      if (!errors[key]) continue;
      if (key === "role") {
        const radio = roleRadios[0];
        if (radio) radio.focus();
      } else if (key === "searchTerms") {
        const firstChip = termsContainer.querySelector('input[name="searchTerms"]');
        if (firstChip) firstChip.focus();
        else termsError.scrollIntoView({ block: "center" });
      } else {
        const target = fieldMap[key];
        if (target) target.input.focus();
      }
      break;
    }
  }

  function applyServerErrors(error) {
    if (!error) return;
    const serverErrors = error.errors && typeof error.errors === "object" ? error.errors : {};
    const fieldKeys = Object.keys(serverErrors);
    let applied = false;
    const mappedTerms = serverErrors.searchTerms || serverErrors.search_terms;
    if (mappedTerms) {
      setTermsError(mappedTerms);
      applied = true;
    }
    fieldKeys.forEach((key) => {
      if (key === "searchTerms" || key === "search_terms") return;
      if (key === "role") {
        roleError.textContent = serverErrors[key];
        applied = true;
        return;
      }
      if (fieldMap[key]) {
        setFieldError(key, serverErrors[key]);
        applied = true;
      }
    });
    if (!applied) {
      setAlert("error", error.message || "Could not create the account. Try again.");
    }
  }

  function setBusy(value) {
    busy = value;
    submitBtn.disabled = value;
    submitBtn.textContent = value ? "Creating account\u2026" : "Create account";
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

  roleRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      hideAlert();
      syncRole();
    });
  });

  Object.keys(fieldMap).forEach((key) => {
    fieldMap[key].input.addEventListener("input", () => {
      setFieldError(key, "");
      hideAlert();
    });
  });

  termsContainer.addEventListener("change", (event) => {
    const target = event.target;
    if (!target || target.name !== "searchTerms") return;
    const count = selectedTerms().length;
    if (count > MAX_TERMS) {
      target.checked = false;
      updateTermsCount();
      setTermsError("Choose no more than 4 search categories.");
      return;
    }
    setTermsError("");
    updateTermsCount();
  });

  const params = new URLSearchParams(window.location.search);
  const requestedRole = params.get("role");
  if (requestedRole === "company") {
    const companyRadio = roleRadios.find((radio) => radio.value === "company");
    if (companyRadio) companyRadio.checked = true;
  }
  syncRole();
  loadCategories();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy) return;
    hideAlert();
    const result = validate();
    applyErrors(result.errors);
    if (Object.keys(result.errors).length) return;

    const payload = {
      firstName: result.firstName,
      lastName: result.lastName,
      email: result.email,
      password: result.password,
      role: result.role
    };
    if (result.role === "company") {
      payload.companyName = result.companyName;
      if (result.companyWebsite) {
        payload.companyWebsite = result.companyWebsite;
      }
    } else {
      payload.searchTerms = result.terms;
    }

    setBusy(true);
    try {
      const data = await window.Scrapy.register(payload);
      const user = data.user || {};
      submitBtn.textContent = "Account created, opening your desk\u2026";
      const target = user.role === "company" ? "dashboard.html?view=company" : "dashboard.html";
      window.location.assign(target);
    } catch (error) {
      setBusy(false);
      if (error && (error.errors || error.field)) {
        applyServerErrors(error);
        if (error.status === 409 && error.field === "email") {
          setFieldError("email", error.message);
          emailInput.focus();
        }
      } else {
        setAlert("error", (error && error.message) || "Could not create the account. Try again.");
      }
    }
  });
})();
