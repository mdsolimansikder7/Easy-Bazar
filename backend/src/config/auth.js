import jwt from "jsonwebtoken";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";

let authInstance = null;

export function initBetterAuth(db) {
  if (authInstance) return authInstance;

  authInstance = betterAuth({
    database: mongodbAdapter(db),
    secret:
      process.env.BETTER_AUTH_SECRET ||
      "easy-bazar-better-auth-super-secret-key-change-in-prod-32chars",
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:5000",
    basePath: "/api/auth",
    trustedOrigins: [
      process.env.FRONTEND_URL || "http://localhost:3000",
      "http://localhost:3000",
      "http://127.0.0.1:3000",
    ],
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      minPasswordLength: 6,
    },
    user: {
      additionalFields: {
        username: { type: "string", required: false },
        phone: { type: "string", required: false },
        role: { type: "string", required: false, defaultValue: "Admin" },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24,
    },
  });

  return authInstance;
}

export function getBetterAuth() {
  if (!authInstance) {
    throw new Error("Better Auth has not been initialized yet.");
  }
  return authInstance;
}

export function signAdminJwt(payload) {
  const secret =
    process.env.JWT_SECRET || "easy-bazar-jwt-super-secret-key-change-in-production";
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
  return jwt.sign(payload, secret, { expiresIn });
}

export function verifyAdminJwt(token) {
  const secret =
    process.env.JWT_SECRET || "easy-bazar-jwt-super-secret-key-change-in-production";
  return jwt.verify(token, secret);
}
