import { fromNodeHeaders } from "better-auth/node";
import { getBetterAuth, verifyAdminJwt } from "../config/auth.js";
import AdminUser from "../models/AdminUser.js";
import Role from "../models/Role.js";

export async function requireAuth(req, res, next) {
  try {
    let jwtPayload = null;
    let betterAuthSession = null;

    // 1. Verify JWT token (from Authorization: Bearer <token> or eb_jwt cookie)
    const authHeader = req.headers.authorization || "";
    const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
    const cookieToken = req.cookies?.eb_jwt || null;
    const token = bearerToken || cookieToken;

    if (token) {
      try {
        jwtPayload = verifyAdminJwt(token);
      } catch {
        jwtPayload = null;
      }
    }

    // 2. Verify Better Auth session
    try {
      const auth = getBetterAuth();
      const sessionResult = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
      });
      if (sessionResult?.user) {
        betterAuthSession = sessionResult;
      }
    } catch {
      betterAuthSession = null;
    }

    if (!jwtPayload && !betterAuthSession) {
      return res.status(401).json({
        error: "Unauthorized",
        message: "Valid Better Auth session or JWT token is required.",
      });
    }

    const email = jwtPayload?.email || betterAuthSession?.user?.email;
    if (!email) {
      return res.status(401).json({ error: "Unauthorized", message: "No account identity found." });
    }

    const adminUser = await AdminUser.findOne({ email: email.toLowerCase() }).lean();
    if (!adminUser) {
      return res.status(403).json({
        error: "Forbidden",
        message: "Admin account not found. Access denied.",
      });
    }

    if (!adminUser.active) {
      return res.status(403).json({ error: "Account is deactivated." });
    }

    const roleName = adminUser.role;
    const roleDoc = await Role.findOne({ name: roleName }).lean();

    req.user = {
      id: adminUser._id.toString(),
      fullName: adminUser.fullName || jwtPayload?.name || "Admin",
      username: adminUser.username,
      email: adminUser.email,
      phone: adminUser.phone || "",
      address: adminUser.address || "",
      avatar: adminUser.avatar || "",
      role: roleName,
      isDemo: roleName === "Demo Admin",
      isLockedRole: !!roleDoc?.isLocked || roleName === "Admin",
      permissions: roleName === "Admin" ? ["*"] : roleDoc?.permissions || [],
      authVerifiedBy:
        betterAuthSession && jwtPayload
          ? "better-auth+jwt"
          : jwtPayload
          ? "jwt"
          : "better-auth",
    };

    // Global Read-Only Guard for Demo Admin accounts:
    // Allow viewing everything (GET/HEAD/OPTIONS) and logging out, block all writes/changes.
    const isWriteMethod = !["GET", "HEAD", "OPTIONS"].includes(req.method.toUpperCase());
    const isLogoutRoute = req.originalUrl?.includes("/logout");
    if (req.user.isDemo && isWriteMethod && !isLogoutRoute) {
      return res.status(403).json({
        error: "Demo Mode: এই অ্যাকাউন্টটি শুধু দেখার জন্য — কোনো পরিবর্তন সেভ হবে না।",
        demoMode: true,
      });
    }

    next();
  } catch (err) {
    console.error("[Auth Middleware Error]", err);
    return res.status(401).json({ error: "Authentication verification failed." });
  }
}

export function requireAdminRole(req, res, next) {
  if (req.user?.role === "Admin") {
    return next();
  }
  return res.status(403).json({
    error: "Forbidden",
    message: "This action is protected and restricted to the Admin role only.",
  });
}

export function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (req.user?.role === "Admin" || allowedRoles.includes(req.user?.role)) {
      return next();
    }
    return res.status(403).json({
      error: "Forbidden",
      message: `Access denied for role "${req.user?.role || "Unknown"}".`,
    });
  };
}

export function requirePermission(permission) {
  return (req, res, next) => {
    const perms = req.user?.permissions || [];
    const altPerm = permission.includes(".")
      ? permission.replace(".", ":")
      : permission.replace(":", ".");
    if (
      req.user?.role === "Admin" ||
      perms.includes("*") ||
      perms.includes(permission) ||
      perms.includes(altPerm)
    ) {
      return next();
    }
    return res.status(403).json({
      error: "Forbidden",
      message: `Missing required permission: ${permission}`,
    });
  };
}
