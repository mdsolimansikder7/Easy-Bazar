import mongoose from "mongoose";

const chatMessageSchema = new mongoose.Schema(
  {
    sender: { type: String, enum: ["customer", "ai", "staff"], required: true },
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const chatConversationSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true },
    customerPhone: { type: String, default: "" },
    ipAddress: { type: String, default: "103.145.78.22" },
    mode: { type: String, enum: ["ai", "human"], default: "ai" },
    unreadCount: { type: Number, default: 0 },
    lastMessage: { type: String, default: "" },
    lastMessageAt: { type: Date, default: Date.now },
    messages: { type: [chatMessageSchema], default: [] },
  },
  { timestamps: true }
);

const notificationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    message: { type: String, default: "" },
    orderNumber: { type: String, default: "" },
    customerName: { type: String, default: "" },
    customerPhone: { type: String, default: "" },
    total: { type: Number, default: 0 },
    zone: { type: String, default: "Inside Dhaka City" },
    fraudScore: { type: Number, default: null },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const ChatConversation =
  mongoose.models.ChatConversation ||
  mongoose.model("ChatConversation", chatConversationSchema);
export const Notification =
  mongoose.models.Notification || mongoose.model("Notification", notificationSchema);
