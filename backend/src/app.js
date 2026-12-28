import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import path from "path";
import { toNodeHandler } from "better-auth/node";
import { connectDatabase, getDbInfo } from "./config/db.js";
import { initBetterAuth } from "./config/auth.js";
import { seedDatabaseIfEmpty } from "./seed.js";

import authRoutes from "./routes/authRoutes.js";
import overviewRoutes from "./routes/overviewRoutes.js";
import salesRoutes from "./routes/salesRoutes.js";
import catalogRoutes from "./routes/catalogRoutes.js";
import contentRoutes from "./routes/contentRoutes.js";
import systemRoutes from "./routes/systemRoutes.js";
import storeRoutes from "./routes/storeRoutes.js";

let authInstance = null;
let initPromise = null;

export async function ensureInitialized() {
  if (authInstance) return authInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const { db } = await connectDatabase();
    const auth = initBetterAuth(db);
    await seedDatabaseIfEmpty();
    authInstance = auth;
    return auth;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

function buildAllowedOrigins() {
  const envOrigins = (process.env.FRONTEND_URL || "")
    .split(",")
    .map((o) => o.trim().replace(/\/$/, ""))
    .filter(Boolean);
  return new Set([
    ...envOrigins,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ]);
}

const app = express();
app.set("trust proxy", 1);

const allowedOrigins = buildAllowedOrigins();
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const clean = origin.replace(/\/$/, "");
      if (allowedOrigins.has(clean) || clean.endsWith(".vercel.app")) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

if (!process.env.VERCEL) {
  app.use(morgan("dev"));
}

app.use(cookieParser());

// Ensure MongoDB + Better Auth + Seed are ready before handling requests
app.use(async (req, res, next) => {
  try {
    await ensureInitialized();
    next();
  } catch (err) {
    next(err);
  }
});

// Mount Better Auth handler BEFORE express.json()
app.all("/api/auth/*splat", async (req, res, next) => {
  try {
    const auth = await ensureInitialized();
    return toNodeHandler(auth)(req, res);
  } catch (err) {
    next(err);
  }
});

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.resolve("uploads")));

// Root & Health check
app.get("/", (req, res) => {
  res.json({
    status: "ok",
    app: "Easy Bazar Backend API",
    health: "/api/health",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    app: "Easy Bazar Admin API",
    auth: "Better Auth + JWT",
    db: getDbInfo(),
    timestamp: new Date().toISOString(),
  });
});

// Public Storefront API routes
app.use("/api/store", storeRoutes);

// Admin API routes
app.use("/api/admin-auth", authRoutes);
app.use("/api/overview", overviewRoutes);
app.use("/api/sales", salesRoutes);
app.use("/api/catalog", catalogRoutes);
app.use("/api/content", contentRoutes);
app.use("/api/system", systemRoutes);

app.use((err, req, res, next) => {
  console.error("[Unhandled Error]", err);
  res.status(500).json({ error: err.message || "Internal server error" });
});

export default app;
