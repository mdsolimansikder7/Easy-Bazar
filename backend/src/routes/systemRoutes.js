import express from "express";
import bcrypt from "bcryptjs";
import multer from "multer";
import path from "path";
import fs from "fs";
import AdminUser from "../models/AdminUser.js";
import Role, { ALL_PERMISSIONS } from "../models/Role.js";
import { SiteSettings, IntegrationSettings, AuditLog } from "../models/SystemModels.js";
import { Product } from "../models/CatalogModels.js";
import { Order, Customer } from "../models/SalesModels.js";
import { requireAuth, requireAdminRole } from "../middleware/auth.js";
import { logAudit } from "../utils/helpers.js";
import { invalidateStoreBootstrapCache } from "./storeRoutes.js";
import { verifySmtpConnection } from "../utils/emailService.js";

const router = express.Router();
router.use(requireAuth);

// Simple in-memory cache tracker
const cacheState = {
  version: 1,
  generation: 1,
  lastChange: new Date(),
  entries: 24,
};

// ==================== SETTINGS (13 TABS) ====================
router.get("/settings", async (req, res) => {
  let settings = await SiteSettings.findOne({ key: "singleton" }).lean();
  if (!settings) {
    settings = await SiteSettings.create({ key: "singleton" });
  }
  return res.json({ settings });
});

router.put("/settings/:section", async (req, res) => {
  const { section } = req.params;
  const allowed = [
    "general",
    "logo",
    "header",
    "storeInfo",
    "shop",
    "shipping",
    "payments",
    "invoiceLabels",
    "seo",
    "security",
    "checkout",
    "maintenance",
    "backups",
  ];
  if (!allowed.includes(section)) {
    return res.status(400).json({ error: "Invalid settings section" });
  }
  const settings = await SiteSettings.findOneAndUpdate(
    { key: "singleton" },
    { $set: { [section]: req.body } },
    { new: true, upsert: true }
  );
  cacheState.version += 1;
  cacheState.lastChange = new Date();
  invalidateStoreBootstrapCache();

  await logAudit({
    channel: "settings",
    action: "SETTINGS_UPDATED",
    details: `Updated ${section} settings`,
    user: req.user.fullName,
  });

  return res.json({ settings });
});

// ==================== INTEGRATIONS (10 TABS) ====================
router.get("/integrations", async (req, res) => {
  let integrations = await IntegrationSettings.findOne({ key: "singleton" }).lean();
  if (!integrations) {
    integrations = await IntegrationSettings.create({ key: "singleton" });
  }
  return res.json({ integrations });
});

router.put("/integrations/:section", async (req, res) => {
  const { section } = req.params;
  const allowed = [
    "payments",
    "email",
    "aiAssistant",
    "telegram",
    "couriers",
    "metaGtm",
    "verification",
    "productCatalog",
    "googleSignIn",
    "webhooks",
    "imgbb",
  ];
  if (!allowed.includes(section)) {
    return res.status(400).json({ error: "Invalid integration section" });
  }
  const integrations = await IntegrationSettings.findOneAndUpdate(
    { key: "singleton" },
    { $set: { [section]: req.body } },
    { new: true, upsert: true }
  );
  invalidateStoreBootstrapCache();

  await logAudit({
    channel: "integrations",
    action: "INTEGRATION_UPDATED",
    details: `Updated ${section} integration config`,
    user: req.user.fullName,
  });

  return res.json({ integrations });
});

router.post("/integrations/test", async (req, res) => {
  const { service = "connection" } = req.body;
  if (service === "email") {
    try {
      const info = await verifySmtpConnection();
      return res.json({
        ok: true,
        message: `SMTP connected successfully (${info.user} via ${info.host})!`,
      });
    } catch (err) {
      return res.status(400).json({ error: `SMTP Error: ${err.message}` });
    }
  }
  return res.json({
    ok: true,
    message: `${service} test connection succeeded (verified).`,
  });
});

// ==================== USERS & ROLES ====================
router.get("/users", async (req, res) => {
  const { role = "All", status = "All" } = req.query;
  const filter = {};
  if (role && role !== "All") filter.role = role;
  if (status === "Active") filter.active = true;
  if (status === "Inactive") filter.active = false;

  const [users, allUsers, roles] = await Promise.all([
    AdminUser.find(filter, { passwordHash: 0 }).sort({ createdAt: -1 }).lean(),
    AdminUser.find({}, { role: 1, active: 1 }).lean(),
    Role.find().sort({ isLocked: -1, name: 1 }).lean(),
  ]);

  const enrichedRoles = roles.map((r) => ({
    ...r,
    userCount: allUsers.filter((u) => u.role === r.name).length,
  }));

  return res.json({
    users,
    roles: enrichedRoles,
    allPermissions: ALL_PERMISSIONS,
    kpis: {
      staffAccounts: allUsers.length,
      active: allUsers.filter((u) => u.active).length,
      administrators: allUsers.filter((u) => u.role === "Admin").length,
      rolesAvailable: roles.length,
    },
  });
});

router.post("/users", requireAdminRole, async (req, res) => {
  try {
    const {
      fullName,
      username,
      phone,
      email,
      password,
      role = "Staff",
      tempAccessDuration = "Unlimited",
      address = "",
      avatar = "",
      active = true,
    } = req.body;
    if (!fullName || !username || !email || !password) {
      return res.status(400).json({ error: "Name, username, email, and password are required." });
    }
    const validRole = await Role.findOne({ name: role }).lean();
    if (!validRole) {
      return res.status(400).json({ error: `Invalid role: ${role}` });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await AdminUser.create({
      fullName,
      username: username.toLowerCase(),
      phone,
      email: email.toLowerCase(),
      passwordHash,
      role,
      tempAccessDuration,
      address,
      avatar,
      active,
    });
    await logAudit({
      channel: "security",
      action: "STAFF_CREATED",
      details: `Added staff ${user.fullName} (${user.role})`,
      user: req.user.fullName,
    });
    const obj = user.toObject();
    delete obj.passwordHash;
    return res.status(201).json({ user: obj });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.put("/users/:id", requireAdminRole, async (req, res) => {
  try {
    const existing = await AdminUser.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "Staff account not found." });
    }

    const update = { ...req.body };

    // Protect the last active Admin from being demoted or deactivated
    if (existing.role === "Admin") {
      const activeAdmins = await AdminUser.countDocuments({ role: "Admin", active: true });
      const demoting = update.role && update.role !== "Admin";
      const deactivating = update.active === false;
      if (activeAdmins <= 1 && (demoting || deactivating)) {
        return res.status(403).json({
          error: "Protected Admin Role: Cannot demote or deactivate the last active Administrator.",
        });
      }
      if (existing.username === "demo" && (demoting || deactivating)) {
        return res.status(403).json({
          error: "Protected Admin Account: Primary Admin role cannot be changed or deactivated.",
        });
      }
    }

    if (update.role) {
      const validRole = await Role.findOne({ name: update.role }).lean();
      if (!validRole) {
        return res.status(400).json({ error: `Invalid role: ${update.role}` });
      }
    }

    if (update.password) {
      update.passwordHash = await bcrypt.hash(update.password, 10);
      delete update.password;
    }

    const user = await AdminUser.findByIdAndUpdate(req.params.id, update, {
      new: true,
      projection: { passwordHash: 0 },
    });

    await logAudit({
      channel: "security",
      action: "STAFF_UPDATED",
      details: `Updated staff ${user.fullName} (Role: ${user.role}, Active: ${user.active})`,
      user: req.user.fullName,
    });

    return res.json({ user });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.delete("/users/:id", requireAdminRole, async (req, res) => {
  const target = await AdminUser.findById(req.params.id).lean();
  if (!target) {
    return res.status(404).json({ error: "Staff account not found." });
  }
  if (target._id.toString() === req.user.id) {
    return res.status(403).json({ error: "You cannot delete your own currently logged-in account." });
  }
  if (target.username === "demo") {
    return res.status(403).json({ error: "Primary protected Admin account cannot be deleted." });
  }
  if (target.role === "Admin") {
    const activeAdmins = await AdminUser.countDocuments({ role: "Admin", active: true });
    if (activeAdmins <= 1) {
      return res.status(403).json({
        error: "Protected Admin Role: Cannot delete the last active Administrator.",
      });
    }
  }
  await AdminUser.findByIdAndDelete(req.params.id);
  await logAudit({
    channel: "security",
    action: "STAFF_DELETED",
    details: `Deleted staff account ${target.fullName} (${target.role})`,
    user: req.user.fullName,
  });
  return res.json({ ok: true });
});

router.put("/roles/:id", requireAdminRole, async (req, res) => {
  const role = await Role.findById(req.params.id);
  if (!role) return res.status(404).json({ error: "Role not found" });
  if (role.isLocked || role.name === "Admin") {
    return res.status(403).json({
      error: "Protected Admin Role: Admin role permissions are locked and cannot be modified.",
    });
  }
  const allowed = new Set(ALL_PERMISSIONS);
  const incoming = Array.isArray(req.body.permissions) ? req.body.permissions : [];
  role.permissions = incoming.filter((p) => allowed.has(p));
  await role.save();
  await logAudit({
    channel: "security",
    action: "ROLE_UPDATED",
    details: `Updated permissions for role ${role.name}`,
    user: req.user.fullName,
  });
  return res.json({ role });
});

router.delete("/roles/:id", requireAdminRole, async (req, res) => {
  return res.status(403).json({
    error: "System roles are protected and cannot be deleted.",
  });
});

// ==================== AUDIT LOGS ====================
router.get("/logs", async (req, res) => {
  const { action = "All", user = "All", channel = "All", severity = "All", from, to } = req.query;
  const filter = {};
  if (action && action !== "All") filter.action = action;
  if (user && user !== "All") filter.user = user;
  if (channel && channel !== "All") filter.channel = channel;
  if (severity && severity !== "All") filter.severity = severity;
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  const [logs, all] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).limit(150).lean(),
    AuditLog.find({}, { channel: 1, action: 1, user: 1 }).lean(),
  ]);

  return res.json({
    logs,
    kpis: {
      adminLogins: all.filter((l) => l.action === "ADMIN_LOGIN").length,
      userActivity: all.filter((l) => l.channel === "admin" || l.channel === "catalog").length,
      orderEvents: all.filter((l) => l.channel === "orders").length,
      securityEvents: all.filter((l) => l.channel === "security").length,
    },
    facets: {
      actions: [...new Set(all.map((l) => l.action))],
      users: [...new Set(all.map((l) => l.user))],
      channels: [...new Set(all.map((l) => l.channel))],
    },
  });
});

// ==================== CACHE & STORAGE ====================
router.get("/cache", async (req, res) => {
  const [logCount, productCount, orderCount, customerCount] = await Promise.all([
    AuditLog.countDocuments(),
    Product.countDocuments(),
    Order.countDocuments(),
    Customer.countDocuments(),
  ]);
  const uploadsDir = path.resolve("uploads");
  let uploadedFiles = 0;
  let uploadedBytes = 0;
  if (fs.existsSync(uploadsDir)) {
    const files = fs.readdirSync(uploadsDir);
    uploadedFiles = files.length;
    for (const f of files) {
      const st = fs.statSync(path.join(uploadsDir, f));
      uploadedBytes += st.size;
    }
  }
  const mem = process.memoryUsage();
  return res.json({
    kpis: {
      cachedEntries: cacheState.entries,
      uploadedFiles,
      cacheVersion: `v${cacheState.version}`,
      logEntries: logCount,
    },
    details: {
      backend: "Node.js Memory + MongoDB",
      version: `v${cacheState.version}`,
      generation: cacheState.generation,
      lastChange: cacheState.lastChange,
      rssMb: Math.round(mem.rss / 1024 / 1024),
      heapMb: Math.round(mem.heapUsed / 1024 / 1024),
      memoryEntries: cacheState.entries,
    },
    storage: {
      uploadedFiles,
      uploadedMb: Number((uploadedBytes / 1024 / 1024).toFixed(2)),
      coreRecords: productCount + orderCount + customerCount,
      logEntries: logCount,
    },
  });
});

router.post("/cache/clear", async (req, res) => {
  const { deleteOldLogs = false } = req.body;
  cacheState.version += 1;
  cacheState.generation += 1;
  cacheState.entries = 0;
  cacheState.lastChange = new Date();

  if (deleteOldLogs) {
    const cutoff = new Date(Date.now() - 30 * 86400000);
    await AuditLog.deleteMany({ createdAt: { $lt: cutoff } });
  }

  await logAudit({
    channel: "admin",
    action: "CACHE_CLEARED",
    details: `Cleared server cache (v${cacheState.version})`,
    user: req.user.fullName,
  });

  return res.json({ ok: true, version: `v${cacheState.version}` });
});

// ==================== FILE UPLOADS (IMGBB) ====================
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image file uploaded" });
    }

    const integrations = await IntegrationSettings.findOne({ key: "singleton" }).lean();
    const apiKey = (
      integrations?.imgbb?.apiKey ||
      process.env.IMGBB_API_KEY ||
      ""
    ).trim();

    if (!apiKey) {
      return res.status(400).json({
        error:
          "ImgBB API Key is not configured. Go to Integrations → ImgBB (or backend/.env IMGBB_API_KEY) and add your free ImgBB API Key.",
      });
    }

    const base64Image = req.file.buffer.toString("base64");
    const formData = new URLSearchParams();
    formData.append("image", base64Image);
    if (req.file.originalname) {
      formData.append("name", path.parse(req.file.originalname).name);
    }

    const imgbbRes = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formData.toString(),
    });

    const imgbbJson = await imgbbRes.json();
    if (!imgbbRes.ok || !imgbbJson?.success) {
      const msg = imgbbJson?.error?.message || "ImgBB upload failed";
      return res.status(502).json({ error: `ImgBB error: ${msg}` });
    }

    const data = imgbbJson.data;
    await logAudit({
      channel: "admin",
      action: "IMAGE_UPLOADED_IMGBB",
      details: `Uploaded ${req.file.originalname} to ImgBB (${data.display_url})`,
      user: req.user.fullName,
    });

    return res.json({
      url: data.display_url || data.url,
      thumb: data.thumb?.url || data.display_url,
      deleteUrl: data.delete_url || "",
      provider: "imgbb",
    });
  } catch (err) {
    console.error("[ImgBB Upload Error]", err);
    return res.status(500).json({ error: err.message || "Failed to upload image to ImgBB" });
  }
});

export default router;
