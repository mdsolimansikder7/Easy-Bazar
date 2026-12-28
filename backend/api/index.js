import { getApp } from "../src/app.js";

export default async function handler(req, res) {
  try {
    const app = await getApp();
    return app(req, res);
  } catch (err) {
    console.error("[Vercel Handler Error]", err);
    return res.status(500).json({
      error: "Server initialization failed",
      message: err?.message || "Unknown error",
    });
  }
}
