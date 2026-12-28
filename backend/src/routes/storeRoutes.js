import express from "express";
import multer from "multer";
import path from "path";
import { Category, Brand, Product, ComboProduct } from "../models/CatalogModels.js";
import { Order, Customer, Coupon } from "../models/SalesModels.js";
import { ChatConversation, Notification } from "../models/CommunicationModels.js";
import {
  HomepageSection,
  HomepageCategoryRow,
  HeroSlide,
  HeroBadge,
  StoreReview,
  MenuItem,
  ProductReview,
  PopupAd,
  Faq,
  FeatureItem,
  CmsPage,
  LandingPage,
} from "../models/ContentModels.js";
import { SiteSettings, IntegrationSettings } from "../models/SystemModels.js";
import AdminUser from "../models/AdminUser.js";
import Role from "../models/Role.js";
import { signAdminJwt } from "../config/auth.js";
import { logAudit } from "../utils/helpers.js";
import { sendOrderConfirmationEmail } from "../utils/emailService.js";

const router = express.Router();

// Short-lived in-memory cache for public storefront bootstrap (reduces 16 DB queries to 0 on warm hits)
let bootstrapCache = { data: null, expiresAt: 0 };
const BOOTSTRAP_TTL_MS = 30 * 1000;

export function invalidateStoreBootstrapCache() {
  bootstrapCache = { data: null, expiresAt: 0 };
}

// GET /api/store/bootstrap — Everything needed to render header, homepage, footer, popups
router.get("/bootstrap", async (req, res) => {
  try {
    res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=120");
    const now = Date.now();
    if (bootstrapCache.data && now < bootstrapCache.expiresAt) {
      return res.json(bootstrapCache.data);
    }

    const [
      categories,
      brands,
      products,
      combos,
      slides,
      badges,
      features,
      sections,
      categoryRows,
      reviews,
      popups,
      faqs,
      pages,
      menus,
      settings,
      integrations,
    ] = await Promise.all([
      Category.find({ active: true }).sort({ sortOrder: 1 }).lean(),
      Brand.find({ active: true }).sort({ sortOrder: 1 }).lean(),
      Product.find({ active: true }).sort({ createdAt: -1 }).lean(),
      ComboProduct.find({ status: "active" }).sort({ createdAt: -1 }).lean(),
      HeroSlide.find({ active: true }).sort({ sortOrder: 1 }).lean(),
      HeroBadge.find({ enabled: true }).sort({ sortOrder: 1 }).lean(),
      FeatureItem.find({ active: true }).sort({ sortOrder: 1 }).lean(),
      HomepageSection.find().sort({ sortOrder: 1 }).lean(),
      HomepageCategoryRow.find({ enabled: true }).sort({ sortOrder: 1 }).lean(),
      StoreReview.find({ active: true }).sort({ sortOrder: 1 }).lean(),
      PopupAd.find({ active: true }).sort({ createdAt: -1 }).limit(1).lean(),
      Faq.find({ active: true }).sort({ sortOrder: 1 }).lean(),
      CmsPage.find({ published: true }).sort({ sortOrder: 1 }).lean(),
      MenuItem.find({ visible: true }).sort({ sortOrder: 1 }).lean(),
      SiteSettings.findOne({ key: "singleton" }).lean(),
      IntegrationSettings.findOne({ key: "singleton" }).lean(),
    ]);

    const payload = {
      categories,
      brands,
      products,
      combos,
      slides,
      badges,
      features,
      sections,
      categoryRows,
      reviews,
      popup: popups[0] || null,
      faqs,
      pages,
      menus,
      settings: {
        general: settings?.general || { siteName: "Easy Bazar", currencySymbol: "৳", primaryColor: "#4F46E5", headerColor: "#0E1525" },
        logo: settings?.logo || {},
        header: settings?.header || {},
        storeInfo: settings?.storeInfo || {},
        shop: settings?.shop || {},
        shipping: settings?.shipping || { insideDhakaFee: 60, outsideDhakaFee: 120, freeDeliveryMin: 2000 },
        payments: {
          ...(settings?.payments || { codEnabled: true }),
          sslcommerzEnabled: !!(
            (integrations?.payments?.sslEnabled !== undefined
              ? integrations.payments.sslEnabled
              : integrations?.payments?.sslcommerzEnabled) &&
            integrations?.payments?.storeId
          ),
          sslcommerzSandbox:
            integrations?.payments?.sandbox !== undefined
              ? !!integrations?.payments?.sandbox
              : !!integrations?.payments?.sandboxMode,
          aamarpayEnabled: !!(
            integrations?.payments?.aamarpayEnabled && integrations?.payments?.aamarpayStoreId
          ),
          aamarpaySandbox:
            integrations?.payments?.aamarpaySandbox !== undefined
              ? !!integrations?.payments?.aamarpaySandbox
              : true,
        },
        checkout: settings?.checkout || {},
        footer: settings?.footer || {},
        seo: settings?.seo || {},
        maintenance: settings?.maintenance || { enabled: false },
        sliderOptions: settings?.sliderOptions || { enabled: true, autoPlay: true, showArrows: true, showDots: true, delayMs: 4500 },
        comboCarousel: settings?.comboCarousel || { title: "Combo Offers", placement: "Before Wide Banner" },
        couponSettings: settings?.couponSettings || { showCouponBoxAtCheckout: true },
        googleSignIn: {
          enabled:
            !!(integrations?.googleSignIn?.enabled && integrations?.googleSignIn?.clientId) ||
            !!process.env.GOOGLE_CLIENT_ID,
          clientId: (
            integrations?.googleSignIn?.clientId ||
            process.env.GOOGLE_CLIENT_ID ||
            ""
          ).trim(),
        },
      },
    };

    bootstrapCache = { data: payload, expiresAt: now + BOOTSTRAP_TTL_MS };
    return res.json(payload);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/store/products — Search, filter, sort
router.get("/products", async (req, res) => {
  try {
    const { q = "", category = "", brand = "", inStock = "", offer = "", sort = "default" } = req.query;
    const filter = { active: true };

    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { sku: { $regex: q, $options: "i" } },
        { shortDescription: { $regex: q, $options: "i" } },
        { categories: { $regex: q, $options: "i" } },
      ];
    }
    if (category) {
      filter.categories = { $regex: `^${category}$`, $options: "i" };
    }
    if (brand) {
      filter.brand = { $regex: `^${brand}$`, $options: "i" };
    }
    if (inStock === "true") {
      filter.stock = { $gt: 0 };
    }
    if (offer === "true") {
      filter.$or = [
        { flashSale: true },
        { $expr: { $and: [{ $gt: ["$salePrice", 0] }, { $lt: ["$salePrice", "$regularPrice"] }] } },
      ];
    }

    let sortObj = { createdAt: -1 };
    if (sort === "oldest") sortObj = { createdAt: 1 };
    if (sort === "price_asc") sortObj = { salePrice: 1, regularPrice: 1 };
    if (sort === "price_desc") sortObj = { salePrice: -1, regularPrice: -1 };
    if (sort === "popular") sortObj = { soldCount: -1 };

    const products = await Product.find(filter).sort(sortObj).lean();
    return res.json({ products, total: products.length });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/store/products/:slug
router.get("/products/:slug", async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug, active: true }).lean();
    if (!product) return res.status(404).json({ error: "Product not found" });

    const [reviews, related] = await Promise.all([
      ProductReview.find({ productName: product.name, status: "Approved" })
        .sort({ createdAt: -1 })
        .lean(),
      Product.find({
        _id: { $ne: product._id },
        active: true,
        ...(product.categories?.length ? { categories: { $in: product.categories } } : {}),
      })
        .limit(8)
        .lean(),
    ]);

    return res.json({ product, reviews, related });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/store/products/:slug/reviews
router.post("/products/:slug/reviews", async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug }).lean();
    if (!product) return res.status(404).json({ error: "Product not found" });

    const { reviewerName, reviewerPhone = "", reviewerEmail = "", orderNumber = "", rating = 5, reviewText, images = [] } = req.body;
    if (!reviewerName?.trim() || !reviewText?.trim()) {
      return res.status(400).json({ error: "Name and review text are required." });
    }

    // Verified Purchase check: must have a Delivered order containing this product
    const orderQuery = {
      status: "Delivered",
      "items.name": { $regex: `^${product.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
    };
    if (orderNumber?.trim()) {
      orderQuery.orderNumber = orderNumber.trim();
    } else if (reviewerPhone?.trim() || reviewerEmail?.trim()) {
      orderQuery.$or = [
        ...(reviewerPhone?.trim() ? [{ customerPhone: reviewerPhone.trim() }] : []),
        ...(reviewerEmail?.trim() ? [{ customerEmail: reviewerEmail.trim().toLowerCase() }] : []),
      ];
    } else {
      return res.status(403).json({
        error: "শুধুমাত্র এই পণ্যটি কিনে ডেলিভারি পাওয়ার পর রিভিউ দেওয়া যাবে।",
      });
    }

    const verifiedOrder = await Order.findOne(orderQuery).lean();
    if (!verifiedOrder) {
      return res.status(403).json({
        error: "শুধুমাত্র এই পণ্যটি কিনে ডেলিভারি পাওয়ার পর রিভিউ দেওয়া যাবে (Verified Purchase required)।",
      });
    }

    const settings = await SiteSettings.findOne({ key: "singleton" }).lean();
    const autoApprove = !!settings?.reviewSettings?.autoApprove;

    const cleanImages = Array.isArray(images)
      ? images.filter((u) => typeof u === "string" && u.trim()).slice(0, 5)
      : [];

    const review = await ProductReview.create({
      productName: product.name,
      orderNumber: verifiedOrder.orderNumber,
      reviewerName: reviewerName.trim(),
      reviewerPhone: String(reviewerPhone || verifiedOrder.customerPhone || "").trim(),
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      reviewText: reviewText.trim(),
      images: cleanImages,
      status: autoApprove ? "Approved" : "Pending",
    });

    return res.status(201).json({
      review,
      message: autoApprove
        ? "Thank you! Your review is now live."
        : "Thank you! Your review was submitted for moderation.",
    });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

// POST /api/store/coupons/validate
router.post("/coupons/validate", async (req, res) => {
  try {
    const { code = "", subtotal = 0 } = req.body;
    const coupon = await Coupon.findOne({
      code: code.toUpperCase().trim(),
      active: true,
    }).lean();

    if (!coupon) {
      return res.status(404).json({ error: "Invalid or inactive coupon code." });
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      return res.status(400).json({ error: "This coupon has expired." });
    }
    if (coupon.minOrder && subtotal < coupon.minOrder) {
      return res
        .status(400)
        .json({ error: `Minimum order of ৳${coupon.minOrder} is required for this coupon.` });
    }

    let discount =
      coupon.type === "percentage"
        ? Math.round((subtotal * coupon.value) / 100)
        : coupon.value;
    if (coupon.maxDiscount && coupon.maxDiscount > 0) {
      discount = Math.min(discount, coupon.maxDiscount);
    }
    discount = Math.min(discount, subtotal);

    return res.json({
      valid: true,
      code: coupon.code,
      title: coupon.title,
      discount,
    });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

// POST /api/store/orders — Public customer checkout
router.post("/orders", async (req, res) => {
  try {
    const {
      items = [],
      customerName,
      customerPhone,
      customerEmail = "",
      deliveryAddress,
      deliveryZone = "Inside Dhaka City",
      customerNote = "",
      paymentMethod = "Cash on Delivery (COD)",
      couponCode = "",
      discount = 0,
      freeDelivery = false,
    } = req.body;

    if (!items.length || !customerName?.trim() || !customerPhone?.trim() || !deliveryAddress?.trim()) {
      return res.status(400).json({ error: "Please fill all required delivery fields and add items." });
    }

    const settings = await SiteSettings.findOne({ key: "singleton" }).lean();
    const shippingCfg = settings?.shipping || { insideDhakaFee: 60, outsideDhakaFee: 120, freeDeliveryMin: 2000 };
    const prefix = settings?.invoiceLabels?.invoicePrefix || "EB-";

    const normalizedItems = items.map((it) => ({
      productId: it.productId || "",
      name: it.name,
      variant: it.variant || "",
      qty: Number(it.qty) || 1,
      unitPrice: Number(it.unitPrice) || 0,
      subtotal: (Number(it.qty) || 1) * (Number(it.unitPrice) || 0),
      image: it.image || "",
    }));

    const subtotal = normalizedItems.reduce((s, it) => s + it.subtotal, 0);
    const freeOfferEnabled = !!shippingCfg.freeDeliveryOfferEnabled;
    const freeMin = Number(shippingCfg.freeDeliveryMin ?? 0);
    const baseDelivery =
      deliveryZone === "Inside Dhaka City"
        ? Number(shippingCfg.insideDhakaFee ?? 60)
        : Number(shippingCfg.outsideDhakaFee ?? 120);
    const qualifiesFreeDelivery =
      !!freeDelivery || (freeOfferEnabled && subtotal >= freeMin);
    const deliveryCharge = qualifiesFreeDelivery ? 0 : baseDelivery;
    const finalDiscount = Math.max(0, Number(discount || 0));
    const total = Math.max(0, subtotal + deliveryCharge - finalDiscount);

    const count = await Order.countDocuments();
    const cleanPrefix = prefix.endsWith("-") ? prefix : `${prefix}-`;
    const orderNumber = `${cleanPrefix}${String(1001 + count).padStart(4, "0")}`;

    const cleanEmail = String(customerEmail || "").trim().toLowerCase();

    const order = await Order.create({
      orderNumber,
      items: normalizedItems,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: cleanEmail,
      deliveryAddress: deliveryAddress.trim(),
      deliveryZone,
      customerNote: customerNote.trim(),
      ipAddress: req.ip || "127.0.0.1",
      source: "Website",
      status: "Pending",
      paymentMethod,
      paymentStatus: "Unpaid",
      paidAmount: 0,
      deliveryCharge,
      discount: finalDiscount,
      subtotal,
      total,
      due: total,
      statusHistory: [
        {
          status: "Pending",
          note: couponCode ? `Order placed via storefront (Coupon: ${couponCode})` : "Order placed via storefront",
          changedBy: "Customer",
          at: new Date(),
        },
      ],
    });

    // Update customer & link email + phone so Customer Dashboard always finds orders
    const customerFilter = cleanEmail
      ? { $or: [{ email: cleanEmail }, { phone: customerPhone.trim() }] }
      : { phone: customerPhone.trim() };
    await Customer.findOneAndUpdate(
      customerFilter,
      {
        $set: {
          name: customerName.trim(),
          phone: customerPhone.trim(),
          ...(cleanEmail ? { email: cleanEmail } : {}),
          address: deliveryAddress.trim(),
          district: deliveryZone === "Inside Dhaka City" ? "Dhaka" : "Outside Dhaka",
          lastOrderAt: new Date(),
        },
        $inc: { totalOrders: 1, totalSpent: total },
      },
      { upsert: true }
    );

    for (const it of normalizedItems) {
      if (it.productId) {
        await Product.findByIdAndUpdate(it.productId, {
          $inc: { stock: -it.qty, soldCount: it.qty },
        }).catch(() => {});
      }
    }

    if (couponCode) {
      await Coupon.findOneAndUpdate(
        { code: couponCode.toUpperCase().trim() },
        { $inc: { usedCount: 1 } }
      ).catch(() => {});
    }

    await Notification.create({
      title: `New Order ${order.orderNumber}`,
      message: `${order.customerName} placed a Website order of ৳${order.total}`,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      total: order.total,
      zone: order.deliveryZone,
      read: false,
    });

    await logAudit({
      channel: "orders",
      action: "ORDER_CREATED",
      details: `Storefront order ${order.orderNumber} placed by ${order.customerName} (৳${order.total})`,
      user: order.customerName,
      ipAddress: req.ip,
    });

    // Send Order Confirmation + Invoice email immediately if this order is already confirmed without waiting for online gateway redirect
    const isCod = String(paymentMethod || "").toLowerCase().includes("cash on delivery");
    const waitsForAdvance = isCod && !!settings?.payments?.codAdvanceDelivery && deliveryCharge > 0;
    const waitsForOnlineGateway = !isCod;
    if (!waitsForAdvance && !waitsForOnlineGateway && order.customerEmail) {
      await sendOrderConfirmationEmail(order);
    }

    return res.status(201).json({ order });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

// GET /api/store/orders/track/:orderNumber
router.get("/orders/track/:orderNumber", async (req, res) => {
  try {
    const raw = req.params.orderNumber.trim().replace(/^#/, "");
    const order = await Order.findOne({
      orderNumber: { $regex: `^${raw}$`, $options: "i" },
    }).lean();
    if (!order) {
      return res.status(404).json({ error: `Order "${raw}" not found. Please check your Order ID.` });
    }
    return res.json({ order });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Helper: Call configured AI provider from Admin -> Integrations -> AI Assistant
async function generateAiChatReply(aiCfg, storeContext, history, userMessage) {
  const apiKey = String(aiCfg?.apiKey || process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) return null;

  const provider = aiCfg?.provider || "Google Gemini";
  const model = String(aiCfg?.model || "gemini-2.5-flash").trim();
  const temperature = Number(aiCfg?.temperature ?? 0.6);
  const maxTokens = Number(aiCfg?.maxTokens || 512);
  const personaNote =
    aiCfg?.persona === "Muslim"
      ? "Use a warm Islamic greeting (Assalamu Alaikum) only if this is the first reply."
      : aiCfg?.persona === "Hindu"
      ? "Use a warm polite greeting (Namaskar) only if this is the first reply."
      : "Be warm, polite, and concise.";

  const systemPrompt = [
    aiCfg?.systemPrompt ||
      "You are the friendly customer support assistant for Easy Bazar, an online organic & daily essentials store in Bangladesh. Reply concisely in the same language the customer uses (Bangla or English).",
    personaNote,
    storeContext,
  ]
    .filter(Boolean)
    .join("\n\n");

  const recentHistory = (history || []).slice(-8);

  // 1. Google Gemini (with automatic fallback to gemini-3.5-flash-lite if legacy model 404s)
  if (provider.includes("Gemini")) {
    const candidateModels = [...new Set([model, "gemini-3.5-flash-lite", "gemini-3.5-flash"])];
    const contents = recentHistory.map((m) => ({
      role: m.sender === "customer" ? "user" : "model",
      parts: [{ text: m.text }],
    }));
    if (!contents.length || contents[contents.length - 1].parts[0].text !== userMessage) {
      contents.push({ role: "user", parts: [{ text: userMessage }] });
    }

    let lastErr = "Gemini API error";
    for (const mdl of candidateModels) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        mdl
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { temperature, maxOutputTokens: maxTokens },
        }),
        signal: AbortSignal.timeout(9000),
      });
      const json = await r.json();
      const parts = json?.candidates?.[0]?.content?.parts || [];
      const text = parts
        .filter((p) => !p.thought && typeof p.text === "string")
        .map((p) => p.text)
        .join("")
        .trim();
      if (r.ok && text) return text;
      lastErr = json?.error?.message || `Gemini HTTP ${r.status}`;
      if (r.status !== 404 && r.status !== 400) break;
    }
    throw new Error(lastErr);
  }

  // 2. Anthropic Claude
  if (provider.includes("Claude")) {
    const messages = recentHistory.map((m) => ({
      role: m.sender === "customer" ? "user" : "assistant",
      content: m.text,
    }));
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        temperature,
        system: systemPrompt,
        messages,
      }),
      signal: AbortSignal.timeout(9000),
    });
    const json = await r.json();
    const text = json?.content?.[0]?.text;
    if (r.ok && text) return text.trim();
    throw new Error(json?.error?.message || "Claude API error");
  }

  // 3. OpenAI / xAI Grok / Custom OpenAI-compatible
  const endpoint = provider.includes("Grok")
    ? "https://api.x.ai/v1/chat/completions"
    : aiCfg?.customEndpoint?.trim() || "https://api.openai.com/v1/chat/completions";

  const messages = [
    { role: "system", content: systemPrompt },
    ...recentHistory.map((m) => ({
      role: m.sender === "customer" ? "user" : "assistant",
      content: m.text,
    })),
  ];

  const r = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
    }),
    signal: AbortSignal.timeout(9000),
  });
  const json = await r.json();
  const text = json?.choices?.[0]?.message?.content;
  if (r.ok && text) return text.trim();
  throw new Error(json?.error?.message || "OpenAI-compatible API error");
}

// POST /api/store/chat — Customer live chat widget message (powered by Admin AI Assistant API key)
router.post("/chat", async (req, res) => {
  try {
    const { customerName = "Store Visitor", customerPhone = "", text = "" } = req.body;
    if (!text.trim()) return res.status(400).json({ error: "Message text required" });

    const cleanName = String(customerName).trim() || "Store Visitor";
    const cleanPhone = String(customerPhone).trim();

    let conv = await ChatConversation.findOne({
      $or: [
        ...(cleanPhone ? [{ customerPhone: cleanPhone }] : []),
        { customerName: cleanName, ipAddress: req.ip || "127.0.0.1" },
      ],
    });

    if (!conv) {
      conv = await ChatConversation.create({
        customerName: cleanName,
        customerPhone: cleanPhone || "Guest",
        ipAddress: req.ip || "127.0.0.1",
        mode: "ai",
        unreadCount: 1,
        lastMessage: text.trim(),
        lastMessageAt: new Date(),
        messages: [{ sender: "customer", text: text.trim(), createdAt: new Date() }],
      });
    } else {
      if (cleanName && cleanName !== "Store Visitor") conv.customerName = cleanName;
      if (cleanPhone) conv.customerPhone = cleanPhone;
      conv.messages.push({ sender: "customer", text: text.trim(), createdAt: new Date() });
      conv.lastMessage = text.trim();
      conv.lastMessageAt = new Date();
      conv.unreadCount = (conv.unreadCount || 0) + 1;
    }

    // Generate live AI reply using Admin -> Integrations -> AI Assistant API key
    let autoReply = null;
    if (conv.mode === "ai") {
      const [integrations, settings, products, combos] = await Promise.all([
        IntegrationSettings.findOne({ key: "singleton" }).lean(),
        SiteSettings.findOne({ key: "singleton" }).lean(),
        Product.find(
          { active: true },
          { name: 1, salePrice: 1, regularPrice: 1, stock: 1, variations: 1 }
        )
          .limit(25)
          .lean(),
        ComboProduct.find({ status: "active" }, { name: 1, comboPrice: 1 }).limit(10).lean(),
      ]);

      const aiCfg = integrations?.aiAssistant || {};
      const shipping = settings?.shipping || { insideDhakaFee: 60, outsideDhakaFee: 120 };
      const insideFee = Number(shipping.insideDhakaFee ?? 60);
      const outsideFee = Number(shipping.outsideDhakaFee ?? 120);
      const codAdvanceOn = !!settings?.payments?.codAdvanceDelivery;
      const freeOfferOn = !!shipping.freeDeliveryOfferEnabled;
      const freeOfferMin = Number(shipping.freeDeliveryMin ?? 0);
      const freeDeliveryNote = freeOfferOn
        ? freeOfferMin > 0
          ? `SPECIAL FREE DELIVERY OFFER ACTIVE: Orders of ৳${freeOfferMin} or more get FREE Delivery (৳0) and require NO advance delivery payment!`
          : `SPECIAL FREE DELIVERY OFFER ACTIVE: ALL orders currently get 100% FREE Delivery (৳0) and require NO advance delivery payment!`
        : "";

      const catalogLines = [
        ...products.map((p) => {
          const vText =
            p.variations?.[0]?.options?.length > 0
              ? ` [Variants: ${p.variations[0].options
                  .map((o) => `${o.name}=৳${o.price}`)
                  .join(", ")}]`
              : "";
          return `- ${p.name}: ৳${p.salePrice > 0 ? p.salePrice : p.regularPrice}${vText} (${
            p.stock > 0 ? "In stock" : "Out of stock"
          })`;
        }),
        ...combos.map((c) => `- [Combo/Pack] ${c.name}: ৳${c.comboPrice} (In stock)`),
      ].join("\n");

      const paymentPolicyInstruction = codAdvanceOn
        ? `STRICT ORDER & COD POLICY (CURRENTLY ON):
1. Cash on Delivery (COD) orders CANNOT be confirmed without paying the Advance Delivery Charge online first (Inside Dhaka ৳${insideFee}, Outside Dhaka ৳${outsideFee}). This applies to ALL products and Family/Combo Packs.
2. NEVER say "আপনার নাম, ঠিকানা ও ফোন নম্বর দিন, অর্ডার কনফার্ম করে দিচ্ছি" or confirm an order inside chat!
3. When a customer wants to buy/order, politely tell them to click "Buy Now" or "Add to Cart" on the website Checkout page and pay the delivery charge (৳${insideFee} Inside Dhaka / ৳${outsideFee} Outside Dhaka) online in advance to confirm their COD order (remaining product price will be paid in cash upon delivery), or pay 100% online.`
        : `ORDER POLICY (COD ADVANCE CURRENTLY OFF):
- Customers can order from the website via "Buy Now" / Checkout using Cash on Delivery (no advance required) or Online Payment. Do not confirm orders inside chat without directing them to Checkout.`;

      const numberFormatRule =
        "FORMATTING RULE: Always write prices and numbers using clear English digits with the ৳ symbol (e.g., ৳1,490, ৳60, ৳120) even when replying in Bangla, so prices are 100% easy to read.";

      const storeContext = `Store: ${
        settings?.general?.siteName || "Easy Bazar"
      }\nDelivery Charges: Inside Dhaka ৳${insideFee}, Outside Dhaka ৳${outsideFee}.${
        freeDeliveryNote ? `\n${freeDeliveryNote}` : ""
      }\n${numberFormatRule}\n\n${paymentPolicyInstruction}\n\nAvailable Products:\n${catalogLines}`;

      if (aiCfg.enabled !== false && (aiCfg.apiKey || process.env.GEMINI_API_KEY)) {
        try {
          autoReply = await generateAiChatReply(aiCfg, storeContext, conv.messages, text.trim());
        } catch (aiErr) {
          console.error("[Live Chat AI Error]", aiErr.message);
        }
      }

      if (!autoReply) {
        autoReply =
          "ধন্যবাদ Easy Bazar-এ মেসেজ করার জন্য! আপনার মেসেজটি আমাদের টিমের কাছে পৌঁছেছে। আমাদের কাস্টমার কেয়ার প্রতিনিধি খুব শীঘ্রই উত্তর দেবেন।";
      }

      conv.messages.push({ sender: "ai", text: autoReply, createdAt: new Date() });
      conv.lastMessage = `AI: ${autoReply}`;
    }

    await conv.save();
    return res.json({ conversation: conv, reply: autoReply });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/store/pages/:slug
router.get("/pages/:slug", async (req, res) => {
  const page = await CmsPage.findOne({ slug: req.params.slug, published: true }).lean();
  if (!page) return res.status(404).json({ error: "Page not found" });
  return res.json({ page });
});

// GET /api/store/offers/:slug — Public Offer Landing Page + view counter
router.get("/offers/:slug", async (req, res) => {
  try {
    const offer = await LandingPage.findOneAndUpdate(
      { slug: req.params.slug, status: "Published" },
      { $inc: { views: 1 } },
      { new: true }
    ).lean();
    if (!offer) return res.status(404).json({ error: "Offer landing page not found" });
    return res.json({ offer });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/store/customer/dashboard — Customer orders, stats & saved profile
router.get("/customer/dashboard", async (req, res) => {
  try {
    const phone = String(req.query.phone || "").trim();
    const email = String(req.query.email || "").trim();

    let customer = null;
    if (phone || email) {
      const or = [];
      if (phone) or.push({ phone });
      if (email) or.push({ email: { $regex: `^${email}$`, $options: "i" } });
      customer = await Customer.findOne({ $or: or }).lean();
    }

    const orderOr = [];
    const effectivePhone = phone || customer?.phone || "";
    const effectiveEmail = (email || customer?.email || "").toLowerCase();
    if (effectivePhone) orderOr.push({ customerPhone: effectivePhone });
    if (effectiveEmail) orderOr.push({ customerEmail: { $regex: `^${effectiveEmail}$`, $options: "i" } });

    let orders = [];
    if (orderOr.length > 0) {
      orders = await Order.find({ $or: orderOr }).sort({ createdAt: -1 }).lean();
    }

    const totalOrders = orders.length;
    const deliveredOrders = orders.filter((o) => o.status === "Delivered").length;
    const pendingOrders = orders.filter((o) =>
      ["Pending", "Confirmed", "Processing", "Shipped", "On Hold"].includes(o.status)
    ).length;
    const totalSpent = orders
      .filter((o) => o.status !== "Cancelled" && o.status !== "Returned")
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    const orderNumbers = orders.map((o) => o.orderNumber).filter(Boolean);
    const reviewOr = [];
    if (orderNumbers.length) reviewOr.push({ orderNumber: { $in: orderNumbers } });
    if (effectivePhone) reviewOr.push({ reviewerPhone: effectivePhone });

    const customerReviews = reviewOr.length
      ? await ProductReview.find({ $or: reviewOr }).sort({ createdAt: -1 }).lean()
      : [];
    const reviewedKeys = customerReviews
      .filter((r) => r.orderNumber && r.productName)
      .map((r) => `${r.orderNumber}::${r.productName}`);

    return res.json({
      customer,
      stats: { totalOrders, pendingOrders, deliveredOrders, totalSpent },
      orders,
      reviewedKeys,
      reviews: customerReviews,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/store/customer/profile — Update or create customer profile in DB
router.put("/customer/profile", async (req, res) => {
  try {
    const { name, phone, email = "", address = "", district = "Dhaka" } = req.body;
    if (!name?.trim() || (!phone?.trim() && !email?.trim())) {
      return res.status(400).json({ error: "Name and mobile number (or email) are required." });
    }

    const filter = phone?.trim()
      ? { phone: phone.trim() }
      : { email: email.trim().toLowerCase() };

    const customer = await Customer.findOneAndUpdate(
      filter,
      {
        $set: {
          name: name.trim(),
          ...(phone?.trim() ? { phone: phone.trim() } : {}),
          email: email.trim().toLowerCase(),
          address: address.trim(),
          district: district.trim() || "Dhaka",
        },
      },
      { upsert: true, new: true }
    ).lean();

    return res.json({ customer });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

// ==================== SSLCOMMERZ v4 PAYMENT GATEWAY ====================
router.post("/payments/sslcommerz/init", async (req, res) => {
  try {
    const { orderNumber, frontendOrigin, mode = "full" } = req.body;
    const order = await Order.findOne({ orderNumber }).lean();
    if (!order) return res.status(404).json({ error: "Order not found" });

    const isAdvance = mode === "delivery_advance";
    const chargeAmount = isAdvance ? Number(order.deliveryCharge || 0) : Number(order.total || 0);
    if (chargeAmount <= 0) {
      return res.status(400).json({ error: "Invalid payable amount." });
    }

    const integrations = await IntegrationSettings.findOne({ key: "singleton" }).lean();
    const payCfg = integrations?.payments || {};
    const sslActive = !!(
      payCfg.sslEnabled !== undefined ? payCfg.sslEnabled : payCfg.sslcommerzEnabled
    );
    if (!sslActive || !payCfg.storeId || !payCfg.storePassword) {
      return res.status(400).json({ error: "SSLCommerz is not enabled or configured." });
    }

    const proto = String(req.headers["x-forwarded-proto"] || req.protocol || "https").split(",")[0].trim();
    const host = String(req.headers["x-forwarded-host"] || req.get("host") || "localhost:5000").split(",")[0].trim();
    const cleanBackend = `${proto}://${host}`;
    const cleanFrontend = (
      frontendOrigin ||
      (process.env.FRONTEND_URL || "http://localhost:3000").split(",")[0]
    )
      .trim()
      .replace(/\/$/, "");

    const isSandbox =
      payCfg.sandbox !== undefined ? !!payCfg.sandbox : !!payCfg.sandboxMode;
    const endpoint = isSandbox
      ? "https://sandbox.sslcommerz.com/gwprocess/v4/api.php"
      : "https://securepay.sslcommerz.com/gwprocess/v4/api.php";

    const form = new URLSearchParams({
      store_id: payCfg.storeId.trim(),
      store_passwd: payCfg.storePassword.trim(),
      total_amount: String(chargeAmount),
      currency: "BDT",
      tran_id: isAdvance ? `${order.orderNumber}-DEL` : order.orderNumber,
      success_url: `${cleanBackend}/api/store/payments/sslcommerz/success/${encodeURIComponent(
        order.orderNumber
      )}?redirect=${encodeURIComponent(cleanFrontend)}&mode=${encodeURIComponent(mode)}`,
      fail_url: `${cleanBackend}/api/store/payments/sslcommerz/fail/${encodeURIComponent(
        order.orderNumber
      )}?redirect=${encodeURIComponent(cleanFrontend)}`,
      cancel_url: `${cleanBackend}/api/store/payments/sslcommerz/cancel/${encodeURIComponent(
        order.orderNumber
      )}?redirect=${encodeURIComponent(cleanFrontend)}`,
      ipn_url: `${cleanBackend}/api/store/payments/sslcommerz/success/${encodeURIComponent(
        order.orderNumber
      )}?mode=${encodeURIComponent(mode)}`,
      shipping_method: "Courier",
      product_name: (order.items || []).map((i) => i.name).join(", ").slice(0, 200) || "Easy Bazar Order",
      product_category: "Ecommerce",
      product_profile: "general",
      cus_name: order.customerName || "Customer",
      cus_email: order.customerEmail || "customer@easybazar.com",
      cus_add1: order.deliveryAddress || "Dhaka",
      cus_city: order.deliveryZone === "Inside Dhaka City" ? "Dhaka" : "Bangladesh",
      cus_country: "Bangladesh",
      cus_phone: order.customerPhone || "01700000000",
      ship_name: order.customerName || "Customer",
      ship_add1: order.deliveryAddress || "Dhaka",
      ship_city: order.deliveryZone === "Inside Dhaka City" ? "Dhaka" : "Bangladesh",
      ship_postcode: "1205",
      ship_country: "Bangladesh",
    });

    const gwRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    const gwData = await gwRes.json();

    if (gwData?.status !== "SUCCESS" || !gwData?.GatewayPageURL) {
      return res.status(502).json({
        error: gwData?.failedreason || "SSLCommerz gateway session failed.",
      });
    }

    return res.json({ gatewayUrl: gwData.GatewayPageURL });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.all("/payments/sslcommerz/success/:orderNumber", async (req, res) => {
  const { orderNumber } = req.params;
  const mode = String(req.query.mode || "full");
  const isAdvance = mode === "delivery_advance";
  const redirectBase =
    req.query.redirect ||
    (process.env.FRONTEND_URL || "http://localhost:3000").split(",")[0].trim();

  // Atomically transition ONLY ONCE from "Unpaid" so parallel success_url + ipn_url never duplicate timeline or email
  const existing = await Order.findOne({ orderNumber }).lean();
  if (existing && existing.paymentStatus === "Unpaid") {
    const adv = Number(existing.deliveryCharge || 0);
    const total = Number(existing.total || 0);
    const nextStatus = existing.status === "Pending" ? "Confirmed" : existing.status;
    const historyNote = isAdvance
      ? `COD Advance Delivery Charge (৳${adv}) paid via SSLCommerz — Due on delivery: ৳${Math.max(
          0,
          total - adv
        )}`
      : `SSLCommerz online payment received (৳${total})`;

    const updatedOrder = await Order.findOneAndUpdate(
      { orderNumber, paymentStatus: "Unpaid" },
      {
        $set: {
          paymentStatus: isAdvance ? "Partial" : "Paid",
          paidAmount: isAdvance ? adv : total,
          due: isAdvance ? Math.max(0, total - adv) : 0,
          status: nextStatus,
        },
        $push: {
          statusHistory: {
            status: nextStatus,
            note: historyNote,
            changedBy: "SSLCommerz",
            at: new Date(),
          },
        },
      },
      { new: true }
    ).lean();

    if (updatedOrder && updatedOrder.customerEmail) {
      await sendOrderConfirmationEmail(updatedOrder);
    }
  }

  return res.redirect(
    302,
    `${String(redirectBase).replace(/\/$/, "")}/payment/success?gateway=sslcommerz&mode=${encodeURIComponent(
      mode
    )}&orderNo=${encodeURIComponent(orderNumber)}`
  );
});

router.all("/payments/sslcommerz/fail/:orderNumber", async (req, res) => {
  const { orderNumber } = req.params;
  const redirectBase =
    req.query.redirect ||
    (process.env.FRONTEND_URL || "http://localhost:3000").split(",")[0].trim();
  return res.redirect(
    302,
    `${String(redirectBase).replace(/\/$/, "")}/payment/failed?gateway=sslcommerz&orderNo=${encodeURIComponent(
      orderNumber
    )}`
  );
});

router.all("/payments/sslcommerz/cancel/:orderNumber", async (req, res) => {
  const { orderNumber } = req.params;
  const redirectBase =
    req.query.redirect ||
    (process.env.FRONTEND_URL || "http://localhost:3000").split(",")[0].trim();
  return res.redirect(
    302,
    `${String(redirectBase).replace(/\/$/, "")}/payment/cancelled?gateway=sslcommerz&orderNo=${encodeURIComponent(
      orderNumber
    )}`
  );
});

// ==================== AAMARPAY PAYMENT GATEWAY ====================
router.post("/payments/aamarpay/init", async (req, res) => {
  try {
    const { orderNumber, frontendOrigin, mode = "full" } = req.body;
    const order = await Order.findOne({ orderNumber }).lean();
    if (!order) return res.status(404).json({ error: "Order not found" });

    const isAdvance = mode === "delivery_advance";
    const chargeAmount = isAdvance ? Number(order.deliveryCharge || 0) : Number(order.total || 0);
    if (chargeAmount <= 0) {
      return res.status(400).json({ error: "Invalid payable amount." });
    }

    const integrations = await IntegrationSettings.findOne({ key: "singleton" }).lean();
    const payCfg = integrations?.payments || {};
    if (!payCfg.aamarpayEnabled || !payCfg.aamarpayStoreId || !payCfg.aamarpaySignatureKey) {
      return res.status(400).json({ error: "aamarPay is not enabled or configured." });
    }

    const proto = String(req.headers["x-forwarded-proto"] || req.protocol || "https").split(",")[0].trim();
    const host = String(req.headers["x-forwarded-host"] || req.get("host") || "localhost:5000").split(",")[0].trim();
    const cleanBackend = `${proto}://${host}`;
    const cleanFrontend = (
      frontendOrigin ||
      (process.env.FRONTEND_URL || "http://localhost:3000").split(",")[0]
    )
      .trim()
      .replace(/\/$/, "");

    const isSandbox =
      payCfg.aamarpaySandbox !== undefined ? !!payCfg.aamarpaySandbox : true;
    const endpoint = isSandbox
      ? "https://sandbox.aamarpay.com/jsonpost.php"
      : "https://secure.aamarpay.com/jsonpost.php";

    const payload = {
      store_id: payCfg.aamarpayStoreId.trim(),
      signature_key: payCfg.aamarpaySignatureKey.trim(),
      tran_id: `${order.orderNumber}-${isAdvance ? "DEL-" : ""}${Date.now().toString().slice(-4)}`,
      amount: String(chargeAmount),
      currency: "BDT",
      desc: isAdvance
        ? `Advance Delivery Charge for Order ${order.orderNumber}`
        : (order.items || [])
            .map((i) => i.name)
            .join(", ")
            .slice(0, 180) || "Easy Bazar Order",
      cus_name: order.customerName || "Customer",
      cus_email: order.customerEmail || "customer@easybazar.com",
      cus_add1: order.deliveryAddress || "Dhaka",
      cus_add2: order.deliveryZone || "Dhaka",
      cus_city: order.deliveryZone === "Inside Dhaka City" ? "Dhaka" : "Bangladesh",
      cus_state: "Dhaka",
      cus_postcode: "1205",
      cus_country: "Bangladesh",
      cus_phone: order.customerPhone || "01700000000",
      success_url: `${cleanBackend}/api/store/payments/aamarpay/success/${encodeURIComponent(
        order.orderNumber
      )}?redirect=${encodeURIComponent(cleanFrontend)}&mode=${encodeURIComponent(mode)}`,
      fail_url: `${cleanBackend}/api/store/payments/aamarpay/fail/${encodeURIComponent(
        order.orderNumber
      )}?redirect=${encodeURIComponent(cleanFrontend)}`,
      cancel_url: `${cleanBackend}/api/store/payments/aamarpay/cancel/${encodeURIComponent(
        order.orderNumber
      )}?redirect=${encodeURIComponent(cleanFrontend)}`,
      type: "json",
    };

    let gwRes;
    try {
      gwRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000),
      });
    } catch (fetchErr) {
      return res.status(502).json({
        error: isSandbox
          ? "aamarPay Sandbox server (sandbox.aamarpay.com) is currently unreachable or timed out. Please try again later or use Live credentials."
          : `Could not reach aamarPay gateway: ${fetchErr.message}`,
      });
    }

    const rawText = await gwRes.text();
    let gwData = null;
    try {
      gwData = JSON.parse(rawText);
    } catch {
      return res.status(502).json({
        error: `aamarPay returned unexpected response (${gwRes.status}): ${rawText.slice(0, 140)}`,
      });
    }

    if (gwData?.result !== "true" || !gwData?.payment_url) {
      const reason =
        typeof gwData === "object"
          ? Object.values(gwData).filter(Boolean).join(" • ")
          : "aamarPay gateway session failed.";
      return res.status(502).json({
        error: reason || "aamarPay gateway session failed.",
      });
    }

    const paymentUrl = String(gwData.payment_url).startsWith("http")
      ? gwData.payment_url
      : `${isSandbox ? "https://sandbox.aamarpay.com" : "https://secure.aamarpay.com"}/${String(
          gwData.payment_url
        ).replace(/^\/+/, "")}`;

    return res.json({ gatewayUrl: paymentUrl });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.all("/payments/aamarpay/success/:orderNumber", async (req, res) => {
  const { orderNumber } = req.params;
  const mode = String(req.query.mode || "full");
  const isAdvance = mode === "delivery_advance";
  const redirectBase =
    req.query.redirect ||
    (process.env.FRONTEND_URL || "http://localhost:3000").split(",")[0].trim();

  const existing = await Order.findOne({ orderNumber }).lean();
  if (existing && existing.paymentStatus === "Unpaid") {
    const adv = Number(existing.deliveryCharge || 0);
    const total = Number(existing.total || 0);
    const nextStatus = existing.status === "Pending" ? "Confirmed" : existing.status;
    const historyNote = isAdvance
      ? `COD Advance Delivery Charge (৳${adv}) paid via aamarPay — Due on delivery: ৳${Math.max(
          0,
          total - adv
        )}`
      : `aamarPay online payment received (৳${total})`;

    const updatedOrder = await Order.findOneAndUpdate(
      { orderNumber, paymentStatus: "Unpaid" },
      {
        $set: {
          paymentStatus: isAdvance ? "Partial" : "Paid",
          paidAmount: isAdvance ? adv : total,
          due: isAdvance ? Math.max(0, total - adv) : 0,
          status: nextStatus,
        },
        $push: {
          statusHistory: {
            status: nextStatus,
            note: historyNote,
            changedBy: "aamarPay",
            at: new Date(),
          },
        },
      },
      { new: true }
    ).lean();

    if (updatedOrder && updatedOrder.customerEmail) {
      await sendOrderConfirmationEmail(updatedOrder);
    }
  }

  return res.redirect(
    302,
    `${String(redirectBase).replace(/\/$/, "")}/payment/success?gateway=aamarpay&mode=${encodeURIComponent(
      mode
    )}&orderNo=${encodeURIComponent(orderNumber)}`
  );
});

router.all("/payments/aamarpay/fail/:orderNumber", async (req, res) => {
  const { orderNumber } = req.params;
  const redirectBase =
    req.query.redirect ||
    (process.env.FRONTEND_URL || "http://localhost:3000").split(",")[0].trim();
  return res.redirect(
    302,
    `${String(redirectBase).replace(/\/$/, "")}/payment/failed?gateway=aamarpay&orderNo=${encodeURIComponent(
      orderNumber
    )}`
  );
});

router.all("/payments/aamarpay/cancel/:orderNumber", async (req, res) => {
  const { orderNumber } = req.params;
  const redirectBase =
    req.query.redirect ||
    (process.env.FRONTEND_URL || "http://localhost:3000").split(",")[0].trim();
  return res.redirect(
    302,
    `${String(redirectBase).replace(/\/$/, "")}/payment/cancelled?gateway=aamarpay&orderNo=${encodeURIComponent(
      orderNumber
    )}`
  );
});

// ==================== REAL GOOGLE OAUTH SIGN-IN ====================
router.post("/auth/google", async (req, res) => {
  try {
    const { accessToken, credential } = req.body || {};
    if (!accessToken && !credential) {
      return res.status(400).json({ error: "Google token is required." });
    }

    let gUser = null;
    if (accessToken) {
      const r = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) return res.status(401).json({ error: "Invalid or expired Google access token." });
      gUser = await r.json();
    } else if (credential) {
      const r = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (!r.ok) return res.status(401).json({ error: "Invalid Google ID token." });
      gUser = await r.json();
    }

    const email = String(gUser?.email || "").trim().toLowerCase();
    const name = String(gUser?.name || email.split("@")[0] || "Google User").trim();
    const picture = String(gUser?.picture || "").trim();

    if (!email) {
      return res.status(400).json({ error: "Could not retrieve email from Google account." });
    }

    // 1. Check if this Google email belongs to an Admin / Staff account
    const adminUser = await AdminUser.findOne({ email });
    if (adminUser) {
      if (!adminUser.active) {
        return res.status(403).json({ error: "This admin account has been deactivated." });
      }
      const roleDoc = await Role.findOne({ name: adminUser.role }).lean();
      const token = signAdminJwt({
        sub: adminUser._id.toString(),
        email: adminUser.email,
        username: adminUser.username,
        name: adminUser.fullName,
        role: adminUser.role,
      });

      const isProd = process.env.NODE_ENV === "production" || !!process.env.VERCEL;
      res.cookie("eb_jwt", token, {
        httpOnly: true,
        sameSite: isProd ? "none" : "lax",
        secure: isProd,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      if (picture && !adminUser.avatar) {
        adminUser.avatar = picture;
      }
      adminUser.lastLoginAt = new Date();
      await adminUser.save();

      await logAudit({
        channel: "auth",
        severity: "Info",
        action: "ADMIN_LOGIN",
        details: `${adminUser.fullName} (${adminUser.role}) signed in via Google OAuth`,
        user: adminUser.fullName,
        ipAddress: req.ip,
      });

      return res.json({
        isAdmin: true,
        token,
        user: {
          id: adminUser._id.toString(),
          fullName: adminUser.fullName,
          username: adminUser.username,
          email: adminUser.email,
          phone: adminUser.phone,
          address: adminUser.address,
          avatar: adminUser.avatar || picture,
          role: adminUser.role,
          permissions: roleDoc?.permissions || ["*"],
        },
      });
    }

    // 2. Otherwise sign in / register as a Customer with their real Google email & photo
    const customer = await Customer.findOneAndUpdate(
      { email },
      {
        $set: { name, email },
        $setOnInsert: { address: "", district: "Dhaka" },
      },
      { upsert: true, new: true }
    ).lean();

    return res.json({
      isAdmin: false,
      customer: {
        name: customer.name || name,
        email: customer.email || email,
        phone: customer.phone || "",
        address: customer.address || "",
        district: customer.district || "Dhaka",
        avatar: picture,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Google sign-in failed." });
  }
});

// ==================== CUSTOMER DELIVERED ORDER REVIEWS & PHOTO UPLOAD ====================
const reviewUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.post("/reviews/upload", reviewUpload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Please choose an image to upload." });
    }
    const integrations = await IntegrationSettings.findOne({ key: "singleton" }).lean();
    const apiKey = (
      integrations?.imgbb?.apiKey ||
      process.env.IMGBB_API_KEY ||
      ""
    ).trim();

    if (!apiKey) {
      // Fallback to compact data URL if ImgBB key is not set
      const mime = req.file.mimetype || "image/jpeg";
      const dataUrl = `data:${mime};base64,${req.file.buffer.toString("base64")}`;
      return res.json({ url: dataUrl, provider: "inline" });
    }

    const formData = new URLSearchParams();
    formData.append("image", req.file.buffer.toString("base64"));
    if (req.file.originalname) {
      formData.append("name", path.parse(req.file.originalname).name);
    }

    const imgbbRes = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData.toString(),
        signal: AbortSignal.timeout(9000),
      }
    );
    const imgbbJson = await imgbbRes.json();
    if (!imgbbRes.ok || !imgbbJson?.success) {
      return res.status(502).json({
        error: imgbbJson?.error?.message || "Image upload failed.",
      });
    }

    return res.json({
      url: imgbbJson.data.display_url || imgbbJson.data.url,
      provider: "imgbb",
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to upload photo." });
  }
});

router.post("/reviews", async (req, res) => {
  try {
    const {
      productName = "",
      orderNumber = "",
      reviewerName = "",
      reviewerPhone = "",
      rating = 5,
      reviewText = "",
      images = [],
    } = req.body || {};

    if (!productName.trim() || !reviewerName.trim() || !reviewText.trim()) {
      return res
        .status(400)
        .json({ error: "Product name, your name, and review message are required." });
    }

    if (!orderNumber?.trim()) {
      return res.status(403).json({
        error: "শুধুমাত্র এই পণ্যটি কিনে ডেলিভারি পাওয়ার পর রিভিউ দেওয়া যাবে।",
      });
    }

    const verifiedOrder = await Order.findOne({
      orderNumber: orderNumber.trim(),
      status: "Delivered",
      "items.name": { $regex: `^${productName.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
    }).lean();

    if (!verifiedOrder) {
      return res.status(403).json({
        error: "শুধুমাত্র এই পণ্যটি কিনে ডেলিভারি পাওয়ার পর রিভিউ দেওয়া যাবে (Verified Purchase required)।",
      });
    }

    const duplicate = await ProductReview.findOne({
      orderNumber: verifiedOrder.orderNumber,
      productName: productName.trim(),
    }).lean();
    if (duplicate) {
      return res.status(409).json({ error: "আপনি এই অর্ডারের পণ্যটিতে ইতিমধ্যে রিভিউ দিয়েছেন।" });
    }

    const settings = await SiteSettings.findOne({ key: "singleton" }).lean();
    const autoApprove = !!settings?.reviewSettings?.autoApprove;
    const cleanImages = Array.isArray(images)
      ? images.filter((u) => typeof u === "string" && u.trim()).slice(0, 5)
      : [];

    const review = await ProductReview.create({
      productName: productName.trim(),
      orderNumber: verifiedOrder.orderNumber,
      reviewerName: reviewerName.trim(),
      reviewerPhone: String(reviewerPhone || verifiedOrder.customerPhone || "").trim(),
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      reviewText: reviewText.trim(),
      images: cleanImages,
      status: autoApprove ? "Approved" : "Pending",
    });

    return res.status(201).json({
      review,
      message: autoApprove
        ? "ধন্যবাদ! আপনার রিভিউটি পাবলিশ হয়েছে।"
        : "ধন্যবাদ! আপনার রিভিউটি সফলভাবে জমা হয়েছে।",
    });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

export default router;
