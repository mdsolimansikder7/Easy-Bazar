import express from "express";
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
  WhatsappTemplate,
} from "../models/ContentModels.js";
import { SiteSettings } from "../models/SystemModels.js";
import { requireAuth } from "../middleware/auth.js";
import { slugify } from "../utils/helpers.js";

const router = express.Router();
router.use(requireAuth);

// ==================== HOMEPAGE ====================
router.get("/homepage", async (req, res) => {
  const [sections, categoryRows, settings] = await Promise.all([
    HomepageSection.find().sort({ sortOrder: 1 }).lean(),
    HomepageCategoryRow.find().sort({ sortOrder: 1 }).lean(),
    SiteSettings.findOne({ key: "singleton" }).lean(),
  ]);
  return res.json({
    sections,
    categoryRows,
    comboCarousel: settings?.comboCarousel || {
      title: "Combo Offers",
      placement: "Before Wide Banner",
    },
  });
});

router.put("/homepage/sections", async (req, res) => {
  const { sections = [] } = req.body;
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    await HomepageSection.findByIdAndUpdate(s._id, {
      title: s.title,
      shows: s.shows,
      enabled: s.enabled,
      sortOrder: i,
    });
  }
  const updated = await HomepageSection.find().sort({ sortOrder: 1 }).lean();
  return res.json({ sections: updated });
});

router.put("/homepage/combo-carousel", async (req, res) => {
  await SiteSettings.findOneAndUpdate(
    { key: "singleton" },
    { $set: { comboCarousel: req.body } },
    { upsert: true }
  );
  return res.json({ ok: true });
});

router.post("/homepage/category-rows", async (req, res) => {
  const count = await HomepageCategoryRow.countDocuments();
  const row = await HomepageCategoryRow.create({ ...req.body, sortOrder: count });
  return res.status(201).json({ row });
});

router.put("/homepage/category-rows/:id", async (req, res) => {
  const row = await HomepageCategoryRow.findByIdAndUpdate(req.params.id, req.body, { new: true });
  return res.json({ row });
});

router.delete("/homepage/category-rows/:id", async (req, res) => {
  await HomepageCategoryRow.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== HERO SLIDER ====================
router.get("/hero-slider", async (req, res) => {
  const { type = "all" } = req.query;
  const filter = type && type !== "all" ? { type } : {};
  const [slides, settings] = await Promise.all([
    HeroSlide.find(filter).sort({ sortOrder: 1 }).lean(),
    SiteSettings.findOne({ key: "singleton" }).lean(),
  ]);
  return res.json({
    slides,
    options: settings?.sliderOptions || {
      enabled: true,
      autoPlay: true,
      showArrows: true,
      showDots: true,
      hideSideOnMobile: true,
      delayMs: 4500,
    },
  });
});

router.post("/hero-slider", async (req, res) => {
  const count = await HeroSlide.countDocuments();
  const slide = await HeroSlide.create({ ...req.body, sortOrder: count });
  return res.status(201).json({ slide });
});

router.put("/hero-slider/options", async (req, res) => {
  await SiteSettings.findOneAndUpdate(
    { key: "singleton" },
    { $set: { sliderOptions: req.body } },
    { upsert: true }
  );
  return res.json({ ok: true });
});

router.put("/hero-slider/reorder", async (req, res) => {
  const { ids = [] } = req.body;
  for (let i = 0; i < ids.length; i++) {
    await HeroSlide.findByIdAndUpdate(ids[i], { sortOrder: i });
  }
  return res.json({ ok: true });
});

router.put("/hero-slider/:id", async (req, res) => {
  const slide = await HeroSlide.findByIdAndUpdate(req.params.id, req.body, { new: true });
  return res.json({ slide });
});

router.delete("/hero-slider/:id", async (req, res) => {
  await HeroSlide.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== HERO BADGES ====================
router.get("/hero-badges", async (req, res) => {
  const badges = await HeroBadge.find().sort({ sortOrder: 1 }).lean();
  return res.json({ badges });
});

router.post("/hero-badges", async (req, res) => {
  const badge = await HeroBadge.create(req.body);
  return res.status(201).json({ badge });
});

router.put("/hero-badges/:id", async (req, res) => {
  const badge = await HeroBadge.findByIdAndUpdate(req.params.id, req.body, { new: true });
  return res.json({ badge });
});

router.delete("/hero-badges/:id", async (req, res) => {
  await HeroBadge.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== FOOTER & CONTACT ====================
router.get("/footer", async (req, res) => {
  const settings = await SiteSettings.findOne({ key: "singleton" }).lean();
  return res.json({ footer: settings?.footer || {} });
});

router.put("/footer", async (req, res) => {
  await SiteSettings.findOneAndUpdate(
    { key: "singleton" },
    { $set: { footer: req.body } },
    { upsert: true }
  );
  return res.json({ ok: true });
});

// ==================== STORE REVIEWS ====================
router.get("/reviews", async (req, res) => {
  const reviews = await StoreReview.find().sort({ sortOrder: 1 }).lean();
  return res.json({ reviews });
});

router.post("/reviews", async (req, res) => {
  const count = await StoreReview.countDocuments();
  const review = await StoreReview.create({ ...req.body, sortOrder: count });
  return res.status(201).json({ review });
});

router.put("/reviews/:id", async (req, res) => {
  const review = await StoreReview.findByIdAndUpdate(req.params.id, req.body, { new: true });
  return res.json({ review });
});

router.delete("/reviews/:id", async (req, res) => {
  await StoreReview.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== MENU MANAGER ====================
router.get("/menus", async (req, res) => {
  const { location } = req.query;
  const filter = location ? { location } : {};
  const items = await MenuItem.find(filter).sort({ sortOrder: 1 }).lean();
  return res.json({ items });
});

router.post("/menus", async (req, res) => {
  const item = await MenuItem.create(req.body);
  return res.status(201).json({ item });
});

router.put("/menus/:id", async (req, res) => {
  const item = await MenuItem.findByIdAndUpdate(req.params.id, req.body, { new: true });
  return res.json({ item });
});

router.delete("/menus/:id", async (req, res) => {
  await MenuItem.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== PRODUCT REVIEWS ====================
router.get("/product-reviews", async (req, res) => {
  const { status = "All", q = "" } = req.query;
  const filter = {};
  if (status && status !== "All") filter.status = status;
  if (q) {
    filter.$or = [
      { reviewerName: { $regex: q, $options: "i" } },
      { productName: { $regex: q, $options: "i" } },
      { reviewText: { $regex: q, $options: "i" } },
    ];
  }
  const [reviews, all, settings] = await Promise.all([
    ProductReview.find(filter).sort({ createdAt: -1 }).lean(),
    ProductReview.find({}, { status: 1 }).lean(),
    SiteSettings.findOne({ key: "singleton" }).lean(),
  ]);

  return res.json({
    reviews,
    kpis: {
      pending: all.filter((r) => r.status === "Pending").length,
      approved: all.filter((r) => r.status === "Approved").length,
      rejected: all.filter((r) => r.status === "Rejected").length,
    },
    settings: settings?.reviewSettings || { enabled: true, autoApprove: false },
  });
});

router.put("/product-reviews/settings", async (req, res) => {
  await SiteSettings.findOneAndUpdate(
    { key: "singleton" },
    { $set: { reviewSettings: req.body } },
    { upsert: true }
  );
  return res.json({ ok: true });
});

router.patch("/product-reviews/:id", async (req, res) => {
  const review = await ProductReview.findByIdAndUpdate(req.params.id, req.body, { new: true });
  return res.json({ review });
});

router.delete("/product-reviews/:id", async (req, res) => {
  await ProductReview.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== POPUP ADS ====================
router.get("/popup-ads", async (req, res) => {
  const popups = await PopupAd.find().sort({ createdAt: -1 }).lean();
  return res.json({ popups });
});

router.post("/popup-ads", async (req, res) => {
  const popup = await PopupAd.create(req.body);
  return res.status(201).json({ popup });
});

router.put("/popup-ads/:id", async (req, res) => {
  const popup = await PopupAd.findByIdAndUpdate(req.params.id, req.body, { new: true });
  return res.json({ popup });
});

router.delete("/popup-ads/:id", async (req, res) => {
  await PopupAd.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== FAQS ====================
router.get("/faqs", async (req, res) => {
  const faqs = await Faq.find().sort({ sortOrder: 1 }).lean();
  return res.json({ faqs });
});

router.post("/faqs", async (req, res) => {
  const faq = await Faq.create(req.body);
  return res.status(201).json({ faq });
});

router.put("/faqs/:id", async (req, res) => {
  const faq = await Faq.findByIdAndUpdate(req.params.id, req.body, { new: true });
  return res.json({ faq });
});

router.delete("/faqs/:id", async (req, res) => {
  await Faq.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== FEATURES ====================
router.get("/features", async (req, res) => {
  const features = await FeatureItem.find().sort({ sortOrder: 1 }).lean();
  return res.json({ features });
});

router.post("/features", async (req, res) => {
  const feature = await FeatureItem.create(req.body);
  return res.status(201).json({ feature });
});

router.put("/features/:id", async (req, res) => {
  const feature = await FeatureItem.findByIdAndUpdate(req.params.id, req.body, { new: true });
  return res.json({ feature });
});

router.delete("/features/:id", async (req, res) => {
  await FeatureItem.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== CMS PAGES ====================
router.get("/pages", async (req, res) => {
  const { q = "", status = "All" } = req.query;
  const filter = {};
  if (q) {
    filter.$or = [
      { title: { $regex: q, $options: "i" } },
      { slug: { $regex: q, $options: "i" } },
    ];
  }
  if (status === "Published") filter.published = true;
  if (status === "Draft") filter.published = false;

  const pages = await CmsPage.find(filter).sort({ sortOrder: 1 }).lean();
  return res.json({ pages });
});

router.post("/pages", async (req, res) => {
  try {
    const slug = req.body.slug?.trim() || slugify(req.body.title);
    const page = await CmsPage.create({ ...req.body, slug });
    return res.status(201).json({ page });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.put("/pages/:id", async (req, res) => {
  const page = await CmsPage.findByIdAndUpdate(req.params.id, req.body, { new: true });
  return res.json({ page });
});

router.delete("/pages/:id", async (req, res) => {
  await CmsPage.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== LANDING PAGES ====================
router.get("/landing-pages", async (req, res) => {
  const { q = "", status = "All" } = req.query;
  const filter = {};
  if (q) {
    filter.$or = [
      { title: { $regex: q, $options: "i" } },
      { slug: { $regex: q, $options: "i" } },
    ];
  }
  if (status && status !== "All") filter.status = status;

  const [pages, all] = await Promise.all([
    LandingPage.find(filter).sort({ createdAt: -1 }).lean(),
    LandingPage.find({}, { views: 1, ordersCount: 1 }).lean(),
  ]);

  const totalViews = all.reduce((s, p) => s + (p.views || 0), 0);
  const totalOrders = all.reduce((s, p) => s + (p.ordersCount || 0), 0);
  const conversionRate = totalViews > 0 ? Number(((totalOrders / totalViews) * 100).toFixed(2)) : 0;

  return res.json({
    pages,
    kpis: {
      totalPages: all.length,
      totalViews,
      totalOrders,
      conversionRate,
    },
  });
});

router.post("/landing-pages", async (req, res) => {
  try {
    const slug = req.body.slug?.trim() || slugify(req.body.title) + "-" + Date.now().toString().slice(-3);
    const page = await LandingPage.create({ ...req.body, slug });
    return res.status(201).json({ page });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.put("/landing-pages/:id", async (req, res) => {
  const page = await LandingPage.findByIdAndUpdate(req.params.id, req.body, { new: true });
  return res.json({ page });
});

router.delete("/landing-pages/:id", async (req, res) => {
  await LandingPage.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== WHATSAPP TEMPLATES ====================
router.get("/whatsapp-templates", async (req, res) => {
  const templates = await WhatsappTemplate.find().lean();
  return res.json({ templates });
});

router.put("/whatsapp-templates", async (req, res) => {
  const { templates = [] } = req.body;
  for (const t of templates) {
    await WhatsappTemplate.findOneAndUpdate(
      { statusKey: t.statusKey },
      { enabled: t.enabled, isDefault: t.isDefault, body: t.body },
      { upsert: true }
    );
  }
  const updated = await WhatsappTemplate.find().lean();
  return res.json({ templates: updated });
});

export default router;
