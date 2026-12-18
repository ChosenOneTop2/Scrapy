import { randomUUID } from "node:crypto";
import { BOARDS, CATEGORIES, COMPANY_SOURCE, JOB_TYPES } from "./categories.mjs";
import {
  authenticate,
  emailLooksValid,
  hashPassword,
  issueToken,
  normalizeEmail,
  publicUser,
  verifyPassword
} from "./auth.mjs";
import { fail, HttpError, json, readJson } from "./http.mjs";
import { companyJobToLead, getScrapedJobs } from "./jobboards.mjs";
import { getStore } from "./store.mjs";

function text(value) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
}

function compact(value) {
  return text(value).replace(/\s+/g, " ");
}

function pick(body, ...keys) {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(body, key)) {
      return body[key];
    }
  }
  return undefined;
}

function canonicalCategory(value) {
  const needle = String(value || "").trim().toLowerCase();
  if (!needle) return "";
  return CATEGORIES.find((category) => category.toLowerCase() === needle) || "";
}

function canonicalJobType(value) {
  const needle = String(value || "").trim().toLowerCase();
  if (!needle) return "";
  return JOB_TYPES.find((type) => type.toLowerCase() === needle) || "";
}

function normalizeWebsite(value) {
  let raw = text(value);
  if (!raw) return "";
  if (raw.length > 220) return "";
  if (!/^https?:\/\//i.test(raw)) {
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s]*)?$/i.test(raw)) {
      raw = "https://" + raw;
    } else {
      return "";
    }
  }
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return url.href;
  } catch (error) {
    return "";
  }
}

function fieldErrors(errors) {
  const keys = Object.keys(errors);
  return json({ error: errors[keys[0]], field: keys[0], errors }, 422);
}

function parseSearchTerms(value) {
  if (!Array.isArray(value)) {
    return { error: "Choose between 3 and 4 search categories." };
  }
  const terms = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const raw = item.trim();
    if (!raw) continue;
    const canonical = canonicalCategory(raw);
    if (!canonical) {
      return { error: "Choose search categories from the list." };
    }
    if (!terms.includes(canonical)) {
      terms.push(canonical);
    }
  }
  if (terms.length < 3) {
    return { error: "Choose at least 3 search categories. You have chosen " + terms.length + "." };
  }
  if (terms.length > 4) {
    return { error: "Choose no more than 4 search categories." };
  }
  return { terms };
}

function storeKeyForJobId(rawId) {
  let id = String(rawId || "");
  try {
    id = decodeURIComponent(id);
  } catch (error) {
    return "";
  }
  const match = id.match(/^(?:company:)?([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i);
  return match ? "company-job:" + match[1].toLowerCase() : "";
}

async function handleRegister(request) {
  const body = await readJson(request);
  const errors = {};
  const firstName = compact(pick(body, "firstName", "first_name"));
  const lastName = compact(pick(body, "lastName", "last_name"));
  const email = normalizeEmail(text(pick(body, "email")));
  const password = typeof body.password === "string" ? body.password : "";
  const roleRaw = text(body.role).toLowerCase() || "recruiter";
  const role = roleRaw === "company" ? "company" : roleRaw === "recruiter" ? "recruiter" : "";
  const companyName = compact(pick(body, "companyName", "company_name"));
  const websiteRaw = text(pick(body, "companyWebsite", "company_website"));
  const companyWebsite = websiteRaw ? normalizeWebsite(websiteRaw) : "";

  if (firstName.length < 1) errors.firstName = "Enter your first name.";
  else if (firstName.length > 60) errors.firstName = "Keep your first name under 60 characters.";
  if (lastName.length < 1) errors.lastName = "Enter your last name.";
  else if (lastName.length > 60) errors.lastName = "Keep your last name under 60 characters.";
  if (!email) errors.email = "Enter your email address.";
  else if (!emailLooksValid(email)) errors.email = "Enter a valid email address, like you@company.com.";
  if (password.length < 8) errors.password = "Use at least 8 characters.";
  else if (password.length > 200) errors.password = "Keep your password under 200 characters.";
  if (!role) errors.role = "Choose recruiter or company.";

  let searchTerms = [];
  if (role === "company") {
    if (companyName.length < 2) errors.companyName = "Enter your company name.";
    else if (companyName.length > 100) errors.companyName = "Keep the company name under 100 characters.";
    if (websiteRaw && !companyWebsite) {
      errors.companyWebsite = "Enter a valid website address, like https://company.com.";
    }
  } else if (role === "recruiter") {
    const parsed = parseSearchTerms(pick(body, "searchTerms", "search_terms"));
    if (parsed.error) errors.searchTerms = parsed.error;
    else searchTerms = parsed.terms;
  }

  if (Object.keys(errors).length) {
    return fieldErrors(errors);
  }

  const store = getStore();
  const existing = await store.get("account:" + email);
  if (existing) {
    return fail(409, "An account with this email already exists. Sign in instead.", { field: "email" });
  }

  const now = new Date().toISOString();
  const account = {
    id: randomUUID(),
    firstName,
    lastName,
    email,
    role,
    companyName: role === "company" ? companyName : "",
    companyWebsite: role === "company" ? companyWebsite : "",
    searchTerms,
    passwordHash: await hashPassword(password),
    createdAt: now,
    updatedAt: now
  };
  await store.set("account:" + email, account);
  return json({ token: issueToken(account), user: publicUser(account) }, 201);
}

async function handleLogin(request) {
  const body = await readJson(request);
  const errors = {};
  const email = normalizeEmail(text(body.email));
  const password = typeof body.password === "string" ? body.password : "";
  if (!email) errors.email = "Enter your email address.";
  else if (!emailLooksValid(email)) errors.email = "Enter a valid email address, like you@company.com.";
  if (!password) errors.password = "Enter your password.";
  if (Object.keys(errors).length) {
    return fieldErrors(errors);
  }

  const store = getStore();
  const account = await store.get("account:" + email);
  const valid = account ? await verifyPassword(password, account.passwordHash) : false;
  if (!account || !valid) {
    return fail(401, "Email or password is incorrect.");
  }
  return json({ token: issueToken(account), user: publicUser(account) });
}

async function handleMeGet(request) {
  const store = getStore();
  const auth = await authenticate(request, store);
  if (auth.response) return auth.response;
  return json({ user: publicUser(auth.account) });
}

async function handleMePatch(request) {
  const store = getStore();
  const auth = await authenticate(request, store);
  if (auth.response) return auth.response;
  const body = await readJson(request);
  const account = auth.account;
  const errors = {};
  const updates = {};
  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);

  if (has("firstName") || has("first_name")) {
    const firstName = compact(pick(body, "firstName", "first_name"));
    if (firstName.length < 1) errors.firstName = "Enter your first name.";
    else if (firstName.length > 60) errors.firstName = "Keep your first name under 60 characters.";
    else updates.firstName = firstName;
  }
  if (has("lastName") || has("last_name")) {
    const lastName = compact(pick(body, "lastName", "last_name"));
    if (lastName.length < 1) errors.lastName = "Enter your last name.";
    else if (lastName.length > 60) errors.lastName = "Keep your last name under 60 characters.";
    else updates.lastName = lastName;
  }
  if (account.role === "company") {
    if (has("companyName") || has("company_name")) {
      const companyName = compact(pick(body, "companyName", "company_name"));
      if (companyName.length < 2) errors.companyName = "Enter your company name.";
      else if (companyName.length > 100) errors.companyName = "Keep the company name under 100 characters.";
      else updates.companyName = companyName;
    }
    if (has("companyWebsite") || has("company_website")) {
      const raw = text(pick(body, "companyWebsite", "company_website"));
      const website = raw ? normalizeWebsite(raw) : "";
      if (raw && !website) errors.companyWebsite = "Enter a valid website address, like https://company.com.";
      else updates.companyWebsite = website;
    }
  } else if (has("searchTerms") || has("search_terms")) {
    const parsed = parseSearchTerms(pick(body, "searchTerms", "search_terms"));
    if (parsed.error) errors.searchTerms = parsed.error;
    else updates.searchTerms = parsed.terms;
  }

  if (Object.keys(errors).length) {
    return fieldErrors(errors);
  }
  const keys = Object.keys(updates);
  if (!keys.length) {
    return fail(400, "No changes were sent.");
  }

  const updated = { ...account, ...updates, updatedAt: new Date().toISOString() };
  await store.set("account:" + account.email, updated);

  if (account.role === "company" && (updates.companyName !== undefined || updates.companyWebsite !== undefined)) {
    const jobs = await store.list("company-job:");
    const owned = jobs.filter((job) => job && job.ownerId === account.id);
    for (const job of owned) {
      const next = {
        ...job,
        companyName: updated.companyName,
        companyWebsite: updated.companyWebsite,
        updatedAt: updated.updatedAt
      };
      const key = storeKeyForJobId(job.id);
      if (key) await store.set(key, next);
    }
  }

  return json({ user: publicUser(updated) });
}

function validateJobPayload(body, { partial = false } = {}) {
  const errors = {};
  const values = {};
  const has = (key, fallback) =>
    Object.prototype.hasOwnProperty.call(body, key) ||
    (fallback ? Object.prototype.hasOwnProperty.call(body, fallback) : false);

  if (!partial || has("title")) {
    const title = compact(pick(body, "title"));
    if (title.length < 2) errors.title = "Enter a job title with at least 2 characters.";
    else if (title.length > 120) errors.title = "Keep the job title under 120 characters.";
    else values.title = title;
  }
  if (!partial || has("category")) {
    const category = canonicalCategory(pick(body, "category"));
    if (!category) errors.category = "Choose a category from the list.";
    else values.category = category;
  }
  if (!partial || has("location")) {
    const location = compact(pick(body, "location")) || "Remote";
    if (location.length > 100) errors.location = "Keep the location under 100 characters.";
    else values.location = location;
  }
  if (!partial || has("jobType", "job_type")) {
    const raw = compact(pick(body, "jobType", "job_type"));
    const jobType = raw ? canonicalJobType(raw) : "Full-time";
    if (!jobType) errors.jobType = "Choose a job type from the list.";
    else values.jobType = jobType;
  }
  if (!partial || has("salary")) {
    const salary = compact(pick(body, "salary"));
    if (salary.length > 80) errors.salary = "Keep the salary under 80 characters.";
    else values.salary = salary;
  }
  if (!partial || has("url")) {
    const raw = text(pick(body, "url"));
    const url = raw ? normalizeWebsite(raw) : "";
    if (raw && !url) errors.url = "Enter a valid link starting with https://.";
    else values.url = url;
  }
  if (!partial || has("description")) {
    const description = text(pick(body, "description"));
    if (description.length < 20) errors.description = "Write at least 20 characters so candidates know what the role involves.";
    else if (description.length > 5000) errors.description = "Keep the description under 5,000 characters.";
    else values.description = description;
  }
  if (partial && has("status")) {
    const status = text(body.status).toLowerCase();
    if (status !== "open" && status !== "closed") errors.status = "Status must be open or closed.";
    else values.status = status;
  }

  return { values, errors };
}

async function handleCompanyJobsList(request) {
  const store = getStore();
  const auth = await authenticate(request, store, { role: "company" });
  if (auth.response) return auth.response;
  const jobs = (await store.list("company-job:"))
    .filter((job) => job && job.ownerId === auth.account.id)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  return json({
    jobs,
    total: jobs.length,
    counts: {
      open: jobs.filter((job) => job.status === "open").length,
      closed: jobs.filter((job) => job.status === "closed").length
    }
  });
}

async function handleCompanyJobCreate(request) {
  const store = getStore();
  const auth = await authenticate(request, store, { role: "company" });
  if (auth.response) return auth.response;
  const body = await readJson(request);
  const { values, errors } = validateJobPayload(body);
  if (Object.keys(errors).length) {
    return fieldErrors(errors);
  }
  const now = new Date().toISOString();
  const uuid = randomUUID();
  const job = {
    id: "company:" + uuid,
    ownerId: auth.account.id,
    ownerEmail: auth.account.email,
    companyName: auth.account.companyName,
    companyWebsite: auth.account.companyWebsite || "",
    title: values.title,
    category: values.category,
    location: values.location || "Remote",
    jobType: values.jobType || "Full-time",
    salary: values.salary || "",
    url: values.url || "",
    description: values.description,
    status: "open",
    createdAt: now,
    updatedAt: now
  };
  await store.set("company-job:" + uuid, job);
  return json({ job, message: "Role published. It now appears in job leads." }, 201);
}

async function loadOwnedJob(store, account, rawId) {
  const key = storeKeyForJobId(rawId);
  if (!key) return { key: "", job: null };
  const job = await store.get(key);
  if (!job || job.ownerId !== account.id) return { key: "", job: null };
  return { key, job };
}

async function handleCompanyJobPatch(request, rawId) {
  const store = getStore();
  const auth = await authenticate(request, store, { role: "company" });
  if (auth.response) return auth.response;
  const { key, job } = await loadOwnedJob(store, auth.account, rawId);
  if (!job) return fail(404, "Role not found.");
  const body = await readJson(request);
  const { values, errors } = validateJobPayload(body, { partial: true });
  if (Object.keys(errors).length) {
    return fieldErrors(errors);
  }
  if (!Object.keys(values).length) {
    return fail(400, "No changes were sent.");
  }
  const updated = {
    ...job,
    ...values,
    companyName: auth.account.companyName || job.companyName,
    companyWebsite: auth.account.companyWebsite || "",
    updatedAt: new Date().toISOString()
  };
  await store.set(key, updated);
  return json({ job: updated, message: "Role updated." });
}

async function handleCompanyJobDelete(request, rawId) {
  const store = getStore();
  const auth = await authenticate(request, store, { role: "company" });
  if (auth.response) return auth.response;
  const { key, job } = await loadOwnedJob(store, auth.account, rawId);
  if (!job) return fail(404, "Role not found.");
  await store.delete(key);
  return json({ ok: true, id: job.id });
}

function intParam(value, fallback, min, max) {
  const parsed = Number.parseInt(String(value || ""), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

async function handleJobsList(url) {
  const store = getStore();
  const q = compact(url.searchParams.get("q") || "").slice(0, 100);
  const categoryRaw = text(url.searchParams.get("category") || "");
  const category = categoryRaw ? canonicalCategory(categoryRaw) : "";
  const sourceRaw = text(url.searchParams.get("source") || "").toLowerCase();
  const source = sourceRaw === "all" ? "" : sourceRaw;
  const page = intParam(url.searchParams.get("page"), 1, 1, 100000);
  const limit = intParam(url.searchParams.get("limit"), 12, 1, 50);
  const force = url.searchParams.get("refresh") === "1";

  const [scraped, companyStored] = await Promise.all([
    getScrapedJobs({ store, force }),
    store.list("company-job:")
  ]);

  const openCompanyJobs = companyStored
    .filter((job) => job && job.status === "open")
    .map(companyJobToLead);
  const all = [...openCompanyJobs, ...scraped.jobs].sort((a, b) => {
    const delta = new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime();
    return delta || a.title.localeCompare(b.title);
  });

  const sourceCounts = new Map();
  const categoryCounts = new Map();
  for (const job of all) {
    sourceCounts.set(job.sourceId, (sourceCounts.get(job.sourceId) || 0) + 1);
    categoryCounts.set(job.category, (categoryCounts.get(job.category) || 0) + 1);
  }
  const sources = [COMPANY_SOURCE, ...BOARDS].map((item) => ({
    id: item.id,
    name: item.name,
    count: sourceCounts.get(item.id) || 0
  }));
  const categories = CATEGORIES.map((name) => ({ name, count: categoryCounts.get(name) || 0 }));

  const knownSource = source === "" || sources.some((item) => item.id === source);
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  let filtered = all;

  if ((categoryRaw && !category) || !knownSource) {
    filtered = [];
  } else {
    if (category) filtered = filtered.filter((job) => job.category === category);
    if (source) filtered = filtered.filter((job) => job.sourceId === source);
    if (terms.length) {
      filtered = filtered.filter((job) => {
        const haystack = [job.title, job.company, job.category, job.location, job.jobType, job.salary, job.source, job.description]
          .join(" ")
          .toLowerCase();
        return terms.every((term) => haystack.includes(term));
      });
    }
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const jobs = filtered.slice(start, start + limit);
  const statuses = Array.isArray(scraped.statuses) ? scraped.statuses : [];

  return json({
    jobs,
    total,
    page: safePage,
    limit,
    totalPages,
    query: { q, category: categoryRaw ? category : "", source },
    facets: { sources, categories },
    boards: statuses,
    stats: {
      totalJobs: all.length,
      matchedJobs: total,
      companyJobs: openCompanyJobs.length,
      boardsOnline: statuses.filter((item) => item.ok).length,
      boardsTotal: BOARDS.length,
      lastUpdated: new Date(scraped.fetchedAt || Date.now()).toISOString()
    },
    generatedAt: new Date(scraped.fetchedAt || Date.now()).toISOString(),
    cached: Boolean(scraped.cached)
  });
}

export async function handleRequest(request, context = {}) {
  const url = new URL(request.url);
  const rawPath = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method.toUpperCase();
  const segments = rawPath.split("/").filter(Boolean);

  if (segments[0] !== "api") {
    return fail(404, "Not found.");
  }
  const route = "/" + segments.slice(1).join("/");

  try {
    if (method === "OPTIONS") {
      return new Response(null, { status: 204 });
    }

    if (route === "/health" && method === "GET") {
      return json({
        ok: true,
        service: "scrapy-api",
        time: new Date().toISOString(),
        boards: BOARDS.map((board) => ({ id: board.id, name: board.name })),
        categories: CATEGORIES.length,
        storage: process.env.SCRAPY_DATA_FILE ? "file" : "netlify-blobs"
      });
    }

    if (route === "/categories") {
      if (method !== "GET") return fail(405, "Method not allowed.");
      return json({ categories: CATEGORIES, jobTypes: JOB_TYPES });
    }

    if (route === "/register") {
      if (method !== "POST") return fail(405, "Method not allowed.");
      return await handleRegister(request);
    }

    if (route === "/login") {
      if (method !== "POST") return fail(405, "Method not allowed.");
      return await handleLogin(request);
    }

    if (route === "/me") {
      if (method === "GET") return await handleMeGet(request);
      if (method === "PATCH") return await handleMePatch(request);
      return fail(405, "Method not allowed.");
    }

    if (route === "/jobs") {
      if (method !== "GET") return fail(405, "Method not allowed.");
      return await handleJobsList(url);
    }

    if (route === "/company/jobs") {
      if (method === "GET") return await handleCompanyJobsList(request);
      if (method === "POST") return await handleCompanyJobCreate(request);
      return fail(405, "Method not allowed.");
    }

    const jobMatch = route.match(/^\/company\/jobs\/([^/]+)$/);
    if (jobMatch) {
      const rawId = jobMatch[1];
      if (method === "PATCH") return await handleCompanyJobPatch(request, rawId);
      if (method === "DELETE") return await handleCompanyJobDelete(request, rawId);
      return fail(405, "Method not allowed.");
    }

    return fail(404, "Not found.");
  } catch (error) {
    if (error instanceof HttpError) {
      return fail(error.status, error.message, error.extra);
    }
    return fail(500, "Something went wrong on our side. Try again.");
  }
}
