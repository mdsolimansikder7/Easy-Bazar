import express from "express";
import { Product, ComboProduct, Category, Brand } from "../models/CatalogModels.js";
import { requireAuth } from "../middleware/auth.js";
import { slugify, logAudit } from "../utils/helpers.js";

const router = express.Router();
router.use(requireAuth);

// ==================== PRODUCTS ====================
router.get("/products", async (req, res) => {
  try {
    const { q = "", category = "", brand = "", status = "All" } = req.query;
    const filter = {};
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { slug: { $regex: q, $options: "i" } },
        { sku: { $regex: q, $options: "i" } },
      ];
    }
    if (category && category !== "All") filter.categories = category;
    if (brand && brand !== "All") filter.brand = brand;
    if (status === "Active") filter.active = true;
    if (status === "Inactive") filter.active = false;
    if (status === "TopSelling") filter.topSelling = true;

    const [products, totalCount, topSellingCount] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).lean(),
      Product.countDocuments(),
      Product.countDocuments({ topSelling: true }),
    ]);

    return res.json({ products, totalCount, topSellingCount });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post("/products", async (req, res) => {
  try {
    const body = req.body;
    const slug = body.slug?.trim() || slugify(body.name) + "-" + Date.now().toString().slice(-4);
    const product = await Product.create({ ...body, slug });
    await logAudit({
      channel: "catalog",
      action: "PRODUCT_CREATED",
      details: `Created product ${product.name}`,
      user: req.user.fullName,
    });
    return res.status(201).json({ product });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.put("/products/:id", async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!product) return res.status(404).json({ error: "Product not found" });
    return res.json({ product });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.delete("/products/:id", async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== COMBO PRODUCTS ====================
router.get("/combos", async (req, res) => {
  const { q = "", status = "All" } = req.query;
  const filter = {};
  if (q) {
    filter.$or = [
      { name: { $regex: q, $options: "i" } },
      { slug: { $regex: q, $options: "i" } },
    ];
  }
  if (status && status !== "All") filter.status = status.toLowerCase();
  const combos = await ComboProduct.find(filter).sort({ createdAt: -1 }).lean();
  return res.json({ combos });
});

router.post("/combos", async (req, res) => {
  try {
    const body = req.body;
    const regularTotal = (body.products || []).reduce(
      (s, p) => s + (Number(p.price) || 0) * (Number(p.qty) || 1),
      0
    );
    const discountAmount = Number(body.discountAmount || 0);
    const savings =
      body.discountType === "percentage"
        ? Math.round((regularTotal * discountAmount) / 100)
        : discountAmount;
    const comboPrice = Math.max(0, regularTotal - savings);
    const slug = body.slug?.trim() || slugify(body.name) + "-" + Date.now().toString().slice(-4);

    const combo = await ComboProduct.create({
      ...body,
      slug,
      regularTotal,
      comboPrice,
      savings,
    });
    return res.status(201).json({ combo });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.put("/combos/:id", async (req, res) => {
  try {
    const body = req.body;
    if (body.products) {
      const regularTotal = body.products.reduce(
        (s, p) => s + (Number(p.price) || 0) * (Number(p.qty) || 1),
        0
      );
      const discountAmount = Number(body.discountAmount || 0);
      const savings =
        body.discountType === "percentage"
          ? Math.round((regularTotal * discountAmount) / 100)
          : discountAmount;
      body.regularTotal = regularTotal;
      body.savings = savings;
      body.comboPrice = Math.max(0, regularTotal - savings);
    }
    const combo = await ComboProduct.findByIdAndUpdate(req.params.id, body, { new: true });
    return res.json({ combo });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.delete("/combos/:id", async (req, res) => {
  await ComboProduct.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== CATEGORIES ====================
router.get("/categories", async (req, res) => {
  const { q = "", status = "All" } = req.query;
  const filter = {};
  if (q) {
    filter.$or = [
      { name: { $regex: q, $options: "i" } },
      { slug: { $regex: q, $options: "i" } },
    ];
  }
  if (status === "Active") filter.active = true;
  if (status === "Inactive") filter.active = false;

  const [categories, products] = await Promise.all([
    Category.find(filter).sort({ sortOrder: 1, createdAt: 1 }).lean(),
    Product.find({}, { categories: 1 }).lean(),
  ]);

  const enriched = categories.map((c) => ({
    ...c,
    productCount: products.filter((p) => (p.categories || []).includes(c.name)).length,
  }));

  return res.json({ categories: enriched });
});

router.post("/categories", async (req, res) => {
  try {
    const body = req.body;
    const slug = body.slug?.trim() || slugify(body.name);
    const count = await Category.countDocuments();
    const category = await Category.create({
      ...body,
      parentId: body.parentId || null,
      slug,
      sortOrder: body.sortOrder ?? count,
    });
    return res.status(201).json({ category });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.put("/categories/:id", async (req, res) => {
  try {
    const body = { ...req.body };
    if (body.parentId === "") body.parentId = null;
    const category = await Category.findByIdAndUpdate(req.params.id, body, { new: true });
    return res.json({ category });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.delete("/categories/:id", async (req, res) => {
  await Category.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== BRANDS ====================
router.get("/brands", async (req, res) => {
  const { q = "", status = "All" } = req.query;
  const filter = {};
  if (q) {
    filter.$or = [
      { name: { $regex: q, $options: "i" } },
      { slug: { $regex: q, $options: "i" } },
    ];
  }
  if (status === "Active") filter.active = true;
  if (status === "Inactive") filter.active = false;

  const [brands, products] = await Promise.all([
    Brand.find(filter).sort({ sortOrder: 1, createdAt: 1 }).lean(),
    Product.find({}, { brand: 1 }).lean(),
  ]);

  const enriched = brands.map((b) => ({
    ...b,
    productCount: products.filter((p) => p.brand === b.name).length,
  }));

  return res.json({ brands: enriched });
});

router.post("/brands", async (req, res) => {
  try {
    const body = req.body;
    const slug = body.slug?.trim() || slugify(body.name);
    const count = await Brand.countDocuments();
    const brand = await Brand.create({ ...body, slug, sortOrder: body.sortOrder ?? count });
    return res.status(201).json({ brand });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.put("/brands/:id", async (req, res) => {
  const brand = await Brand.findByIdAndUpdate(req.params.id, req.body, { new: true });
  return res.json({ brand });
});

router.delete("/brands/:id", async (req, res) => {
  await Brand.findByIdAndDelete(req.params.id);
  return res.json({ ok: true });
});

// ==================== INVENTORY ====================
router.get("/inventory", async (req, res) => {
  const { tab = "all", q = "" } = req.query;
  const products = await Product.find().sort({ stock: 1 }).lean();

  const totalProducts = products.length;
  const unitsInStock = products.reduce((s, p) => s + (p.stock || 0), 0);
  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
  const outOfStockCount = products.filter((p) => p.stock <= 0).length;

  let filtered = products;
  if (tab === "in_stock") filtered = filtered.filter((p) => p.stock > 5);
  if (tab === "low_stock") filtered = filtered.filter((p) => p.stock > 0 && p.stock <= 5);
  if (tab === "out_of_stock") filtered = filtered.filter((p) => p.stock <= 0);
  if (q) {
    const ql = q.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.name?.toLowerCase().includes(ql) ||
        p.sku?.toLowerCase().includes(ql)
    );
  }

  return res.json({
    kpis: { totalProducts, unitsInStock, lowStockCount, outOfStockCount },
    products: filtered,
  });
});

router.patch("/inventory/:id/stock", async (req, res) => {
  try {
    const { stock, variations } = req.body;
    const update = {};
    if (stock !== undefined) update.stock = Math.max(0, Number(stock));
    if (variations !== undefined) {
      update.variations = variations;
      // Recalculate total stock from variations if provided
      const vTotal = variations.reduce(
        (sum, g) => sum + (g.options || []).reduce((s2, o) => s2 + (Number(o.stock) || 0), 0),
        0
      );
      if (stock === undefined) update.stock = vTotal;
    }
    const product = await Product.findByIdAndUpdate(req.params.id, update, { new: true });
    return res.json({ product });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

export default router;
