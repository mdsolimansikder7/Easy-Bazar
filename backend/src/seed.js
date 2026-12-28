import bcrypt from "bcryptjs";
import AdminUser from "./models/AdminUser.js";
import Role, { ALL_PERMISSIONS } from "./models/Role.js";
import { Category, Brand, Product, ComboProduct } from "./models/CatalogModels.js";
import {
  Order,
  IncompleteCheckout,
  ReturnRequest,
  Customer,
  BlockedCustomer,
  Coupon,
} from "./models/SalesModels.js";
import { ChatConversation, Notification } from "./models/CommunicationModels.js";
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
} from "./models/ContentModels.js";
import { SiteSettings, IntegrationSettings, AuditLog } from "./models/SystemModels.js";

export async function seedDatabaseIfEmpty() {
  // Ensure customers.phone_1 is sparse unique so Google OAuth users without a phone never collide on { phone: "" }
  try {
    const custCol = Customer.collection;
    await custCol.updateMany({ phone: "" }, { $unset: { phone: 1 } });
    const indexes = await custCol.indexes().catch(() => []);
    const phoneIdx = indexes.find((idx) => idx.name === "phone_1");
    if (phoneIdx && !phoneIdx.sparse) {
      await custCol.dropIndex("phone_1");
      await custCol.createIndex({ phone: 1 }, { unique: true, sparse: true });
      console.log("[Seed] Upgraded customers.phone_1 to sparse unique index");
    }
  } catch {
    // ignore if collection doesn't exist yet
  }

  const userCount = await AdminUser.countDocuments();
  if (userCount > 0) {
    // Ensure a dedicated read-only Demo Admin account always exists alongside the main Admin
    const demoExists = await AdminUser.findOne({ email: "demo@easybazar.com" }).lean();
    if (!demoExists) {
      await AdminUser.updateOne(
        { email: "admin@easybazar.com", username: "demo" },
        { $set: { username: "admin" } }
      );
      const demoHash = await bcrypt.hash("12345678", 10);
      await AdminUser.create({
        fullName: "Demo Admin",
        username: "demo",
        email: "demo@easybazar.com",
        phone: "01700000000",
        passwordHash: demoHash,
        role: "Demo Admin",
        address: "Dhaka, Bangladesh",
        active: true,
        lastLoginAt: new Date(),
      });
      console.log("[Seed] Created read-only Demo Admin account (demo@easybazar.com / 12345678)");
    }
    return;
  }

  console.log("[Seed] Initializing Easy Bazar MongoDB with demo data...");

  // 1. Roles
  await Role.insertMany([
    {
      name: "Admin",
      description: "Full administrative access across all modules",
      isLocked: true,
      permissions: ALL_PERMISSIONS,
    },
    {
      name: "Manager",
      description: "Manage orders, catalog, customers, and content",
      isLocked: false,
      permissions: [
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
      ],
    },
    {
      name: "Staff",
      description: "Day-to-day order processing and customer support",
      isLocked: false,
      permissions: ["dashboard:view", "orders:view", "orders:manage", "chat:view", "chat:manage"],
    },
    {
      name: "Demo Admin",
      description: "Read-only preview access for demos",
      isLocked: false,
      permissions: ["dashboard:view", "reports:view", "orders:view", "catalog:view"],
    },
  ]);

  // 2. Admin Users: Full Admin (admin@easybazar.com) + Read-only Demo Admin (demo / demo@easybazar.com)
  const passwordHash = await bcrypt.hash("12345678", 10);
  await AdminUser.insertMany([
    {
      fullName: "Easy Bazar Admin",
      username: "admin",
      email: "admin@easybazar.com",
      phone: "01711000000",
      passwordHash,
      role: "Admin",
      address: "House 14, Road 7, Dhanmondi, Dhaka",
      active: true,
      lastLoginAt: new Date(),
    },
    {
      fullName: "Demo Admin",
      username: "demo",
      email: "demo@easybazar.com",
      phone: "01700000000",
      passwordHash,
      role: "Demo Admin",
      address: "Dhaka, Bangladesh",
      active: true,
      lastLoginAt: new Date(),
    },
    {
      fullName: "Tariqul Islam",
      username: "tariqul",
      email: "manager@easybazar.com",
      phone: "01812345678",
      passwordHash,
      role: "Manager",
      address: "Uttara Sector 11, Dhaka",
      active: true,
    },
    {
      fullName: "Nusrat Jahan",
      username: "nusrat",
      email: "support@easybazar.com",
      phone: "01911223344",
      passwordHash,
      role: "Staff",
      address: "Mirpur 10, Dhaka",
      active: true,
    },
  ]);

  // 3. Categories & Brands
  const cats = await Category.insertMany([
    { name: "Organic Honey", slug: "organic-honey", image: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=360&q=80", showInHeader: true, showInHomepage: true, sortOrder: 0 },
    { name: "Mustard & Oils", slug: "mustard-oils", image: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=360&q=80", showInHeader: true, showInHomepage: true, sortOrder: 1 },
    { name: "Ghee & Dairy", slug: "ghee-dairy", image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=360&q=80", showInHeader: true, showInHomepage: true, sortOrder: 2 },
    { name: "Dates & Dry Fruits", slug: "dates-dry-fruits", image: "https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=360&q=80", showInHeader: true, showInHomepage: true, sortOrder: 3 },
    { name: "Spices & Masala", slug: "spices-masala", image: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=360&q=80", showInHeader: true, showInHomepage: true, sortOrder: 4 },
    { name: "Tea & Coffee", slug: "tea-coffee", image: "https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?w=360&q=80", showInHeader: true, showInHomepage: true, sortOrder: 5 },
    { name: "Healthy Snacks", slug: "healthy-snacks", image: "https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?w=360&q=80", showInHeader: true, showInHomepage: false, sortOrder: 6 },
  ]);

  await Category.create({
    name: "Sundarbans Honey",
    slug: "sundarbans-honey",
    parentId: cats[0]._id,
    showInHeader: false,
    showInHomepage: true,
    sortOrder: 7,
  });

  await Brand.insertMany([
    { name: "Easy Bazar Pure", slug: "easy-bazar-pure", showInHomeSlider: true, sortOrder: 0 },
    { name: "Sundarban Harvest", slug: "sundarban-harvest", showInHomeSlider: true, sortOrder: 1 },
    { name: "Deshi Agro", slug: "deshi-agro", showInHomeSlider: true, sortOrder: 2 },
    { name: "Madina Farms", slug: "madina-farms", showInHomeSlider: true, sortOrder: 3 },
  ]);

  // 4. Products
  const products = await Product.insertMany([
    {
      name: "Sundarbans Raw Natural Honey",
      slug: "sundarbans-raw-natural-honey",
      brand: "Sundarban Harvest",
      sku: "EB-HNY-01",
      categories: ["Organic Honey", "Sundarbans Honey"],
      shortDescription: "100% pure raw multiflora honey collected from Sundarbans.",
      regularPrice: 1150,
      salePrice: 950,
      costPrice: 680,
      stock: 48,
      unit: "jar",
      weight: "500g",
      topSelling: true,
      justForYou: true,
      facebookCatalog: true,
      badgeText: "Best Seller",
      soldCount: 142,
      images: ["https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400&q=80"],
      variations: [
        {
          groupName: "Weight",
          options: [
            { name: "500g Jar", price: 950, stock: 28, sku: "EB-HNY-500" },
            { name: "1kg Jar", price: 1800, stock: 20, sku: "EB-HNY-1000" },
          ],
        },
      ],
    },
    {
      name: "Premium Deshi Cow Ghee",
      slug: "premium-deshi-cow-ghee",
      brand: "Easy Bazar Pure",
      sku: "EB-GHE-02",
      categories: ["Ghee & Dairy"],
      shortDescription: "Traditional slow-churned aromatic cow ghee from Sirajganj.",
      regularPrice: 1650,
      salePrice: 1490,
      costPrice: 1100,
      stock: 32,
      unit: "jar",
      weight: "500g",
      topSelling: true,
      justForYou: true,
      facebookCatalog: true,
      soldCount: 98,
      images: ["https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=400&q=80"],
      variations: [
        {
          groupName: "Size",
          options: [
            { name: "400g", price: 1190, stock: 12, sku: "EB-GHE-400" },
            { name: "800g", price: 2290, stock: 20, sku: "EB-GHE-800" },
          ],
        },
      ],
    },
    {
      name: "Cold-Pressed Black Mustard Oil",
      slug: "cold-pressed-black-mustard-oil",
      brand: "Deshi Agro",
      sku: "EB-OIL-03",
      categories: ["Mustard & Oils"],
      shortDescription: "Wood-pressed pure ghani mustard oil with natural pungency.",
      regularPrice: 420,
      salePrice: 380,
      costPrice: 285,
      stock: 64,
      unit: "bottle",
      weight: "1L",
      topSelling: true,
      facebookCatalog: true,
      soldCount: 115,
      images: ["https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&q=80"],
    },
    {
      name: "Madina Ajwa Dates (Grade A)",
      slug: "madina-ajwa-dates-grade-a",
      brand: "Madina Farms",
      sku: "EB-DAT-04",
      categories: ["Dates & Dry Fruits"],
      shortDescription: "Fresh soft Ajwa dates imported directly from Al-Madinah.",
      regularPrice: 1400,
      salePrice: 1250,
      costPrice: 920,
      stock: 4,
      unit: "box",
      weight: "1kg",
      topSelling: true,
      flashSale: true,
      facebookCatalog: true,
      soldCount: 74,
      images: ["https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400&q=80"],
    },
    {
      name: "Organic Chia Seeds",
      slug: "organic-chia-seeds",
      brand: "Easy Bazar Pure",
      sku: "EB-CHI-05",
      categories: ["Healthy Snacks"],
      shortDescription: "High-fiber superfood chia seeds for daily nutrition.",
      regularPrice: 550,
      salePrice: 480,
      costPrice: 320,
      stock: 3,
      unit: "pack",
      weight: "500g",
      justForYou: true,
      facebookCatalog: true,
      soldCount: 51,
      images: ["https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?w=400&q=80"],
    },
    {
      name: "Sylhet Seven-Layer Black Tea",
      slug: "sylhet-black-tea",
      brand: "Deshi Agro",
      sku: "EB-TEA-06",
      categories: ["Tea & Coffee"],
      shortDescription: "Rich garden-fresh CTC black tea from Sreemangal.",
      regularPrice: 340,
      salePrice: 310,
      costPrice: 210,
      stock: 0,
      unit: "pack",
      weight: "500g",
      facebookCatalog: false,
      soldCount: 39,
      images: ["https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?w=400&q=80"],
    },
    {
      name: "Pure Kashmiri Saffron (1g)",
      slug: "pure-kashmiri-saffron-1g",
      brand: "Easy Bazar Pure",
      sku: "EB-SAF-07",
      categories: ["Spices & Masala"],
      shortDescription: "Grade A+ crimson saffron strands.",
      regularPrice: 850,
      salePrice: 750,
      costPrice: 520,
      stock: 19,
      unit: "box",
      weight: "1g",
      facebookCatalog: true,
      soldCount: 28,
      images: ["https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80"],
    },
  ]);

  // 5. Combo Products
  await ComboProduct.insertMany([
    {
      name: "Ramadan & Wellness Family Pack",
      slug: "ramadan-wellness-family-pack",
      shortDescription: "Honey + Cow Ghee + Ajwa Dates combo at special savings.",
      products: [
        { productId: products[0]._id.toString(), name: products[0].name, price: 950, qty: 1 },
        { productId: products[1]._id.toString(), name: products[1].name, price: 1490, qty: 1 },
        { productId: products[3]._id.toString(), name: products[3].name, price: 1250, qty: 1 },
      ],
      discountType: "flat",
      discountAmount: 390,
      regularTotal: 3690,
      comboPrice: 3300,
      savings: 390,
      status: "active",
      comboLabelBadge: "FAMILY COMBO",
      showComboLabel: true,
    },
    {
      name: "Kitchen Essentials Duo",
      slug: "kitchen-essentials-duo",
      shortDescription: "Cold-pressed Mustard Oil + Deshi Cow Ghee.",
      products: [
        { productId: products[2]._id.toString(), name: products[2].name, price: 380, qty: 2 },
        { productId: products[1]._id.toString(), name: products[1].name, price: 1490, qty: 1 },
      ],
      discountType: "percentage",
      discountAmount: 10,
      regularTotal: 2250,
      comboPrice: 2025,
      savings: 225,
      status: "active",
      comboLabelBadge: "SAVE 10%",
      showComboLabel: true,
    },
  ]);

  // 6. Customers & Orders across last 14 days
  const now = Date.now();
  const sampleCustomers = [
    { name: "Rahim Uddin", phone: "01712345601", email: "rahim@mail.com", district: "Dhaka", address: "House 12, Mirpur 11, Dhaka", totalOrders: 4, totalSpent: 7450 },
    { name: "Farhana Akter", phone: "01819876502", email: "farhana@mail.com", district: "Dhaka", address: "Road 9, Uttara Sector 4, Dhaka", totalOrders: 3, totalSpent: 5220 },
    { name: "Tanvir Ahmed", phone: "01911223303", email: "tanvir@mail.com", district: "Chattogram", address: "GEC Circle, Chattogram", totalOrders: 2, totalSpent: 3840 },
    { name: "Sadia Afrin", phone: "01677889904", email: "sadia@mail.com", district: "Dhaka", address: "Banani Road 11, Dhaka", totalOrders: 5, totalSpent: 9120 },
    { name: "Kamrul Hasan", phone: "01755443305", email: "kamrul@mail.com", district: "Sylhet", address: "Zindabazar, Sylhet", totalOrders: 2, totalSpent: 2910 },
    { name: "Mehedi Hasan", phone: "01533221106", email: "mehedi@mail.com", district: "Rajshahi", address: "Shaheb Bazar, Rajshahi", totalOrders: 1, totalSpent: 1550 },
  ];
  await Customer.insertMany(sampleCustomers);

  const statuses = ["Pending", "Confirmed", "Shipped", "Delivered", "Delivered", "Delivered", "On Hold", "Cancelled"];
  const sources = ["Website", "Website", "POS", "Landing Page"];
  const seedOrders = [];

  for (let i = 0; i < 18; i++) {
    const c = sampleCustomers[i % sampleCustomers.length];
    const p1 = products[i % products.length];
    const p2 = products[(i + 1) % products.length];
    const qty1 = (i % 2) + 1;
    const price1 = p1.salePrice || p1.regularPrice;
    const price2 = p2.salePrice || p2.regularPrice;
    const items = [
      { productId: p1._id.toString(), name: p1.name, qty: qty1, unitPrice: price1, subtotal: price1 * qty1 },
    ];
    if (i % 3 === 0) {
      items.push({ productId: p2._id.toString(), name: p2.name, qty: 1, unitPrice: price2, subtotal: price2 });
    }
    const subtotal = items.reduce((s, it) => s + it.subtotal, 0);
    const zone = c.district === "Dhaka" ? "Inside Dhaka City" : "Outside Dhaka City";
    const deliveryCharge = zone === "Inside Dhaka City" ? 60 : 120;
    const discount = i % 4 === 0 ? 100 : 0;
    const total = subtotal + deliveryCharge - discount;
    const status = i < 2 ? "Pending" : statuses[i % statuses.length];
    const isPaid = status === "Delivered" || i % 3 === 0;
    const daysAgo = Math.floor(i * 0.75);
    const createdAt = new Date(now - daysAgo * 86400000 - (i % 5) * 3600000);

    seedOrders.push({
      orderNumber: `EB-${String(1001 + i).padStart(4, "0")}`,
      items,
      customerName: c.name,
      customerPhone: c.phone,
      customerEmail: c.email,
      deliveryAddress: c.address,
      deliveryZone: zone,
      source: sources[i % sources.length],
      status,
      paymentMethod: isPaid ? "SSLCommerz" : "Cash on Delivery (COD)",
      paymentStatus: isPaid ? "Paid" : "Unpaid",
      paidAmount: isPaid ? total : 0,
      deliveryCharge,
      discount,
      subtotal,
      total,
      due: isPaid ? 0 : total,
      courier:
        status === "Shipped" || status === "Delivered"
          ? { provider: "Steadfast", consignmentId: `SF-${440100 + i}`, status: status === "Delivered" ? "Delivered" : "In Transit", dispatchedAt: createdAt }
          : { provider: "Steadfast", consignmentId: "", status: "Not Dispatched" },
      statusHistory: [{ status, note: "Order placed", changedBy: "System", at: createdAt }],
      createdAt,
      updatedAt: createdAt,
    });
  }
  await Order.insertMany(seedOrders);

  // 7. Incomplete Checkouts, Returns, Blocked, Coupons
  await IncompleteCheckout.insertMany([
    {
      checkoutId: "IC-8801",
      customerName: "Jahirul Islam",
      customerPhone: "01719283746",
      deliveryAddress: "Dhanmondi 27, Dhaka",
      items: [{ name: "Sundarbans Raw Natural Honey", qty: 2, unitPrice: 950, subtotal: 1900 }],
      total: 1900,
      source: "Website",
      status: "Not ordered yet",
    },
    {
      checkoutId: "IC-8802",
      customerName: "Mitu Akter",
      customerPhone: "01811998877",
      deliveryAddress: "Mohammadpur, Dhaka",
      items: [{ name: "Premium Deshi Cow Ghee", qty: 1, unitPrice: 1490, subtotal: 1490 }],
      total: 1490,
      source: "Landing Page",
      status: "Not ordered yet",
    },
  ]);

  await ReturnRequest.insertMany([
    {
      returnNo: "RET-101",
      orderNumber: "EB-1005",
      customerName: "Kamrul Hasan",
      customerPhone: "01755443305",
      reason: "Jar seal was slightly loose during courier transit",
      amount: 950,
      status: "Pending",
    },
  ]);

  await BlockedCustomer.insertMany([
    {
      phone: "01700001122",
      ipAddress: "103.88.21.44",
      reason: "Repeated fake COD orders with unreachable phone",
      duration: "30 Days",
      blockedUntil: new Date(now + 30 * 86400000),
      status: "Active",
      orderNumber: "EB-1008",
    },
  ]);

  await Coupon.insertMany([
    {
      code: "EASY10",
      title: "10% Welcome Discount",
      categoryName: "All Categories",
      type: "percentage",
      value: 10,
      minOrder: 1000,
      maxDiscount: 300,
      usageLimit: 200,
      usedCount: 34,
      expiresAt: new Date(now + 45 * 86400000),
      active: true,
    },
    {
      code: "HONEY150",
      title: "Flat ৳150 off on Organic Honey",
      categoryName: "Organic Honey",
      type: "fixed",
      value: 150,
      minOrder: 900,
      maxDiscount: 150,
      usageLimit: 100,
      usedCount: 19,
      expiresAt: new Date(now + 20 * 86400000),
      active: true,
    },
  ]);

  // 8. Chat & Notifications
  await ChatConversation.insertMany([
    {
      customerName: "Sadia Afrin",
      customerPhone: "01677889904",
      ipAddress: "103.120.44.19",
      mode: "ai",
      unreadCount: 1,
      lastMessage: "AI: Yes! Our Sundarbans Raw Honey is 100% lab-tested and available in 500g & 1kg jars.",
      lastMessageAt: new Date(now - 900000),
      messages: [
        { sender: "customer", text: "Assalamu Alaikum, is Sundarbans honey in stock?", createdAt: new Date(now - 1200000) },
        { sender: "ai", text: "Yes! Our Sundarbans Raw Honey is 100% lab-tested and available in 500g & 1kg jars.", createdAt: new Date(now - 900000) },
      ],
    },
    {
      customerName: "Tanvir Ahmed",
      customerPhone: "01911223303",
      ipAddress: "103.145.78.51",
      mode: "human",
      unreadCount: 2,
      lastMessage: "Can you change my delivery address for order EB-1003?",
      lastMessageAt: new Date(now - 3600000),
      messages: [
        { sender: "customer", text: "Can you change my delivery address for order EB-1003?", createdAt: new Date(now - 3600000) },
      ],
    },
  ]);

  await Notification.insertMany([
    {
      title: "New Order EB-1001",
      message: "Rahim Uddin placed an order of ৳1,010",
      orderNumber: "EB-1001",
      customerName: "Rahim Uddin",
      customerPhone: "01712345601",
      total: 1010,
      zone: "Inside Dhaka City",
      fraudScore: 4,
      read: false,
    },
    {
      title: "New Order EB-1002",
      message: "Farhana Akter placed an order of ৳1,550",
      orderNumber: "EB-1002",
      customerName: "Farhana Akter",
      customerPhone: "01819876502",
      total: 1550,
      zone: "Inside Dhaka City",
      fraudScore: 2,
      read: false,
    },
    {
      title: "Low Stock Alert",
      message: "Madina Ajwa Dates (Grade A) has only 4 units left.",
      total: 0,
      zone: "Inventory",
      read: true,
    },
  ]);

  // 9. Content Models
  const sections = [
    { key: "hero", title: "Hero Slider", shows: "Active slides & side banners" },
    { key: "hero_badges", title: "Hero Trust Badges", shows: "4 badges" },
    { key: "feature_strip", title: "Why Shop With Us", shows: "Feature strip" },
    { key: "featured_categories", title: "Featured Categories", shows: "Homepage categories" },
    { key: "top_selling", title: "Top Selling Products", shows: "Up to 4 products" },
    { key: "brand_slider", title: "Brand Slider", shows: "Active brands" },
    { key: "category_rows_1", title: "Category Rows (Top)", shows: "Before Wide Banner" },
    { key: "wide_banner", title: "Wide Promotional Banner", shows: "Wide banners" },
    { key: "combo_products", title: "Combo Products Carousel", shows: "Active combos" },
    { key: "category_rows_2", title: "Category Rows (Bottom)", shows: "After Wide Banner" },
    { key: "just_for_you", title: "Just For You", shows: "Curated products" },
    { key: "customer_reviews", title: "Customer Reviews", shows: "Testimonials carousel" },
  ];
  await HomepageSection.insertMany(sections.map((s, idx) => ({ ...s, enabled: true, sortOrder: idx })));

  await HomepageCategoryRow.insertMany([
    { title: "Pure Honey Collection", categoryName: "Organic Honey", productsCount: 8, slug: "organic-honey", placement: "Before Wide Banner", enabled: true, sortOrder: 0 },
    { title: "Daily Oils & Ghee", categoryName: "Ghee & Dairy", productsCount: 8, slug: "ghee-dairy", placement: "After Wide Banner", enabled: true, sortOrder: 1 },
  ]);

  await HeroSlide.insertMany([
    { title: "Pure Organic Food Delivered Fresh", type: "hero", link: "/shop", desktopImage: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=1200&q=80", active: true, sortOrder: 0 },
    { title: "Combo Savings Up to 15%", type: "side", link: "/combos", desktopImage: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=600&q=80", active: true, sortOrder: 1 },
    { title: "Free Delivery on Orders Over ৳2,000", type: "wide", link: "/offers", desktopImage: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200&q=80", active: true, sortOrder: 2 },
  ]);

  await HeroBadge.insertMany([
    { icon: "shield-check", text: "100% Authentic & Lab Tested", sortOrder: 0, enabled: true },
    { icon: "truck", text: "Fast Nationwide Delivery", sortOrder: 1, enabled: true },
    { icon: "sparkles", text: "Direct Farm Sourcing", sortOrder: 2, enabled: true },
    { icon: "heart", text: "Cash on Delivery Available", sortOrder: 3, enabled: true },
  ]);

  await StoreReview.insertMany([
    { customerName: "Mahmudul Hasan", subtitle: "Dhaka", rating: 5, reviewText: "The Sundarbans honey tastes completely natural and delivery was super quick!", active: true, sortOrder: 0 },
    { customerName: "Tasnim Akter", subtitle: "Chattogram", rating: 5, reviewText: "Easy Bazar cow ghee aroma reminds me of homemade village ghee.", active: true, sortOrder: 1 },
  ]);

  await MenuItem.insertMany([
    { location: "desktop_header", label: "Home", link: "/", sortOrder: 0, visible: true },
    { location: "desktop_header", label: "Shop All", link: "/shop", sortOrder: 1, visible: true },
    { location: "desktop_header", label: "Combo Deals", link: "/combos", sortOrder: 2, visible: true },
    { location: "desktop_header", label: "Track Order", link: "/track-order", sortOrder: 3, visible: true },
    { location: "mobile_drawer", label: "Home", link: "/", sortOrder: 0, visible: true },
    { location: "desktop_category_bar", label: "Organic Honey", link: "/category/organic-honey", sortOrder: 0, visible: true },
    { location: "flash_sale", label: "Flash Sale", link: "/flash-sale", sortOrder: 0, visible: true },
  ]);

  await ProductReview.insertMany([
    { productName: "Sundarbans Raw Natural Honey", reviewerName: "Imran Hossain", rating: 5, reviewText: "Very pure honey, packaging was leak-proof.", status: "Approved" },
    { productName: "Premium Deshi Cow Ghee", reviewerName: "Nadia Rahman", rating: 4, reviewText: "Great taste and texture, will order again.", status: "Pending" },
  ]);

  await PopupAd.insertMany([
    {
      title: "Get 10% Off Your First Order!",
      buttonText: "Claim EASY10",
      link: "/shop",
      text: "Use code EASY10 at checkout on orders above ৳1,000.",
      showAfterSeconds: 4,
      frequency: "Once per session",
      devices: "All devices",
      targetPages: ["Home page"],
      active: true,
    },
  ]);

  await Faq.insertMany([
    { question: "How long does delivery take inside Dhaka?", answer: "Orders inside Dhaka City are delivered within 24–48 hours.", sortOrder: 0, active: true },
    { question: "Do you offer Cash on Delivery?", answer: "Yes, Cash on Delivery (COD) is available nationwide across Bangladesh.", sortOrder: 1, active: true },
  ]);

  await FeatureItem.insertMany([
    { icon: "Truck", title: "Express Delivery", description: "24–48h inside Dhaka & 3–5 days nationwide", sortOrder: 0, active: true },
    { icon: "Shield Check", title: "Purity Guaranteed", description: "Carefully sourced and quality-checked batches", sortOrder: 1, active: true },
    { icon: "Check Circle", title: "Easy Returns", description: "Hassle-free 7-day replacement guarantee", sortOrder: 2, active: true },
  ]);

  await CmsPage.insertMany([
    { title: "About Easy Bazar", slug: "about-us", content: "Easy Bazar brings pure, trustworthy daily essentials straight to your home.", footerColumn: "Column 1: Information", showInFooter: true, published: true },
    { title: "Return & Refund Policy", slug: "return-policy", content: "You may request a return within 7 days if a product arrives damaged.", footerColumn: "Column 4: Consumer Policy", showInFooter: true, published: true },
    { title: "Privacy Policy", slug: "privacy-policy", content: "We respect your privacy and protect all customer data securely.", footerColumn: "Column 4: Consumer Policy", showInFooter: true, published: true },
  ]);

  await LandingPage.insertMany([
    {
      title: "Sundarbans Raw Honey — Special Offer",
      slug: "sundarbans-honey-offer",
      linkedProductId: products[0]._id.toString(),
      linkedProductName: products[0].name,
      heroPillBadge: "100% Pure Sundarbans Harvest",
      headlinePart1: "Experience Pure",
      headlinePart2: "Raw Sundarbans Honey",
      headlinePart3: "Directly From Nature",
      regularPrice: 1150,
      offerPrice: 950,
      discountPillText: "Save ৳200 Today",
      ctaText: "Order Now — Cash on Delivery",
      freeDelivery: true,
      views: 1240,
      ordersCount: 68,
      status: "Published",
    },
  ]);

  const waStatuses = [
    { statusKey: "Pending", body: "Assalamu Alaikum {{customer_name}}, thank you for ordering from {{store_name}}! Your order #{{order_number}} (Total: ৳{{total}}) is received and pending confirmation." },
    { statusKey: "Confirmed", body: "Great news {{customer_name}}! Your order #{{order_number}} has been confirmed and is being packed." },
    { statusKey: "On Hold", body: "Hello {{customer_name}}, your order #{{order_number}} is currently on hold. Please reply to confirm delivery details." },
    { statusKey: "Shipped", body: "Your Easy Bazar order #{{order_number}} has been dispatched via {{courier_name}}! Tracking: {{tracking_id}}." },
    { statusKey: "Delivered", body: "Your order #{{order_number}} has been delivered. Thank you for shopping with Easy Bazar!" },
    { statusKey: "Cancelled", body: "Hello {{customer_name}}, your order #{{order_number}} has been cancelled as requested." },
    { statusKey: "Returned", body: "We received the returned parcel for order #{{order_number}}. Our team will contact you shortly." },
    { statusKey: "Incomplete", body: "Hi {{customer_name}}, you left items in your Easy Bazar cart! Reply here if you need help completing your order." },
  ];
  await WhatsappTemplate.insertMany(waStatuses.map((w) => ({ ...w, enabled: true, isDefault: true })));

  // 10. Settings & Integrations
  await SiteSettings.create({
    key: "singleton",
    general: {
      siteName: "Easy Bazar",
      tagline: "Pure & Trusted Daily Essentials",
      currency: "BDT",
      currencySymbol: "৳",
      timezone: "Asia/Dhaka",
      dateFormat: "DD MMM YYYY",
      primaryColor: "#2563EB",
      headerColor: "#0F172A",
    },
    logo: { headerLogoWidth: 140 },
    header: { itemGap: 20, fontSize: 14, alignment: "Centered", scrollBehavior: "Sticky", mobileSticky: true },
    storeInfo: {
      address: "House 14, Road 7, Dhanmondi, Dhaka 1209",
      phone: "+880 1711-000000",
      whatsapp: "+880 1711-000000",
      email: "support@easybazar.com",
      workingHours: "9:00 AM – 10:00 PM (Daily)",
    },
    shop: {
      productsPerPage: 20,
      defaultSorting: "Newest",
      lowStockThreshold: 5,
      preOrderOutOfStock: false,
      cardButtonAction: "Add To Cart",
      buttonLanguage: "English",
      mobileCartFullscreen: true,
    },
    shipping: {
      insideDhakaFee: 60,
      outsideDhakaFee: 120,
      freeDeliveryMin: 2000,
      insideDhakaEta: "24–48 Hours",
      outsideDhakaEta: "3–5 Business Days",
      mobileZoneOrder: "Inside Dhaka First",
    },
    payments: { codEnabled: true },
    invoiceLabels: {
      invoicePrefix: "EB-",
      vatBin: "BIN-004192837-0102",
      headerNote: "Thank you for choosing Easy Bazar!",
      footerNote: "Returns accepted within 7 days with original invoice.",
      labelSize: "4x6",
      showLogo: true,
      showPhone: true,
      showCodAmount: true,
      showBarcode: true,
      showItems: true,
    },
    seo: {
      metaTitle: "Easy Bazar — Pure Organic Food & Daily Essentials",
      titleSuffix: " | Easy Bazar",
      metaDescription: "Shop pure honey, cow ghee, cold-pressed mustard oil, and organic groceries across Bangladesh.",
      indexing: "index, follow",
    },
    security: { autoLogoutEnabled: true, timeoutMinutes: 60, require2FA: false },
    checkout: { guardEnabled: true, maxOrders: 3, timeWindowHours: 24, language: "English" },
    maintenance: { enabled: false, headline: "We'll be back soon!", notice: "Easy Bazar is undergoing scheduled maintenance." },
    backups: { autoEnabled: true, frequency: "Daily" },
    footer: {
      aboutText: "Easy Bazar delivers farm-fresh, authentic organic food and everyday essentials across Bangladesh.",
      copyright: "© 2026 Easy Bazar. All rights reserved.",
      phone: "+880 1711-000000",
      whatsapp: "+880 1711-000000",
      email: "support@easybazar.com",
      address: "Dhanmondi, Dhaka 1209",
      columnsCount: 4,
    },
    couponSettings: { showCouponBoxAtCheckout: true },
    reviewSettings: { enabled: true, autoApprove: false },
    sliderOptions: { enabled: true, autoPlay: true, showArrows: true, showDots: true, hideSideOnMobile: true, delayMs: 4500 },
    comboCarousel: { title: "Combo Deals", placement: "Before Wide Banner" },
  });

  await IntegrationSettings.create({
    key: "singleton",
    payments: { sslEnabled: false, sandbox: true, storeId: "" },
    email: { host: "smtp.gmail.com", port: 587, encryption: "TLS", fromName: "Easy Bazar", fromEmail: "no-reply@easybazar.com" },
    aiAssistant: { enabled: true, provider: "Gemini", model: "gemini-2.5-flash", persona: "Neutral", temperature: 0.4 },
    telegram: { enabled: false, botToken: "" },
    couriers: { activeCourier: "Steadfast", bdCourierApiKey: "", steadfastApiKey: "", pathaoStoreId: "" },
    metaGtm: { metaEnabled: false, gtmEnabled: false },
    verification: {},
    productCatalog: { exportVariants: true, includeOutOfStock: false, currency: "BDT", fallbackBrand: "Easy Bazar" },
    googleSignIn: { enabled: false, clientId: "" },
    webhooks: { outgoingUrl: "", secretToken: "" },
  });

  await AuditLog.insertMany([
    { channel: "auth", severity: "Info", action: "ADMIN_LOGIN", details: "Easy Bazar Admin signed in via Better Auth + JWT", user: "Easy Bazar Admin", ipAddress: "127.0.0.1" },
    { channel: "orders", severity: "Info", action: "ORDER_CREATED", details: "Seeded initial 18 orders for Easy Bazar", user: "System", ipAddress: "127.0.0.1" },
    { channel: "catalog", severity: "Info", action: "PRODUCT_CREATED", details: "Seeded 7 core catalog products", user: "System", ipAddress: "127.0.0.1" },
  ]);

  console.log("[Seed] Easy Bazar seed completed!");
}
