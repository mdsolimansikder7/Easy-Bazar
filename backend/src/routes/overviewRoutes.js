import express from "express";
import { Order, Customer } from "../models/SalesModels.js";
import { Product } from "../models/CatalogModels.js";
import { ChatConversation, Notification } from "../models/CommunicationModels.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();
router.use(requireAuth);

// GET /api/overview/dashboard
router.get("/dashboard", async (req, res) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const last7d = new Date(now.getTime() - 7 * 86400000);
    const last14d = new Date(now.getTime() - 14 * 86400000);
    const last30d = new Date(now.getTime() - 30 * 86400000);

    const [orders, products, notifications, unreadChats] = await Promise.all([
      Order.find().sort({ createdAt: -1 }).lean(),
      Product.find().lean(),
      Notification.find().sort({ createdAt: -1 }).limit(5).lean(),
      ChatConversation.countDocuments({ unreadCount: { $gt: 0 } }),
    ]);

    const nonCancelled = (o) => o.status !== "Cancelled" && o.status !== "Returned";
    const sumTotal = (arr) => arr.reduce((s, o) => s + (o.total || 0), 0);
    const sumPaidRevenue = (arr) =>
      arr
        .filter((o) => o.status === "Delivered" || o.paymentStatus === "Paid")
        .reduce((s, o) => s + (o.total || 0), 0);

    const todayOrders = orders.filter((o) => new Date(o.createdAt) >= startOfToday && nonCancelled(o));
    const orders7d = orders.filter((o) => new Date(o.createdAt) >= last7d && nonCancelled(o));
    const orders30d = orders.filter((o) => new Date(o.createdAt) >= last30d && nonCancelled(o));

    const kpis = {
      salesToday: sumTotal(todayOrders),
      salesTodayCount: todayOrders.length,
      revenueToday: sumPaidRevenue(todayOrders),
      sales30d: sumTotal(orders30d),
      sales30dCount: orders30d.length,
      revenue30d: sumPaidRevenue(orders30d),
      sales7d: sumTotal(orders7d),
      sales7dCount: orders7d.length,
      revenue7d: sumPaidRevenue(orders7d),
      inCourier: orders.filter((o) => o.status === "Shipped").length,
      pendingOrders: orders.filter((o) => o.status === "Pending").length,
      delivered30d: orders.filter(
        (o) => o.status === "Delivered" && new Date(o.createdAt) >= last30d
      ).length,
      cancelled30d: orders.filter(
        (o) => o.status === "Cancelled" && new Date(o.createdAt) >= last30d
      ).length,
      lowStock: products.filter((p) => p.stock > 0 && p.stock <= 5).length,
      outOfStock: products.filter((p) => p.stock <= 0).length,
    };

    // 14-day sales chart
    const dailyMap = {};
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      dailyMap[key] = {
        date: key,
        label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        revenue: 0,
        orders: 0,
      };
    }
    for (const o of orders) {
      if (!nonCancelled(o)) continue;
      if (new Date(o.createdAt) < last14d) continue;
      const key = new Date(o.createdAt).toISOString().slice(0, 10);
      if (dailyMap[key]) {
        dailyMap[key].revenue += o.total || 0;
        dailyMap[key].orders += 1;
      }
    }
    const salesChart14d = Object.values(dailyMap);

    // Top 5 products (30d)
    const productAgg = {};
    for (const o of orders30d) {
      for (const item of o.items || []) {
        const key = item.name;
        if (!productAgg[key]) {
          productAgg[key] = { name: item.name, qty: 0, revenue: 0 };
        }
        productAgg[key].qty += item.qty || 1;
        productAgg[key].revenue += item.subtotal || (item.unitPrice || 0) * (item.qty || 1);
      }
    }
    const topProducts = Object.values(productAgg)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    const recentOrders = orders.slice(0, 10);

    return res.json({
      kpis,
      salesChart14d,
      topProducts,
      recentOrders,
      notifications,
      unreadChats,
      unreadNotifications: await Notification.countDocuments({ read: false }),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/overview/reports
router.get("/reports", async (req, res) => {
  try {
    const { preset = "30d", from, to } = req.query;
    const now = new Date();
    let startDate = new Date(now.getTime() - 30 * 86400000);
    let endDate = new Date(now.getTime() + 86400000);

    if (preset === "today") {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (preset === "7d") {
      startDate = new Date(now.getTime() - 7 * 86400000);
    } else if (preset === "14d") {
      startDate = new Date(now.getTime() - 14 * 86400000);
    } else if (preset === "30d") {
      startDate = new Date(now.getTime() - 30 * 86400000);
    } else if (preset === "this_month") {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (preset === "last_month") {
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      endDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (preset === "all") {
      startDate = new Date(2020, 0, 1);
    } else if (preset === "custom" && from) {
      startDate = new Date(from);
      if (to) {
        const t = new Date(to);
        t.setHours(23, 59, 59, 999);
        endDate = t;
      }
    }

    const orders = await Order.find({
      createdAt: { $gte: startDate, $lte: endDate },
    })
      .sort({ createdAt: 1 })
      .lean();

    const validOrders = orders.filter((o) => o.status !== "Cancelled" && o.status !== "Returned");
    const revenue = validOrders.reduce((s, o) => s + (o.total || 0), 0);
    const avgOrderValue = validOrders.length ? Math.round(revenue / validOrders.length) : 0;
    const discountsGiven = validOrders.reduce((s, o) => s + (o.discount || 0), 0);
    const deliveryCollected = validOrders.reduce((s, o) => s + (o.deliveryCharge || 0), 0);

    // Revenue per day
    const dayMap = {};
    for (const o of validOrders) {
      const k = new Date(o.createdAt).toISOString().slice(0, 10);
      if (!dayMap[k]) {
        dayMap[k] = {
          date: k,
          label: new Date(o.createdAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          }),
          revenue: 0,
          orders: 0,
        };
      }
      dayMap[k].revenue += o.total || 0;
      dayMap[k].orders += 1;
    }

    // By status
    const statusMap = {};
    for (const o of orders) {
      if (!statusMap[o.status]) statusMap[o.status] = { status: o.status, orders: 0, revenue: 0 };
      statusMap[o.status].orders += 1;
      statusMap[o.status].revenue += o.total || 0;
    }

    // By delivery zone
    const zoneMap = {
      "Inside Dhaka City": { zone: "Inside Dhaka City", orders: 0, revenue: 0 },
      "Outside Dhaka City": { zone: "Outside Dhaka City", orders: 0, revenue: 0 },
    };
    for (const o of validOrders) {
      const z = o.deliveryZone || "Inside Dhaka City";
      if (!zoneMap[z]) zoneMap[z] = { zone: z, orders: 0, revenue: 0 };
      zoneMap[z].orders += 1;
      zoneMap[z].revenue += o.total || 0;
    }

    // Top customers
    const custMap = {};
    for (const o of validOrders) {
      const k = o.customerPhone || o.customerName;
      if (!custMap[k]) {
        custMap[k] = {
          customer: o.customerName,
          phone: o.customerPhone,
          orders: 0,
          totalSpent: 0,
        };
      }
      custMap[k].orders += 1;
      custMap[k].totalSpent += o.total || 0;
    }

    // Top products
    const prodMap = {};
    for (const o of validOrders) {
      for (const item of o.items || []) {
        if (!prodMap[item.name]) {
          prodMap[item.name] = { product: item.name, qtySold: 0, revenue: 0 };
        }
        prodMap[item.name].qtySold += item.qty || 1;
        prodMap[item.name].revenue += item.subtotal || (item.unitPrice || 0) * (item.qty || 1);
      }
    }

    return res.json({
      kpis: {
        revenue,
        avgOrderValue,
        discountsGiven,
        deliveryCollected,
        totalOrders: orders.length,
      },
      revenuePerDay: Object.values(dayMap),
      salesByStatus: Object.values(statusMap),
      salesByZone: Object.values(zoneMap),
      topCustomers: Object.values(custMap)
        .sort((a, b) => b.totalSpent - a.totalSpent)
        .slice(0, 15),
      topProducts: Object.values(prodMap)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 15),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// NOTIFICATIONS
router.get("/notifications", async (req, res) => {
  try {
    const { filter = "all" } = req.query;
    const query = filter === "unread" ? { read: false } : {};
    const [items, totalCount, unreadCount] = await Promise.all([
      Notification.find(query).sort({ createdAt: -1 }).limit(100).lean(),
      Notification.countDocuments(),
      Notification.countDocuments({ read: false }),
    ]);
    return res.json({ items, totalCount, unreadCount });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.patch("/notifications/mark-all-read", async (req, res) => {
  await Notification.updateMany({ read: { $ne: true } }, { $set: { read: true } });
  return res.json({ ok: true, unreadCount: 0 });
});

router.patch("/notifications/:id/read", async (req, res) => {
  await Notification.findByIdAndUpdate(req.params.id, { read: true });
  return res.json({ ok: true });
});

// CHAT INBOX
router.get("/chats", async (req, res) => {
  try {
    const { tab = "all", q = "" } = req.query;
    const filter = {};
    if (tab === "unread") filter.unreadCount = { $gt: 0 };
    if (tab === "human") filter.mode = "human";
    if (tab === "ai") filter.mode = "ai";
    if (q) {
      filter.$or = [
        { customerName: { $regex: q, $options: "i" } },
        { customerPhone: { $regex: q, $options: "i" } },
        { lastMessage: { $regex: q, $options: "i" } },
      ];
    }
    const conversations = await ChatConversation.find(filter)
      .sort({ lastMessageAt: -1 })
      .lean();
    return res.json({ conversations });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post("/chats/:id/reply", async (req, res) => {
  try {
    const { text } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: "Reply text required" });

    const conv = await ChatConversation.findById(req.params.id);
    if (!conv) return res.status(404).json({ error: "Conversation not found" });

    conv.messages.push({ sender: "staff", text: text.trim(), createdAt: new Date() });
    conv.lastMessage = `Staff: ${text.trim()}`;
    conv.lastMessageAt = new Date();
    conv.mode = "human"; // Sending staff reply disables AI auto-reply
    conv.unreadCount = 0;
    await conv.save();

    return res.json({ conversation: conv });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.patch("/chats/:id/mode", async (req, res) => {
  try {
    const { mode } = req.body;
    const conv = await ChatConversation.findByIdAndUpdate(
      req.params.id,
      { mode: mode === "ai" ? "ai" : "human", unreadCount: 0 },
      { new: true }
    );
    return res.json({ conversation: conv });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
