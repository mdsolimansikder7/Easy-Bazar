import { AuditLog } from "../models/SystemModels.js";

export async function logAudit({
  channel = "admin",
  severity = "Info",
  action,
  details = "",
  user = "System",
  ipAddress = "",
}) {
  try {
    await AuditLog.create({
      channel,
      severity,
      action,
      details,
      user,
      ipAddress,
    });
  } catch (err) {
    console.error("[AuditLog Error]", err.message);
  }
}

export function slugify(text = "") {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
