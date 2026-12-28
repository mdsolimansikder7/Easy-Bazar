import express from "express";
import {
  Order,
  IncompleteCheckout,
  ReturnRequest,
  Customer,
  BlockedCustomer,
  Coupon,
} from "../models/SalesModels.js";
import { Product } from "../models/CatalogModels.js";
import { Notification } from "../models/CommunicationModels.js";
import { SiteSettings } from "../models/SystemModels.js";
import { requireAuth } from "../middleware/auth.js";
import { logAudit } from "../utils/helpers.js";

const router = express.Router();
router.use(requireAuth);

// ==================== ORDERS ====================
router.get("/orders", async (req, res) => {
  try {
    const { q = "", status = "All", payment = "All", source = "All", from, to } = req.query;
    const filter = {};
    if (status && status !== "All") filter.status = status;
    if (payment && payment !== "All") {
      filter.paymentMethod = { $regex: payment, $options: "i" };
    }
    if (source && source !== "All") filter.source = source;
    if (q) {
      filter.$or = [
        { orderNumber: { $regex: q, $options: "i" } },
        { customerName: { $regex: q, $options: "i" } },
        { customerPhone: { $regex: q, $options: "i" } },
        { deliveryAddress: { $regex: q, $options: "i" } },
      ];
    }
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const [orders, allOrders] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).lean(),
      Order.find({}, { status: 1 }).lean(),
    ]);

    const counts = {
      All: allOrders.length,
      Pending: 0,
      Confirmed: 0,
      "On Hold": 0,
      Shipped: 0,
      Delivered: 0,
      Cancelled: 0,
      Returned: 0,
    };
    for (const o of allOrders) {
      if (counts[o.status] !== undefined) counts[o.status] += 1;
    }

    return res.json({ orders, counts });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get("/orders/:id", async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).lean();
    if (!order) return res.status(404).json({ error: "Order not found" });
    return res.json({ order });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.post("/orders", async (req, res) => {
  try {
    const body = req.body;
    const count = await Order.countDocuments();
    const orderNumber = body.orderNumber || `EB-${String(1001 + count).padStart(4, "0")}`;

    const items = (body.items || []).map((it) => ({
      ...it,
      qty: Number(it.qty) || 1,
      unitPrice: Number(it.unitPrice) || 0,
      subtotal: (Number(it.qty) || 1) * (Number(it.unitPrice) || 0),
    }));

    const subtotal = items.reduce((s, it) => s + it.subtotal, 0);
    const deliveryCharge = Number(body.deliveryCharge ?? 60);
    const discount = Number(body.discount ?? 0);
    const total = Math.max(0, subtotal + deliveryCharge - discount);
    const paidAmount = Number(body.paidAmount ?? 0);
    const due = Math.max(0, total - paidAmount);

    const order = await Order.create({
      orderNumber,
      items,
      customerName: body.customerName,
      customerPhone: body.customerPhone,
      customerEmail: body.customerEmail || "",
      deliveryAddress: body.deliveryAddress || "",
      deliveryZone: body.deliveryZone || "Inside Dhaka City",
      customerNote: body.customerNote || "",
      staffNote: body.staffNote || "",
      source: body.source || "Website",
      status: body.status || "Pending",
      paymentMethod: body.paymentMethod || "Cash on Delivery (COD)",
      paymentStatus: body.paymentStatus || (paidAmount >= total && total > 0 ? "Paid" : "Unpaid"),
      paidAmount,
      transactionId: body.transactionId || "",
      deliveryCharge,
      discount,
      subtotal,
      total,
      due,
      statusHistory: [
        {
          status: body.status || "Pending",
          note: body.statusNote || "Order created",
          changedBy: req.user.fullName,
          at: new Date(),
        },
      ],
    });

    // Upsert Customer
    if (body.customerPhone) {
      await Customer.findOneAndUpdate(
        { phone: body.customerPhone },
        {
          $set: {
            name: body.customerName,
            address: body.deliveryAddress || "",
            lastOrderAt: new Date(),
          },
          $inc: { totalOrders: 1, totalSpent: total },
        },
        { upsert: true }
      );
    }

    // Decrease product stock
    for (const it of items) {
      if (it.productId) {
        await Product.findByIdAndUpdate(it.productId, {
          $inc: { stock: -it.qty, soldCount: it.qty },
        }).catch(() => {});
      }
    }

    await Notification.create({
      title: `New Order ${order.orderNumber}`,
      message: `${order.customerName} placed a ${order.source} order of ৳${order.total}`,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      total: order.total,
      zone: order.deliveryZone,
    });

    await logAudit({
      channel: "orders",
      action: "ORDER_CREATED",
      details: `Created order ${order.orderNumber} (৳${order.total})`,
      user: req.user.fullName,
    });

    return res.status(201).json({ order });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.put("/orders/:id", async (req, res) => {
  try {
    const existing = await Order.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: "Order not found" });

    const body = req.body;
    const prevStatus = existing.status;

    if (body.items) {
      existing.items = body.items.map((it) => ({
        ...it,
        qty: Number(it.qty) || 1,
        unitPrice: Number(it.unitPrice) || 0,
        subtotal: (Number(it.qty) || 1) * (Number(it.unitPrice) || 0),
      }));
      existing.subtotal = existing.items.reduce((s, it) => s + it.subtotal, 0);
    }

    const fields = [
      "customerName",
      "customerPhone",
      "customerEmail",
      "deliveryAddress",
      "deliveryZone",
      "customerNote",
      "staffNote",
      "status",
      "paymentMethod",
      "paymentStatus",
      "transactionId",
    ];
    for (const f of fields) {
      if (body[f] !== undefined) existing[f] = body[f];
    }
    if (body.deliveryCharge !== undefined) existing.deliveryCharge = Number(body.deliveryCharge);
    if (body.discount !== undefined) existing.discount = Number(body.discount);
    if (body.paidAmount !== undefined) existing.paidAmount = Number(body.paidAmount);

    existing.total = Math.max(0, existing.subtotal + existing.deliveryCharge - existing.discount);
    existing.due = Math.max(0, existing.total - existing.paidAmount);

    if (body.status && body.status !== prevStatus) {
      existing.statusHistory.push({
        status: body.status,
        note: body.statusNote || `Status changed from ${prevStatus} to ${body.status}`,
        changedBy: req.user.fullName,
        at: new Date(),
      });
    }

    await existing.save();

    await logAudit({
      channel: "orders",
      action: "ORDER_UPDATED",
      details: `Updated order ${existing.orderNumber} (${existing.status})`,
      user: req.user.fullName,
    });

    return res.json({ order: existing });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.post("/orders/:id/dispatch", async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });

    const { provider = "Steadfast", consignmentId } = req.body;
    const cid = consignmentId || `SF-${Math.floor(100000 + Math.random() * 900000)}`;
    order.courier = {
      provider,
      consignmentId: cid,
      status: "In Transit",
      dispatchedAt: new Date(),
    };
    order.status = "Shipped";
    order.statusHistory.push({
      status: "Shipped",
      note: `Dispatched via ${provider} (${cid})`,
      changedBy: req.user.fullName,
      at: new Date(),
    });
    await order.save();

    await logAudit({
      channel: "orders",
      action: "COURIER_DISPATCHED",
      details: `Order ${order.orderNumber} dispatched via ${provider} (${cid})`,
      user: req.user.fullName,
    });

    return res.json({ order });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.delete("/orders/:id", async (req, res) => {
  const deleted = await Order.findByIdAndDelete(req.params.id);
  if (deleted) {
    await logAudit({
      channel: "orders",
      severity: "Warning",
      action: "ORDER_DELETED",
      details: `Deleted order ${deleted.orderNumber}`,
      user: req.user.fullName,
    });
  }
  return res.json({ ok: true });
});

// ==================== INCOMPLETE CHECKOUTS ====================
router.get("/incomplete-checkouts", async (req, res) => {
  try {
    const { q = "", status = "All" } = req.query;
    const filter = {};
    if (status && status !== "All") filter.status = status;
    if (q) {
      filter.$or = [
        { checkoutId: { $regex: q, $options: "i" } },
        { customerName: { $regex: q, $options: "i" } },
        { customerPhone: { $regex: q, $options: "i" } },
      ];
    }
    const [items, all] = await Promise.all([
      IncompleteCheckout.find(filter).sort({ lastActivityAt: -1 }).lean(),
      IncompleteCheckout.find().lean(),
    ]);

    const incompleteCount = all.filter((i) => i.status === "Not ordered yet").length;
    const recoverableValue = all
      .filter((i) => i.status === "Not ordered yet")
      .reduce((s, i) => s + (i.total || 0), 0);
    const convertedCount = all.filter((i) => i.status === "Converted").length;

    return res.json({
      items,
      kpis: { incompleteCount, recoverableValue, convertedCount },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post("/incomplete-checkouts/:id/convert", async (req, res) => {
  try {
    const ic = await IncompleteCheckout.findById(req.params.id);
    if (!ic) return res.status(404).json({ error: "Not found" });

    const count = await Order.countDocuments();
    const orderNumber = `EB-${String(1001 + count).padStart(4, "0")}`;
    const order = await Order.create({
      orderNumber,
      items: ic.items,
      customerName: ic.customerName,
      customerPhone: ic.customerPhone || "01700000000",
      deliveryAddress: ic.deliveryAddress || "Dhaka",
      source: ic.source || "Website",
      status: "Confirmed",
      subtotal: ic.total,
      deliveryCharge: 60,
      total: ic.total + 60,
      due: ic.total + 60,
      statusHistory: [
        {
          status: "Confirmed",
          note: `Converted from incomplete checkout ${ic.checkoutId}`,
          changedBy: req.user.fullName,
        },
      ],
    });

    ic.status = "Converted";
    ic.convertedOrderId = order._id.toString();
    await ic.save();

    return res.json({ order, checkout: ic });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.delete("/incomplete-checkouts/:id", async (req, res) => {
  await IncompleteCheckout.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== RETURNS ====================
router.get("/returns", async (req, res) => {
  const items = await ReturnRequest.find().sort({ createdAt: -1 }).lean();
  return res.json({ items });
});

router.post("/returns", async (req, res) => {
  try {
    const count = await ReturnRequest.countDocuments();
    const item = await ReturnRequest.create({
      ...req.body,
      returnNo: req.body.returnNo || `RET-${String(101 + count).padStart(3, "0")}`,
    });
    return res.status(201).json({ item });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.patch("/returns/:id", async (req, res) => {
  const item = await ReturnRequest.findByIdAndUpdate(req.params.id, req.body, { new: true });
  return res.json({ item });
});

router.delete("/returns/:id", async (req, res) => {
  await ReturnRequest.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== CUSTOMERS ====================
router.get("/customers", async (req, res) => {
  try {
    const { q = "", sort = "latest", page = 1, limit = 20 } = req.query;
    const filter = {};
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { phone: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
      ];
    }
    const sortObj =
      sort === "spent"
        ? { totalSpent: -1 }
        : sort === "orders"
        ? { totalOrders: -1 }
        : { lastOrderAt: -1 };

    const skip = (Number(page) - 1) * Number(limit);
    const [customers, total] = await Promise.all([
      Customer.find(filter).sort(sortObj).skip(skip).limit(Number(limit)).lean(),
      Customer.countDocuments(filter),
    ]);

    return res.json({
      customers,
      total,
      page: Number(page),
      totalPages: Math.max(1, Math.ceil(total / Number(limit))),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post("/customers", async (req, res) => {
  try {
    const customer = await Customer.create(req.body);
    return res.status(201).json({ customer });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

// ==================== BLOCKED CUSTOMERS ====================
router.get("/blocked-customers", async (req, res) => {
  const { q = "", status = "All" } = req.query;
  const filter = {};
  if (status && status !== "All") filter.status = status;
  if (q) {
    filter.$or = [
      { phone: { $regex: q, $options: "i" } },
      { ipAddress: { $regex: q, $options: "i" } },
      { reason: { $regex: q, $options: "i" } },
    ];
  }
  const items = await BlockedCustomer.find(filter).sort({ createdAt: -1 }).lean();
  return res.json({ items });
});

router.post("/blocked-customers", async (req, res) => {
  try {
    const { phone, ipAddress, reason, duration = "Permanent", orderNumber = "" } = req.body;
    let blockedUntil = null;
    if (duration === "7 Days") blockedUntil = new Date(Date.now() + 7 * 86400000);
    if (duration === "30 Days") blockedUntil = new Date(Date.now() + 30 * 86400000);
    if (duration === "90 Days") blockedUntil = new Date(Date.now() + 90 * 86400000);

    const item = await BlockedCustomer.create({
      phone,
      ipAddress,
      reason,
      duration,
      blockedUntil,
      orderNumber,
      status: "Active",
    });

    await logAudit({
      channel: "security",
      severity: "Warning",
      action: "CUSTOMER_BLOCKED",
      details: `Blocked ${phone || ipAddress}: ${reason}`,
      user: req.user.fullName,
    });

    return res.status(201).json({ item });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.delete("/blocked-customers/:id", async (req, res) => {
  await BlockedCustomer.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== COUPONS ====================
router.get("/coupons", async (req, res) => {
  const { q = "", status = "All" } = req.query;
  const filter = {};
  if (q) {
    filter.$or = [
      { code: { $regex: q, $options: "i" } },
      { title: { $regex: q, $options: "i" } },
    ];
  }
  if (status === "Active") filter.active = true;
  if (status === "Inactive") filter.active = false;
  if (status === "Expired") filter.expiresAt = { $lt: new Date() };

  const [coupons, settings] = await Promise.all([
    Coupon.find(filter).sort({ createdAt: -1 }).lean(),
    SiteSettings.findOne({ key: "singleton" }).lean(),
  ]);

  return res.json({
    coupons,
    showCouponBoxAtCheckout: settings?.couponSettings?.showCouponBoxAtCheckout ?? true,
  });
});

router.post("/coupons", async (req, res) => {
  try {
    const coupon = await Coupon.create({
      ...req.body,
      code: (req.body.code || "").toUpperCase().trim(),
    });
    return res.status(201).json({ coupon });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.put("/coupons/settings", async (req, res) => {
  const { showCouponBoxAtCheckout } = req.body;
  await SiteSettings.findOneAndUpdate(
    { key: "singleton" },
    { $set: { "couponSettings.showCouponBoxAtCheckout": !!showCouponBoxAtCheckout } },
    { upsert: true }
  );
  return res.json({ ok: true });
});

router.put("/coupons/:id", async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
  return res.json({ coupon });
});

router.delete("/coupons/:id", async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

export default router;
