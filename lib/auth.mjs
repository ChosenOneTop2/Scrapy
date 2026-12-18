import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { bearerToken, json } from "./http.mjs";

const scrypt = promisify(scryptCallback);
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const LOCAL_SECRET = "scrapy-local-development-secret";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

export function emailLooksValid(value) {
  const email = normalizeEmail(value);
  return email.length <= 254 && EMAIL_PATTERN.test(email);
}

function secret() {
  return process.env.SCRAPY_SECRET || LOCAL_SECRET;
}

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = await scrypt(password, salt, 64);
  return "scrypt$" + salt + "$" + Buffer.from(derived).toString("hex");
}

export async function verifyPassword(password, stored) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const expected = Buffer.from(parts[2], "hex");
  if (!expected.length) {
    return false;
  }
  const derived = Buffer.from(await scrypt(password, parts[1], expected.length));
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

function signature(data) {
  return createHmac("sha256", secret()).update(data).digest("base64url");
}

export function issueToken(account) {
  const now = Date.now();
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      sub: account.id,
      email: account.email,
      role: account.role,
      iat: now,
      exp: now + TOKEN_TTL_MS
    })
  ).toString("base64url");
  const body = header + "." + payload;
  return body + "." + signature(body);
}

export function verifyToken(token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) {
    return null;
  }
  const body = parts[0] + "." + parts[1];
  const expected = Buffer.from(signature(body));
  const actual = Buffer.from(parts[2]);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return null;
  }
  let payload;
  try {
    payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch (error) {
    return null;
  }
  if (!payload || typeof payload !== "object" || typeof payload.email !== "string") {
    return null;
  }
  if (typeof payload.exp !== "number" || payload.exp <= Date.now()) {
    return null;
  }
  return payload;
}

export function publicUser(account) {
  const fullName = [account.firstName, account.lastName].filter(Boolean).join(" ").trim();
  return {
    id: account.id,
    firstName: account.firstName,
    lastName: account.lastName,
    fullName: fullName || account.email,
    email: account.email,
    role: account.role,
    companyName: account.companyName || "",
    companyWebsite: account.companyWebsite || "",
    searchTerms: Array.isArray(account.searchTerms) ? account.searchTerms : [],
    createdAt: account.createdAt
  };
}

export async function authenticate(request, store, options = {}) {
  const token = bearerToken(request);
  if (!token) {
    return { response: json({ error: "Sign in to continue." }, 401) };
  }
  const payload = verifyToken(token);
  if (!payload) {
    return {
      response: json({ error: "Your session has ended. Sign in again to continue." }, 401)
    };
  }
  const account = await store.get("account:" + payload.email);
  if (!account || account.id !== payload.sub) {
    return {
      response: json({ error: "Your session has ended. Sign in again to continue." }, 401)
    };
  }
  if (options.role && account.role !== options.role) {
    return {
      response: json({ error: "This area is only available to company accounts." }, 403)
    };
  }
  return { account, token };
}
