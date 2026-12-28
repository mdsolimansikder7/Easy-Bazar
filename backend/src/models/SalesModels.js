import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: String, default: "" },
    name: { type: String, required: true },
    variant: { type: String, default: "" },
    qty: { type: Number, default: 1 },
    unitPrice: { type: Number, default: 0 },
    subtotal: { type: Number, default: 0 },
    image: { type: String, default: "" },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    items: { type: [orderItemSchema], default: [] },
    customerName: { type: String, required: true },
    customerPhone: { type: String, required: true },
    customerEmail: { type: String, default: "" },
    deliveryAddress: { type: String, default: "" },
    deliveryZone: {
      type: String,
      enum: ["Inside Dhaka City", "Outside Dhaka City"],
      default: "Inside Dhaka City",
    },
    customerNote: { type: String, default: "" },
    staffNote: { type: String, default: "" },
    ipAddress: { type: String, default: "103.120.44.18" },
    source: {
      type: String,
      enum: ["Website", "POS", "Landing Page"],
      default: "Website",
    },
    status: {
      type: String,
      enum: [
        "Pending",
        "Confirmed",
        "On Hold",
        "Shipped",
        "Delivered",
        "Cancelled",
        "Returned",
      ],
      default: "Pending",
    },
    paymentMethod: { type: String, default: "Cash on Delivery (COD)" },
    paymentStatus: {
      type: String,
      enum: ["Unpaid", "Partial", "Paid", "Refunded"],
      default: "Unpaid",
    },
    paidAmount: { type: Number, default: 0 },
    transactionId: { type: String, default: "" },
    deliveryCharge: { type: Number, default: 60 },
    discount: { type: Number, default: 0 },
    subtotal: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    due: { type: Number, default: 0 },
    courierRatio: {
      total: { type: Number, default: 12 },
      delivered: { type: Number, default: 11 },
      returned: { type: Number, default: 1 },
      rate: { type: Number, default: 92 },
    },
    courier: {
      provider: { type: String, default: "Steadfast" },
      consignmentId: { type: String, default: "" },
      status: { type: String, default: "Not Dispatched" },
      dispatchedAt: { type: Date, default: null },
    },
    statusHistory: {
      type: [
        {
          status: String,
          note: String,
          changedBy: String,
          at: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

const incompleteCheckoutSchema = new mongoose.Schema(
  {
    checkoutId: { type: String, required: true, unique: true },
    customerName: { type: String, default: "Guest" },
    customerPhone: { type: String, default: "" },
    deliveryAddress: { type: String, default: "" },
    items: { type: [orderItemSchema], default: [] },
    total: { type: Number, default: 0 },
    source: { type: String, default: "Website" },
    status: {
      type: String,
      enum: ["Not ordered yet", "Converted"],
      default: "Not ordered yet",
    },
    note: { type: String, default: "" },
    convertedOrderId: { type: String, default: "" },
    courierRatio: {
      total: { type: Number, default: 8 },
      delivered: { type: Number, default: 7 },
      returned: { type: Number, default: 1 },
      rate: { type: Number, default: 88 },
    },
    startedAt: { type: Date, default: Date.now },
    lastActivityAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const returnRequestSchema = new mongoose.Schema(
  {
    returnNo: { type: String, required: true, unique: true },
    orderNumber: { type: String, required: true },
    orderId: { type: String, default: "" },
    customerName: { type: String, required: true },
    customerPhone: { type: String, default: "" },
    reason: { type: String, required: true },
    amount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected", "Refunded"],
      default: "Pending",
    },
    note: { type: String, default: "" },
  },
  { timestamps: true }
);

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, unique: true, sparse: true, trim: true },
    email: { type: String, default: "", trim: true, lowercase: true },
    district: { type: String, default: "Dhaka" },
    address: { type: String, default: "" },
    totalOrders: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    lastOrderAt: { type: Date, default: Date.now },
    courierRatio: {
      total: { type: Number, default: 10 },
      delivered: { type: Number, default: 9 },
      returned: { type: Number, default: 1 },
      rate: { type: Number, default: 90 },
    },
  },
  { timestamps: true }
);

const blockedCustomerSchema = new mongoose.Schema(
  {
    phone: { type: String, default: "" },
    ipAddress: { type: String, default: "" },
    reason: { type: String, required: true },
    duration: { type: String, default: "Permanent" },
    blockedUntil: { type: Date, default: null },
    status: { type: String, enum: ["Active", "Expired"], default: "Active" },
    orderNumber: { type: String, default: "" },
  },
  { timestamps: true }
);

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, default: "" },
    categoryName: { type: String, default: "All Categories" },
    type: { type: String, enum: ["percentage", "fixed"], default: "percentage" },
    value: { type: Number, required: true },
    minOrder: { type: Number, default: 0 },
    maxDiscount: { type: Number, default: 0 },
    usageLimit: { type: Number, default: 100 },
    usedCount: { type: Number, default: 0 },
    expiresAt: { type: Date, default: null },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);
export const IncompleteCheckout =
  mongoose.models.IncompleteCheckout ||
  mongoose.model("IncompleteCheckout", incompleteCheckoutSchema);
export const ReturnRequest =
  mongoose.models.ReturnRequest || mongoose.model("ReturnRequest", returnRequestSchema);
export const Customer = mongoose.models.Customer || mongoose.model("Customer", customerSchema);
export const BlockedCustomer =
  mongoose.models.BlockedCustomer || mongoose.model("BlockedCustomer", blockedCustomerSchema);
export const Coupon = mongoose.models.Coupon || mongoose.model("Coupon", couponSchema);
