export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.extra = extra;
  }
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers
    }
  });
}

export function fail(status, message, extra = {}) {
  return json({ error: message, ...extra }, status);
}

export async function readJson(request) {
  let text = "";
  try {
    text = await request.text();
  } catch (error) {
    throw new HttpError(400, "The request body could not be read.");
  }
  if (text.length > 65536) {
    throw new HttpError(413, "The request body is too large.");
  }
  if (!text.trim()) {
    return {};
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    throw new HttpError(400, "Send a valid JSON body.");
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new HttpError(400, "Send a JSON object.");
  }
  return data;
}

export function bearerToken(request) {
  const header = request.headers.get("authorization") || "";
  const match = header.match(/^Bearer\s+([A-Za-z0-9._-]+)$/i);
  return match ? match[1] : "";
}
