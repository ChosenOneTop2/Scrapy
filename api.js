(function (global) {
  "use strict";

  const API_BASE = "https://scrapy-mzo6.onrender.com";
  const TIMEOUT_MS = 6500;

  const FALLBACK_TERMS = [
    "Software Engineering",
    "Data & Analytics",
    "Design",
    "Product Management",
    "Marketing",
    "Sales",
    "Customer Support",
    "Finance & Accounting",
    "Human Resources",
    "Operations",
    "Healthcare",
    "Skilled Trades"
  ];

  const SAMPLE_JOBS = [
    { id: 5001, job_title: "Senior React Developer", category_name: "Software Engineering", date_posted: "2026-12-17T09:10:00Z", origin: "company", job_link: "" },
    { id: 5002, job_title: "Backend Engineer, Node.js", category_name: "Software Engineering", date_posted: "2026-12-14T13:40:00Z", origin: "scraper", job_link: "" },
    { id: 5003, job_title: "Data Analyst", category_name: "Data & Analytics", date_posted: "2026-12-16T08:25:00Z", origin: "scraper", job_link: "" },
    { id: 5004, job_title: "Analytics Engineer", category_name: "Data & Analytics", date_posted: "2026-12-11T10:05:00Z", origin: "scraper", job_link: "" },
    { id: 5005, job_title: "Product Designer", category_name: "Design", date_posted: "2026-12-17T11:30:00Z", origin: "scraper", job_link: "" },
    { id: 5006, job_title: "UX Researcher", category_name: "Design", date_posted: "2026-12-09T15:20:00Z", origin: "scraper", job_link: "" },
    { id: 5007, job_title: "Product Manager, Payments", category_name: "Product Management", date_posted: "2026-12-15T07:45:00Z", origin: "company", job_link: "" },
    { id: 5008, job_title: "Technical Product Owner", category_name: "Product Management", date_posted: "2026-12-08T12:00:00Z", origin: "scraper", job_link: "" },
    { id: 5009, job_title: "Growth Marketing Manager", category_name: "Marketing", date_posted: "2026-12-16T14:10:00Z", origin: "scraper", job_link: "" },
    { id: 5010, job_title: "Content Marketing Lead", category_name: "Marketing", date_posted: "2026-12-10T09:00:00Z", origin: "scraper", job_link: "" },
    { id: 5011, job_title: "Account Executive, SaaS", category_name: "Sales", date_posted: "2026-12-17T16:20:00Z", origin: "scraper", job_link: "" },
    { id: 5012, job_title: "Sales Development Representative", category_name: "Sales", date_posted: "2026-12-12T10:30:00Z", origin: "scraper", job_link: "" },
    { id: 5013, job_title: "Customer Support Team Lead", category_name: "Customer Support", date_posted: "2026-12-15T11:50:00Z", origin: "scraper", job_link: "" },
    { id: 5014, job_title: "Support Specialist", category_name: "Customer Support", date_posted: "2026-12-07T08:15:00Z", origin: "scraper", job_link: "" },
    { id: 5015, job_title: "Financial Controller", category_name: "Finance & Accounting", date_posted: "2026-12-13T09:35:00Z", origin: "scraper", job_link: "" },
    { id: 5016, job_title: "Accounts Payable Clerk", category_name: "Finance & Accounting", date_posted: "2026-12-05T14:45:00Z", origin: "scraper", job_link: "" },
    { id: 5017, job_title: "Talent Acquisition Partner", category_name: "Human Resources", date_posted: "2026-12-16T10:20:00Z", origin: "company", job_link: "" },
    { id: 5018, job_title: "HR Operations Coordinator", category_name: "Human Resources", date_posted: "2026-12-06T09:50:00Z", origin: "scraper", job_link: "" },
    { id: 5019, job_title: "Warehouse Supervisor", category_name: "Operations", date_posted: "2026-12-15T08:05:00Z", origin: "scraper", job_link: "" },
    { id: 5020, job_title: "Logistics Coordinator", category_name: "Operations", date_posted: "2026-12-11T15:15:00Z", origin: "scraper", job_link: "" },
    { id: 5021, job_title: "Registered Nurse, Night Shift", category_name: "Healthcare", date_posted: "2026-12-16T06:40:00Z", origin: "company", job_link: "" },
    { id: 5022, job_title: "Care Home Manager", category_name: "Healthcare", date_posted: "2026-12-09T10:55:00Z", origin: "scraper", job_link: "" },
    { id: 5023, job_title: "Electrician, Commercial", category_name: "Skilled Trades", date_posted: "2026-12-14T07:20:00Z", origin: "scraper", job_link: "" },
    { id: 5024, job_title: "Maintenance Technician", category_name: "Skilled Trades", date_posted: "2026-12-08T13:05:00Z", origin: "scraper", job_link: "" }
  ];

  const KEYS = {
    token: "token",
    user: "scrapy_user",
    demo: "scrapy_demo",
    accounts: "scrapy_accounts"
  };

  function ScrapyApiError(message, status, offline) {
    this.name = "ScrapyApiError";
    this.message = message;
    this.status = status || 0;
    this.offline = Boolean(offline);
  }
  ScrapyApiError.prototype = Object.create(Error.prototype);
  ScrapyApiError.prototype.constructor = ScrapyApiError;

  async function request(path, options) {
    const opts = options || {};
    const controller = new AbortController();
    const timer = global.setTimeout(() => controller.abort(), opts.timeout || TIMEOUT_MS);
    const headers = { Accept: "application/json" };

    if (opts.body) {
      headers["Content-Type"] = "application/json";
    }
    if (opts.headers) {
      Object.keys(opts.headers).forEach((key) => {
        headers[key] = opts.headers[key];
      });
    }

    let response;
    let text = "";

    try {
      response = await fetch(API_BASE + path, {
        method: opts.method || "GET",
        headers,
        body: opts.body,
        signal: controller.signal
      });
      text = await response.text();
    } catch (error) {
      throw new ScrapyApiError("The Scrapy service could not be reached.", 0, true);
    } finally {
      global.clearTimeout(timer);
    }

    let payload = null;
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch (error) {
        payload = null;
      }
    }

    if (!response.ok) {
      const message =
        (payload && (payload.message || payload.error || payload.detail)) ||
        "The service replied with an error (" + response.status + ").";
      throw new ScrapyApiError(String(message), response.status, false);
    }

    return payload;
  }

  function extractToken(payload) {
    if (!payload || typeof payload !== "object") {
      return "";
    }
    if (typeof payload.token === "string" && payload.token) {
      return payload.token;
    }
    if (payload.data && typeof payload.data === "object" && typeof payload.data.token === "string") {
      return payload.data.token;
    }
    return "";
  }

  function extractUser(payload, fallbackEmail) {
    const raw =
      (payload && typeof payload.user === "object" && payload.user) ||
      (payload && payload.data && typeof payload.data.user === "object" && payload.data.user) ||
      (payload && payload.data && typeof payload.data === "object" && (payload.data.email || payload.data.first_name) ? payload.data : null) ||
      (payload && typeof payload === "object" ? payload : null) ||
      {};
    const email = String(raw.email || fallbackEmail || "").trim();
    const firstName = String(raw.first_name || raw.firstName || "").trim();
    const lastName = String(raw.last_name || raw.lastName || "").trim();
    const terms = Array.isArray(raw.search_terms) ? raw.search_terms.map(String) : [];
    return {
      first_name: firstName,
      last_name: lastName,
      email,
      search_terms: terms
    };
  }

  function extractTerms(payload) {
    let list = [];
    if (Array.isArray(payload)) {
      list = payload;
    } else if (payload && typeof payload === "object") {
      if (Array.isArray(payload.categories)) {
        list = payload.categories;
      } else if (Array.isArray(payload.terms)) {
        list = payload.terms;
      } else if (Array.isArray(payload.data)) {
        list = payload.data;
      } else if (payload.data && Array.isArray(payload.data.categories)) {
        list = payload.data.categories;
      }
    }

    const seen = new Set();
    const names = [];

    list.forEach((item) => {
      const name =
        typeof item === "string"
          ? item
          : item && typeof item === "object"
            ? item.name || item.title || item.label || item.category_name || item.category || ""
            : "";
      const clean = String(name).trim();
      if (clean && !seen.has(clean.toLowerCase())) {
        seen.add(clean.toLowerCase());
        names.push(clean);
      }
    });

    return names;
  }

  function readJson(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  const Session = {
    getToken() {
      try {
        return global.localStorage.getItem(KEYS.token) || "";
      } catch (error) {
        return "";
      }
    },
    isDemo() {
      try {
        return global.localStorage.getItem(KEYS.demo) === "1";
      } catch (error) {
        return false;
      }
    },
    getUser() {
      return readJson(KEYS.user, null);
    },
    save(token, user, demo) {
      try {
        global.localStorage.setItem(KEYS.token, token);
        global.localStorage.setItem(KEYS.user, JSON.stringify(user));
        if (demo) {
          global.localStorage.setItem(KEYS.demo, "1");
        } else {
          global.localStorage.removeItem(KEYS.demo);
        }
      } catch (error) {
        return;
      }
    },
    clear() {
      try {
        [KEYS.token, KEYS.user, KEYS.demo].forEach((key) => global.localStorage.removeItem(key));
      } catch (error) {
        return;
      }
    },
    getAccounts() {
      const list = readJson(KEYS.accounts, []);
      return Array.isArray(list) ? list : [];
    },
    findAccount(email) {
      const needle = String(email || "").trim().toLowerCase();
      return (
        Session.getAccounts().find(
          (account) => account && String(account.email || "").trim().toLowerCase() === needle
        ) || null
      );
    },
    saveAccount(account) {
      const needle = String(account.email || "").trim().toLowerCase();
      const list = Session.getAccounts().filter(
        (item) => item && String(item.email || "").trim().toLowerCase() !== needle
      );
      list.push(account);
      try {
        global.localStorage.setItem(KEYS.accounts, JSON.stringify(list));
      } catch (error) {
        return;
      }
    }
  };

  function emailLooksValid(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value || "").trim());
  }

  function nameFromEmail(email) {
    const local = String(email || "").split("@")[0] || "";
    return local
      .split(/[._-]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }

  function formatDate(value) {
    if (!value) {
      return "";
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "";
    }
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric"
    }).format(date);
  }

  function safeHttpUrl(value) {
    const raw = String(value || "").trim();
    if (!raw) {
      return "";
    }
    try {
      const url = new URL(raw, global.location.href);
      if (url.protocol === "http:" || url.protocol === "https:") {
        return url.href;
      }
    } catch (error) {
      return "";
    }
    return "";
  }

  function normalizeJob(raw, index) {
    const job = raw && typeof raw === "object" ? raw : {};
    const origin = String(job.origin || "").toLowerCase();
    let source = "Company post";
    if (origin === "scraper") {
      source = "Scraped listing";
    } else if (origin === "sample") {
      source = "Sample lead";
    }
    const dateValue = String(job.date_posted || job.created_at || job.posted_at || "");
    return {
      id: job.id !== undefined && job.id !== null ? String(job.id) : "job-" + index,
      title: String(job.job_title || job.title || "Untitled role").trim(),
      category: String(job.category_name || job.category || "General").trim(),
      origin,
      source,
      dateValue,
      dateLabel: formatDate(dateValue),
      link: safeHttpUrl(job.job_link || job.url || "")
    };
  }

  global.Scrapy = {
    API_BASE,
    FALLBACK_TERMS,
    SAMPLE_JOBS,
    request,
    extractToken,
    extractUser,
    extractTerms,
    Session,
    emailLooksValid,
    nameFromEmail,
    formatDate,
    safeHttpUrl,
    normalizeJob
  };
})(window);
