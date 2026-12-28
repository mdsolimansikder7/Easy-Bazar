import mongoose from "mongoose";

const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "singleton", unique: true },
    general: { type: mongoose.Schema.Types.Mixed, default: {} },
    logo: { type: mongoose.Schema.Types.Mixed, default: {} },
    header: { type: mongoose.Schema.Types.Mixed, default: {} },
    storeInfo: { type: mongoose.Schema.Types.Mixed, default: {} },
    shop: { type: mongoose.Schema.Types.Mixed, default: {} },
    shipping: { type: mongoose.Schema.Types.Mixed, default: {} },
    payments: { type: mongoose.Schema.Types.Mixed, default: {} },
    invoiceLabels: { type: mongoose.Schema.Types.Mixed, default: {} },
    seo: { type: mongoose.Schema.Types.Mixed, default: {} },
    security: { type: mongoose.Schema.Types.Mixed, default: {} },
    checkout: { type: mongoose.Schema.Types.Mixed, default: {} },
    maintenance: { type: mongoose.Schema.Types.Mixed, default: {} },
    backups: { type: mongoose.Schema.Types.Mixed, default: {} },
    footer: { type: mongoose.Schema.Types.Mixed, default: {} },
    sliderOptions: { type: mongoose.Schema.Types.Mixed, default: {} },
    comboCarousel: { type: mongoose.Schema.Types.Mixed, default: {} },
    reviewSettings: { type: mongoose.Schema.Types.Mixed, default: {} },
    couponSettings: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

const integrationSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "singleton", unique: true },
    payments: { type: mongoose.Schema.Types.Mixed, default: {} },
    email: { type: mongoose.Schema.Types.Mixed, default: {} },
    aiAssistant: { type: mongoose.Schema.Types.Mixed, default: {} },
    telegram: { type: mongoose.Schema.Types.Mixed, default: {} },
    couriers: { type: mongoose.Schema.Types.Mixed, default: {} },
    metaGtm: { type: mongoose.Schema.Types.Mixed, default: {} },
    verification: { type: mongoose.Schema.Types.Mixed, default: {} },
    productCatalog: { type: mongoose.Schema.Types.Mixed, default: {} },
    googleSignIn: { type: mongoose.Schema.Types.Mixed, default: {} },
    webhooks: { type: mongoose.Schema.Types.Mixed, default: {} },
    imgbb: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

const auditLogSchema = new mongoose.Schema(
  {
    channel: { type: String, default: "admin" },
    severity: { type: String, enum: ["Info", "Warning", "Error"], default: "Info" },
    action: { type: String, required: true },
    details: { type: String, default: "" },
    user: { type: String, default: "System" },
    ipAddress: { type: String, default: "" },
  },
  { timestamps: true }
);

export const SiteSettings =
  mongoose.models.SiteSettings || mongoose.model("SiteSettings", siteSettingsSchema);
export const IntegrationSettings =
  mongoose.models.IntegrationSettings ||
  mongoose.model("IntegrationSettings", integrationSettingsSchema);
export const AuditLog = mongoose.models.AuditLog || mongoose.model("AuditLog", auditLogSchema);
