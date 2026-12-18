(function (global) {
  "use strict";

  const API_ROOT = "/api";
  const TOKEN_KEY = "scrapy_token";
  const USER_KEY = "scrapy_user";
  const DEFAULT_TIMEOUT_MS = 20000;

  class ApiError extends Error {
    constructor(message, status, data) {
      super(message);
      this.name = "ApiError";
      this.status = status || 0;
      this.field = data && typeof data.field === "string" ? data.field : "";
      this.errors = data && data.errors && typeof data.errors === "object" ? data.errors : {};
      this.data = data || null;
    }
  }

  const Session = {
    getToken() {
      try {
        return global.localStorage.getItem(TOKEN_KEY) || "";
      } catch (error) {
        return "";
      }
    },
    getUser() {
      try {
        const raw = global.localStorage.getItem(USER_KEY);
        if (!raw) return null;
        const user = JSON.parse(raw);
        return user && typeof user === "object" ? user : null;
      } catch (error) {
        return null;
      }
    },
    set(token, user) {
      try {
        global.localStorage.setItem(TOKEN_KEY, token);
        global.localStorage.setItem(USER_KEY, JSON.stringify(user));
      } catch (error) {
        return;
      }
    },
    updateUser(user) {
      try {
        global.localStorage.setItem(USER_KEY, JSON.stringify(user));
      } catch (error) {
        return;
      }
    },
    clear() {
      try {
        global.localStorage.removeItem(TOKEN_KEY);
        global.localStorage.removeItem(USER_KEY);
      } catch (error) {
        return;
      }
    }
  };

  function buildQuery(params) {
    const search = new URLSearchParams();
    if (params && typeof params === "object") {
      Object.keys(params).forEach((key) => {
        const value = params[key];
        if (value === undefined || value === null || value === "") return;
        search.set(key, String(value));
      });
    }
    const query = search.toString();
    return query ? "?" + query : "";
  }

  async function request(path, options) {
    const opts = options || {};
    const method = (opts.method || "GET").toUpperCase();
    const headers = { Accept: "application/json" };
    let body;
    if (opts.body !== undefined) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(opts.body);
    }
    const useStoredToken = opts.auth !== false;
    const token = opts.token || (useStoredToken ? Session.getToken() : "");
    if (token) {
      headers.Authorization = "Bearer " + token;
    }

    const controller = new AbortController();
    const timer = global.setTimeout(() => controller.abort(), opts.timeoutMs || DEFAULT_TIMEOUT_MS);
    let response;
    try {
      response = await fetch(API_ROOT + path, {
        method,
        headers,
        body,
        signal: controller.signal
      });
    } catch (error) {
      global.clearTimeout(timer);
      if (error && error.name === "AbortError") {
        throw new ApiError("The request timed out. Check your connection and try again.", 0, null);
      }
      throw new ApiError("Could not reach the Scrapy service. Check your connection and try again.", 0, null);
    }
    global.clearTimeout(timer);

    let text = "";
    try {
      text = await response.text();
    } catch (error) {
      throw new ApiError("The response was interrupted. Try again.", 0, null);
    }
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch (error) {
        data = null;
      }
    }

    if (!response.ok) {
      const message =
        data && typeof data.error === "string"
          ? data.error
          : "The request could not be completed (" + response.status + ").";
      if (response.status === 401 && useStoredToken && token) {
        Session.clear();
      }
      throw new ApiError(message, response.status, data);
    }
    return data === null ? {} : data;
  }

  async function register(payload) {
    const data = await request("/register", { method: "POST", body: payload, auth: false });
    Session.set(data.token, data.user);
    return data;
  }

  async function login(email, password) {
    const data = await request("/login", { method: "POST", body: { email, password }, auth: false });
    Session.set(data.token, data.user);
    return data;
  }

  async function me() {
    const data = await request("/me");
    Session.updateUser(data.user);
    return data.user;
  }

  async function updateMe(payload) {
    const data = await request("/me", { method: "PATCH", body: payload });
    Session.updateUser(data.user);
    return data.user;
  }

  function getCategories() {
    return request("/categories", { auth: false });
  }

  function getJobs(params) {
    return request("/jobs" + buildQuery(params), { auth: false, timeoutMs: 25000 });
  }

  function companyJobs() {
    return request("/company/jobs");
  }

  function createCompanyJob(payload) {
    return request("/company/jobs", { method: "POST", body: payload });
  }

  function updateCompanyJob(id, payload) {
    return request("/company/jobs/" + encodeURIComponent(id), { method: "PATCH", body: payload });
  }

  function deleteCompanyJob(id) {
    return request("/company/jobs/" + encodeURIComponent(id), { method: "DELETE" });
  }

  function formatNumber(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return "0";
    return number.toLocaleString("en-US");
  }

  function monogram(name) {
    const text = String(name || "").trim();
    const match = text.match(/[A-Za-z0-9]/);
    return match ? match[0].toUpperCase() : "?";
  }

  function formatDate(value, options) {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-US", options || { month: "short", day: "numeric", year: "numeric" });
  }

  function formatRelativeDate(value) {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const diff = Date.now() - date.getTime();
    if (diff < 60000) return "just now";
    const minutes = Math.floor(diff / 60000);
    if (minutes < 60) return minutes + (minutes === 1 ? " minute ago" : " minutes ago");
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + (hours === 1 ? " hour ago" : " hours ago");
    const days = Math.floor(hours / 24);
    if (days < 7) return days + (days === 1 ? " day ago" : " days ago");
    const sameYear = date.getFullYear() === new Date().getFullYear();
    return formatDate(date, sameYear ? { month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "numeric" });
  }

  global.Scrapy = {
    ApiError,
    Session,
    register,
    login,
    me,
    updateMe,
    getCategories,
    getJobs,
    companyJobs,
    createCompanyJob,
    updateCompanyJob,
    deleteCompanyJob,
    formatNumber,
    monogram,
    formatDate,
    formatRelativeDate
  };
})(window);
