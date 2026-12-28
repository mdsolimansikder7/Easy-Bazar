import express from "express";
import bcrypt from "bcryptjs";
import AdminUser from "../models/AdminUser.js";
import Role from "../models/Role.js";
import { getBetterAuth, signAdminJwt } from "../config/auth.js";
import { requireAuth } from "../middleware/auth.js";
import { logAudit } from "../utils/helpers.js";

const router = express.Router();

// POST /api/admin-auth/login
// Supports Email, Username, or Mobile Number + Password.
// Creates a Better Auth session AND signs a JWT token for dual verification.
router.post("/login", async (req, res) => {
  try {
    const { identifier, email, password } = req.body;
    const loginId = (identifier || email || "").trim();

    if (!loginId || !password) {
      return res.status(400).json({ error: "Email/Username/Phone and password are required." });
    }

    const user = await AdminUser.findOne({
      $or: [
        { email: loginId.toLowerCase() },
        { username: loginId.toLowerCase() },
        { phone: loginId },
      ],
    });

    if (!user) {
      await logAudit({
        channel: "security",
        severity: "Warning",
        action: "LOGIN_FAILED",
        details: `Unknown identifier: ${loginId}`,
        user: loginId,
        ipAddress: req.ip,
      });
      return res.status(401).json({ error: "Invalid credentials." });
    }

    if (!user.active) {
      return res.status(403).json({ error: "This account has been deactivated." });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      await logAudit({
        channel: "security",
        severity: "Warning",
        action: "LOGIN_FAILED",
        details: `Incorrect password for ${user.email}`,
        user: user.email,
        ipAddress: req.ip,
      });
      return res.status(401).json({ error: "Incorrect password.", isAdminAccount: true });
    }

    // Attempt Better Auth sign-in (and sync user if needed) so Better Auth session cookie is also established
    let betterAuthHeaders = null;
    try {
      const auth = getBetterAuth();
      const signInRes = await auth.api.signInEmail({
        body: { email: user.email, password },
        asResponse: true,
      });
      if (signInRes?.headers) {
        const setCookie = signInRes.headers.getSetCookie?.() || [];
        if (setCookie.length) {
          betterAuthHeaders = setCookie;
        }
      }
    } catch {
      try {
        const auth = getBetterAuth();
        await auth.api.signUpEmail({
          body: {
            email: user.email,
            password,
            name: user.fullName,
            username: user.username,
            phone: user.phone,
            role: user.role,
          },
        });
      } catch {
        // Better Auth user may already exist with different password; JWT still verifies
      }
    }

    if (betterAuthHeaders) {
      res.setHeader("Set-Cookie", betterAuthHeaders);
    }

    // Sign JWT token
    const roleDoc = await Role.findOne({ name: user.role }).lean();
    const token = signAdminJwt({
      sub: user._id.toString(),
      email: user.email,
      username: user.username,
      name: user.fullName,
      role: user.role,
    });

    // Set HttpOnly JWT cookie (cross-site compatible on Vercel HTTPS)
    const isProd = process.env.NODE_ENV === "production" || !!process.env.VERCEL;
    res.cookie("eb_jwt", token, {
      httpOnly: true,
      sameSite: isProd ? "none" : "lax",
      secure: isProd,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    user.lastLoginAt = new Date();
    await user.save();

    await logAudit({
      channel: "auth",
      severity: "Info",
      action: "ADMIN_LOGIN",
      details: `${user.fullName} (${user.role}) signed in via Better Auth + JWT`,
      user: user.fullName,
      ipAddress: req.ip,
    });

    return res.json({
      token,
      user: {
        id: user._id.toString(),
        fullName: user.fullName,
        username: user.username,
        email: user.email,
        phone: user.phone,
        address: user.address,
        avatar: user.avatar,
        role: user.role,
        permissions: roleDoc?.permissions || ["*"],
      },
    });
  } catch (err) {
    console.error("[Login Error]", err);
    return res.status(500).json({ error: "Login failed." });
  }
});

// GET /api/admin-auth/me
router.get("/me", requireAuth, async (req, res) => {
  return res.json({ user: req.user });
});

// POST /api/admin-auth/logout
router.post("/logout", async (req, res) => {
  res.clearCookie("eb_jwt");
  res.clearCookie("better-auth.session_token");
  return res.json({ ok: true });
});

// PUT /api/admin-auth/profile
router.put("/profile", requireAuth, async (req, res) => {
  try {
    const { fullName, username, phone, email, address, avatar } = req.body;
    const user = await AdminUser.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    if (fullName) user.fullName = fullName;
    if (username) user.username = username.toLowerCase();
    if (phone !== undefined) user.phone = phone;
    if (email) user.email = email.toLowerCase();
    if (address !== undefined) user.address = address;
    if (avatar !== undefined) user.avatar = avatar;
    await user.save();

    await logAudit({
      channel: "admin",
      severity: "Info",
      action: "PROFILE_UPDATED",
      details: `Updated profile for ${user.email}`,
      user: req.user.fullName,
    });

    return res.json({
      user: {
        id: user._id.toString(),
        fullName: user.fullName,
        username: user.username,
        email: user.email,
        phone: user.phone,
        address: user.address,
        avatar: user.avatar,
        role: user.role,
      },
    });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

// PUT /api/admin-auth/change-password
router.put("/change-password", requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res
        .status(400)
        .json({ error: "Current password and new password (min 6 chars) are required." });
    }
    const user = await AdminUser.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      return res.status(400).json({ error: "Current password is incorrect." });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();

    await logAudit({
      channel: "security",
      severity: "Info",
      action: "PASSWORD_CHANGED",
      details: `Password updated for ${user.email}`,
      user: req.user.fullName,
    });

    return res.json({ ok: true, message: "Password updated successfully." });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

export default router;
