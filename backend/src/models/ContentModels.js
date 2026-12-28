import mongoose from "mongoose";

const homepageSectionSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    shows: { type: String, default: "Dynamic" },
    enabled: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const homepageCategoryRowSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    categoryName: { type: String, required: true },
    productsCount: { type: Number, default: 8 },
    slug: { type: String, default: "" },
    placement: {
      type: String,
      enum: ["Before Wide Banner", "After Wide Banner"],
      default: "Before Wide Banner",
    },
    enabled: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const heroSlideSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    type: {
      type: String,
      enum: ["hero", "side", "wide"],
      default: "hero",
    },
    link: { type: String, default: "/" },
    desktopImage: { type: String, default: "" },
    mobileImage: { type: String, default: "" },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const heroBadgeSchema = new mongoose.Schema(
  {
    icon: { type: String, default: "sparkles" },
    text: { type: String, required: true },
    sortOrder: { type: Number, default: 0 },
    enabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const storeReviewSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true },
    subtitle: { type: String, default: "Verified Buyer" },
    rating: { type: Number, default: 5, min: 1, max: 5 },
    reviewText: { type: String, required: true },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const menuItemSchema = new mongoose.Schema(
  {
    location: {
      type: String,
      enum: ["mobile_drawer", "desktop_header", "desktop_category_bar", "flash_sale"],
      default: "desktop_header",
    },
    label: { type: String, required: true },
    link: { type: String, required: true },
    parentId: { type: String, default: "" },
    icon: { type: String, default: "" },
    target: { type: String, enum: ["_self", "_blank"], default: "_self" },
    sortOrder: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const productReviewSchema = new mongoose.Schema(
  {
    productName: { type: String, default: "" },
    orderNumber: { type: String, default: "" },
    reviewerName: { type: String, required: true },
    reviewerPhone: { type: String, default: "" },
    rating: { type: Number, default: 5, min: 1, max: 5 },
    reviewText: { type: String, required: true },
    images: { type: [String], default: [] },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },
  },
  { timestamps: true }
);

const popupAdSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    buttonText: { type: String, default: "Shop Now" },
    link: { type: String, default: "/" },
    text: { type: String, default: "" },
    image: { type: String, default: "" },
    showAfterSeconds: { type: Number, default: 3 },
    autoCloseSeconds: { type: Number, default: 0 },
    frequency: { type: String, default: "Once per session" },
    devices: { type: String, default: "All devices" },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    targetPages: { type: [String], default: ["All pages"] },
    allowDontShowAgain: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const faqSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    answer: { type: String, required: true },
    sortOrder: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const featureItemSchema = new mongoose.Schema(
  {
    icon: { type: String, default: "Truck" },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    sortOrder: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const cmsPageSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    content: { type: String, default: "" },
    metaDescription: { type: String, default: "" },
    sortOrder: { type: Number, default: 0 },
    footerColumn: { type: String, default: "Column 1: Information" },
    showInFooter: { type: Boolean, default: true },
    published: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const landingPageSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    linkedProductId: { type: String, default: "" },
    linkedProductName: { type: String, default: "" },
    heroPillBadge: { type: String, default: "Limited Offer" },
    headlinePart1: { type: String, default: "" },
    headlinePart2: { type: String, default: "" },
    headlinePart3: { type: String, default: "" },
    heroImage: { type: String, default: "" },
    regularPrice: { type: Number, default: 0 },
    offerPrice: { type: Number, default: 0 },
    discountPillText: { type: String, default: "" },
    discountBadge: { type: String, default: "" },
    ctaText: { type: String, default: "Order Now" },
    deliverySubBadge: { type: String, default: "Cash on Delivery Available" },
    freeDelivery: { type: Boolean, default: false },
    announcements: { type: [String], default: [] },
    videoHeading: { type: String, default: "" },
    videoUrl: { type: String, default: "" },
    featuresHeading: { type: String, default: "Why Choose This Product?" },
    featureBlocks: { type: [{ title: String, description: String }], default: [] },
    specsHeading: { type: String, default: "Product Specifications" },
    specs: { type: [{ label: String, value: String }], default: [] },
    galleryHeading: { type: String, default: "Product Gallery" },
    gallerySubtitle: { type: String, default: "" },
    galleryPhotos: { type: [String], default: [] },
    faqHeading: { type: String, default: "Frequently Asked Questions" },
    faqSubtitle: { type: String, default: "" },
    faqs: { type: [{ question: String, answer: String }], default: [] },
    supportHeading: { type: String, default: "Need Help Ordering?" },
    supportPhone: { type: String, default: "" },
    supportWhatsapp: { type: String, default: "" },
    checkoutTitle: { type: String, default: "Complete Your Order" },
    checkoutSubtitle: { type: String, default: "" },
    visibility: { type: mongoose.Schema.Types.Mixed, default: {} },
    accentColor: { type: String, default: "#2563EB" },
    metaTitle: { type: String, default: "" },
    metaDescription: { type: String, default: "" },
    views: { type: Number, default: 0 },
    ordersCount: { type: Number, default: 0 },
    status: { type: String, enum: ["Published", "Draft"], default: "Published" },
  },
  { timestamps: true }
);

const whatsappTemplateSchema = new mongoose.Schema(
  {
    statusKey: { type: String, required: true, unique: true },
    enabled: { type: Boolean, default: true },
    isDefault: { type: Boolean, default: true },
    body: { type: String, default: "" },
  },
  { timestamps: true }
);

export const HomepageSection =
  mongoose.models.HomepageSection || mongoose.model("HomepageSection", homepageSectionSchema);
export const HomepageCategoryRow =
  mongoose.models.HomepageCategoryRow ||
  mongoose.model("HomepageCategoryRow", homepageCategoryRowSchema);
export const HeroSlide = mongoose.models.HeroSlide || mongoose.model("HeroSlide", heroSlideSchema);
export const HeroBadge = mongoose.models.HeroBadge || mongoose.model("HeroBadge", heroBadgeSchema);
export const StoreReview =
  mongoose.models.StoreReview || mongoose.model("StoreReview", storeReviewSchema);
export const MenuItem = mongoose.models.MenuItem || mongoose.model("MenuItem", menuItemSchema);
export const ProductReview =
  mongoose.models.ProductReview || mongoose.model("ProductReview", productReviewSchema);
export const PopupAd = mongoose.models.PopupAd || mongoose.model("PopupAd", popupAdSchema);
export const Faq = mongoose.models.Faq || mongoose.model("Faq", faqSchema);
export const FeatureItem =
  mongoose.models.FeatureItem || mongoose.model("FeatureItem", featureItemSchema);
export const CmsPage = mongoose.models.CmsPage || mongoose.model("CmsPage", cmsPageSchema);
export const LandingPage =
  mongoose.models.LandingPage || mongoose.model("LandingPage", landingPageSchema);
export const WhatsappTemplate =
  mongoose.models.WhatsappTemplate || mongoose.model("WhatsappTemplate", whatsappTemplateSchema);
