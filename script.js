const BASE_URL = "https://scrapy-mzo6.onrender.com";
const signupForm = document.getElementById("signupForm");
const termsContainer = document.getElementById("searchTermsContainer");
const MAX_TERMS = 4;

function showPopup(message, type = "success") {
  const popup = document.createElement("div");
  popup.classList.add("custom-popup", type);
  popup.textContent = message;
  document.body.appendChild(popup);

  setTimeout(() => {
    popup.remove();
  }, 3500);
}

async function loadSearchTerms() {
  if (!termsContainer) return;

  try {
    const response = await fetch(`${BASE_URL}/categories`);
    const raw = await response.text();
    console.log("Raw API Response:", raw);

    let data;
    try {
      data = JSON.parse(raw);
    } catch (e) {
      console.error("Invalid JSON from server:", raw);
      termsContainer.innerHTML = `<p class="error">Invalid response from server.</p>`;
      return;
    }

    let categories = [];
    if (Array.isArray(data)) {
      categories = data;
    } else if (Array.isArray(data.categories)) {
      categories = data.categories;
    } else if (Array.isArray(data.data)) {
      categories = data.data;
    }

    if (!categories || categories.length === 0) {
      termsContainer.innerHTML = `<p class="error">No job search terms available right now.</p>`;
      return;
    }

    categories.forEach((term) => {
      const name = term.name || term.title || term.label || term;
      const label = document.createElement("label");
      label.classList.add("term-label");
      label.innerHTML = `
        <input type="checkbox" name="search_terms" value="${name}" />
        ${name}
      `;
      termsContainer.appendChild(label);
    });

    const checkboxes = termsContainer.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach((checkbox) => {
      checkbox.addEventListener("change", () => {
        const checked = termsContainer.querySelectorAll("input:checked");

        if (checked.length > MAX_TERMS) {
          checkbox.checked = false;
          showPopup(
            `You can select up to ${MAX_TERMS} search terms only.`,
            "error"
          );
          return;
        }

        const label = checkbox.closest(".term-label");
        if (checkbox.checked) {
          label.classList.add("selected");
        } else {
          label.classList.remove("selected");
        }
      });
    });
  } catch (error) {
    console.error("Error fetching search terms:", error);
    termsContainer.innerHTML = `<p class="error">Failed to load job search terms.</p>`;
  }
}

if (signupForm) {
  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const selectedTerms = [];
    document
      .querySelectorAll("input[name='search_terms']:checked")
      .forEach((el) => selectedTerms.push(el.value));

    // Require at least 3 search terms
    if (selectedTerms.length < 3) {
      showPopup("Select 3 or more search terms", "error");
      return;
    }

    const data = {
      first_name: document.getElementById("firstName").value.trim(),
      last_name: document.getElementById("lastName").value.trim(),
      email: document.getElementById("email").value.trim(),
      password: document.getElementById("password").value.trim(),
      search_terms: selectedTerms,
    };

    try {
      const response = await fetch(`${BASE_URL}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (response.ok) {
        showPopup("Sign up successful! Please log in.", "success");
        setTimeout(() => {
          window.location.href = "signin.html";
        }, 2000);
      } else {
        showPopup(
          result.message || "Sign up failed. Please try again.",
          "error"
        );
      }
    } catch (error) {
      console.error("Error:", error);
      showPopup("Network error, please try again.", "error");
    }
  });
}

const signinForm = document.getElementById("signinForm");
if (signinForm) {
  signinForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const data = {
      email: document.getElementById("loginEmail").value.trim(),
      password: document.getElementById("loginPassword").value.trim(),
    };

    try {
      const response = await fetch(`${BASE_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (response.ok) {
        localStorage.setItem("token", result.token);
        showPopup("Login successful!", "success");
        setTimeout(() => {
          window.location.href = "dashboard.html";
        }, 1500);
      } else {
        showPopup(result.message || "Login failed. Please try again.", "error");
      }
    } catch (error) {
      console.error("Error:", error);
      showPopup("Network error, please try again.", "error");
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const faqItems = document.querySelectorAll(".faq-item");

  faqItems.forEach((item) => {
    const question = item.querySelector(".faq-question");

    question.addEventListener("click", () => {
      faqItems.forEach((i) => {
        if (i !== item) {
          i.classList.remove("active");
        }
      });

      item.classList.toggle("active");
    });
  });

  if (faqItems.length > 0) {
    faqItems[0].classList.add("active");
  }
});

loadSearchTerms();
