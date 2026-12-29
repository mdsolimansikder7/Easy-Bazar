// Comprehensive API Security Middleware (Zero extra dependencies, Vercel Serverless safe)
// Protects against: DDoS/Flooding, Brute-Force Login, Order/AI/Coupon Spam,
// NoSQL Injection ($gt/$ne/$where), Prototype Pollution, XSS, HPP, and Vulnerability Scanners.

const BLOCKED_PROBE_PATHS = [
  "/.env",
  "/.git",
  "/wp-admin",
  "/wp-login",
  "/wp-content",
  "/xmlrpc.php",
  "/phpmyadmin",
  "/pma",
  "/admin.php",
  "/config.php",
  "/etc/passwd",
  "/cgi-bin",
];

function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.length > 0) {
    return fwd.split(",")[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || "unknown";
}

/**
 * 1. Block automated vulnerability scanner probes & path traversal before touching DB
 */
export function blockScannerProbes(req, res, next) {
  const rawUrl = (req.originalUrl || req.url || "").toLowerCase();
  if (
    rawUrl.includes("..") ||
    rawUrl.includes("%2e%2e") ||
    rawUrl.includes("\0") ||
    BLOCKED_PROBE_PATHS.some((p) => rawUrl.startsWith(p) || rawUrl.includes(p))
  ) {
    return res.status(403).json({ error: "Forbidden" });
  }
  return next();
}

/**
 * 2. Tiered In-Memory Rate Limiter (returns 429 + Retry-After on abuse)
 */
export function createRateLimiter({ windowMs, max, keyPrefix = "rl", message }) {
  const hits = new Map();
  let lastPrune = Date.now();

  return function rateLimiter(req, res, next) {
    // Allow preflight OPTIONS
    if (req.method === "OPTIONS") return next();

    const now = Date.now();
    // Prune expired buckets periodically to prevent memory exhaustion under flood
    if (now - lastPrune > windowMs || hits.size > 5000) {
      for (const [k, v] of hits.entries()) {
        if (v.resetAt <= now) hits.delete(k);
      }
      lastPrune = now;
    }

    const ip = getClientIp(req);
    const key = `${keyPrefix}:${ip}`;
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 1, resetAt: now + windowMs };
      hits.set(key, entry);
    } else {
      entry.count += 1;
    }

    const remaining = Math.max(0, max - entry.count);
    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));

    if (entry.count > max) {
      const retrySec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retrySec));
      return res.status(429).json({
        error: message || "Too many requests. Please slow down and try again shortly.",
      });
    }

    return next();
  };
}

/**
 * 3. NoSQL Injection ($-operator), Prototype Pollution & XSS Sanitizer
 */
const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function cleanString(str) {
  if (typeof str !== "string") return str;
  // Strip <script> blocks and javascript: / inline event handler XSS vectors
  return str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/javascript\s*:/gi, "")
    .replace(/\bon(error|load|click|mouseover|focus|blur)\s*=/gi, "");
}

function sanitizeValue(val, depth = 0) {
  if (depth > 10 || val == null) return val;
  if (typeof val === "string") return cleanString(val);
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeValue(item, depth + 1));
  }
  if (typeof val === "object") {
    const out = {};
    for (const [key, v] of Object.entries(val)) {
      // Block MongoDB operator keys ($ne, $gt, $where, $regex, etc.) and prototype pollution keys
      if (key.startsWith("$") || key.includes("\0") || DANGEROUS_KEYS.has(key)) {
        continue;
      }
      out[key] = sanitizeValue(v, depth + 1);
    }
    return out;
  }
  return val;
}

export function sanitizeInputs(req, res, next) {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === "object") {
    // Also prevent HTTP Parameter Pollution (HPP) by collapsing array query params
    const cleanQuery = {};
    for (const [key, v] of Object.entries(req.query)) {
      if (key.startsWith("$") || DANGEROUS_KEYS.has(key)) continue;
      const single = Array.isArray(v) ? v[v.length - 1] : v;
      cleanQuery[key] = sanitizeValue(single);
    }
    // Mutate req.query safely in Express 4/5
    for (const k of Object.keys(req.query)) {
      delete req.query[k];
    }
    Object.assign(req.query, cleanQuery);
  }
  if (req.params && typeof req.params === "object") {
    for (const [key, v] of Object.entries(req.params)) {
      if (typeof v === "string") {
        req.params[key] = cleanString(v);
      }
    }
  }
  return next();
}

// Pre-configured limiters for Easy Bazar endpoints
export const globalApiLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 180,
  keyPrefix: "global",
  message: "Too many requests from your IP. Please try again in a minute.",
});

export const authBruteForceLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15,
  keyPrefix: "auth",
  message: "Too many login attempts. Please wait 15 minutes before trying again.",
});

export const publicWriteLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 25,
  keyPrefix: "pubwrite",
  message: "Too many submissions. Please wait a few minutes and try again.",
});
