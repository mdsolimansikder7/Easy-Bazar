import { NextRequest, NextResponse } from "next/server";

// Legitimate search & social preview crawlers (SEO + WhatsApp/Facebook link cards)
const ALLOWED_BOTS = [
  "googlebot",
  "bingbot",
  "applebot",
  "duckduckbot",
  "facebookexternalhit",
  "facebot",
  "whatsapp",
  "telegrambot",
  "twitterbot",
  "linkedinbot",
  "slackbot",
  "discordbot",
];

// Website cloners, offline archivers, scrapers, and automated HTTP clients
const BLOCKED_AGENTS = [
  "httrack",
  "cyotek",
  "webcopier",
  "webzip",
  "teleport",
  "sitesucker",
  "offline explorer",
  "sitegrabber",
  "webstripper",
  "saveweb",
  "cloner",
  "archiver",
  "heritrix",
  "wget",
  "curl/",
  "python-requests",
  "python-urllib",
  "aiohttp",
  "httpx",
  "scrapy",
  "axios/",
  "node-fetch",
  "undici",
  "got/",
  "superagent",
  "go-http-client",
  "colly",
  "java/",
  "apache-httpclient",
  "okhttp",
  "libwww",
  "lwp-",
  "guzzle",
  "php/",
  "ruby",
  "perl",
  "httpie",
  "postman",
  "insomnia",
  "headlesschrome",
  "phantomjs",
  "puppeteer",
  "playwright",
  "selenium",
  "webdriver",
  "electron",
];

const BLOCKED_REFERER_PATTERNS = ["cloner", "httrack", "webcopier", "saveweb", "sitecopy"];
const BLOCKED_PROBE_PATHS = [
  "/.env",
  "/.git",
  "/wp-admin",
  "/wp-login",
  "/xmlrpc.php",
  "/phpmyadmin",
  "/etc/passwd",
];

function forbidden() {
  return new NextResponse(
    "403 Forbidden — Automated cloning, scraping, or unauthorized copying of Easy Bazar is strictly prohibited.",
    {
      status: 403,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    }
  );
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Never block payment gateway return redirects
  if (pathname.startsWith("/payment/")) {
    return NextResponse.next();
  }

  // 0. Block vulnerability scanner probes & path traversal at the Edge
  const pathLower = pathname.toLowerCase();
  if (
    pathLower.includes("..") ||
    BLOCKED_PROBE_PATHS.some((p) => pathLower.startsWith(p) || pathLower.includes(p))
  ) {
    return forbidden();
  }

  const ua = (req.headers.get("user-agent") || "").trim();
  const uaLower = ua.toLowerCase();
  const referer = (req.headers.get("referer") || "").toLowerCase();
  const origin = (req.headers.get("origin") || "").toLowerCase();

  // 1. Block known cloner referers/origins immediately
  if (
    BLOCKED_REFERER_PATTERNS.some((p) => referer.includes(p) || origin.includes(p))
  ) {
    return forbidden();
  }

  // 2. Allow verified search engine & social preview bots
  if (ALLOWED_BOTS.some((bot) => uaLower.includes(bot))) {
    return NextResponse.next();
  }

  // 3. Block missing/empty User-Agent or known scraper/cloner User-Agents
  if (!ua || ua.length < 10 || BLOCKED_AGENTS.some((bad) => uaLower.includes(bad))) {
    return forbidden();
  }

  // 4. Detect spoofed browser User-Agents used by server-side website cloners
  const accept = (req.headers.get("accept") || "").toLowerCase();
  const isHtmlNavigation =
    accept.includes("text/html") ||
    (!pathname.includes(".") && !pathname.startsWith("/_next/"));

  if (isHtmlNavigation) {
    const acceptLang = req.headers.get("accept-language");
    const secFetchMode = req.headers.get("sec-fetch-mode");

    // All real browsers send Accept-Language on page navigations
    if (!acceptLang) {
      return forbidden();
    }

    // Modern Chromium / Firefox browsers always send Sec-Fetch-Mode on HTTPS navigations;
    // spoofed Mozilla/5.0 Chrome/Firefox cloner scripts typically omit Sec-Fetch-* headers.
    const claimsChromeOrFirefox =
      (uaLower.includes("chrome/") || uaLower.includes("firefox/") || uaLower.includes("edg/")) &&
      !uaLower.includes("crios") &&
      !uaLower.includes("fxios");

    if (claimsChromeOrFirefox && !secFetchMode) {
      return forbidden();
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Run on all pages and public assets except Next.js static chunks/images
     * so cloners are blocked at the entry HTML and asset layer.
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
