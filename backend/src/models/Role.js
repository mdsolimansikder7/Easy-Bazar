import mongoose from "mongoose";

export const ALL_PERMISSIONS = [
  "dashboard:view",
  "reports:view",
  "chat:view",
  "chat:manage",
  "catalog:view",
  "catalog:manage",
  "orders:view",
  "orders:manage",
  "customers:view",
  "customers:manage",
  "content:view",
  "content:manage",
  "settings:view",
  "settings:manage",
  "logs:view",
];

const roleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: "" },
    isLocked: { type: Boolean, default: false },
    permissions: { type: [String], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.Role || mongoose.model("Role", roleSchema);
