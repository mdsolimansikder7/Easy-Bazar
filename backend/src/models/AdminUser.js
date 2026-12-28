import mongoose from "mongoose";

const adminUserSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: "", trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, default: "Staff" },
    address: { type: String, default: "" },
    avatar: { type: String, default: "" },
    active: { type: Boolean, default: true },
    tempAccessDuration: { type: String, default: "Unlimited" },
    tempAccessUntil: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.AdminUser || mongoose.model("AdminUser", adminUserSchema);
