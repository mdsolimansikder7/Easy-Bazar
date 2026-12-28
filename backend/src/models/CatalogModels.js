import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: "Category", default: null },
    description: { type: String, default: "" },
    image: { type: String, default: "" },
    active: { type: Boolean, default: true },
    showInHeader: { type: Boolean, default: true },
    showInHomepage: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const brandSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: "" },
    logo: { type: String, default: "" },
    active: { type: Boolean, default: true },
    showInHomeSlider: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const variationOptionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    price: { type: Number, default: 0 },
    stock: { type: Number, default: 0 },
    sku: { type: String, default: "" },
  },
  { _id: false }
);

const variationGroupSchema = new mongoose.Schema(
  {
    groupName: { type: String, required: true },
    options: { type: [variationOptionSchema], default: [] },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    brand: { type: String, default: "" },
    sku: { type: String, default: "" },
    categories: { type: [String], default: [] },
    shortDescription: { type: String, default: "" },
    description: { type: String, default: "" },
    regularPrice: { type: Number, required: true, default: 0 },
    salePrice: { type: Number, default: null },
    costPrice: { type: Number, default: 0 },
    stock: { type: Number, default: 0 },
    unit: { type: String, default: "pcs" },
    weight: { type: String, default: "" },
    origin: { type: String, default: "Bangladesh" },
    badgeText: { type: String, default: "" },
    variations: { type: [variationGroupSchema], default: [] },
    images: { type: [String], default: [] },
    active: { type: Boolean, default: true },
    topSelling: { type: Boolean, default: false },
    justForYou: { type: Boolean, default: false },
    flashSale: { type: Boolean, default: false },
    facebookCatalog: { type: Boolean, default: true },
    freeShipping: { type: Boolean, default: false },
    callForPrice: { type: Boolean, default: false },
    preOrder: { type: Boolean, default: false },
    metaTitle: { type: String, default: "" },
    metaKeywords: { type: String, default: "" },
    metaDescription: { type: String, default: "" },
    soldCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const comboProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    thumbnail: { type: String, default: "" },
    shortDescription: { type: String, default: "" },
    description: { type: String, default: "" },
    gallery: { type: [String], default: [] },
    products: {
      type: [
        {
          productId: { type: String },
          name: { type: String },
          price: { type: Number, default: 0 },
          qty: { type: Number, default: 1 },
        },
      ],
      default: [],
    },
    discountType: { type: String, enum: ["flat", "percentage"], default: "flat" },
    discountAmount: { type: Number, default: 0 },
    regularTotal: { type: Number, default: 0 },
    comboPrice: { type: Number, default: 0 },
    savings: { type: Number, default: 0 },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    maxOrderQty: { type: Number, default: 5 },
    perCustomerLimit: { type: Number, default: 2 },
    status: { type: String, enum: ["active", "hidden", "scheduled"], default: "active" },
    discountBadge: { type: String, default: "" },
    comboLabelBadge: { type: String, default: "COMBO DEAL" },
    showComboLabel: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Category = mongoose.models.Category || mongoose.model("Category", categorySchema);
export const Brand = mongoose.models.Brand || mongoose.model("Brand", brandSchema);
export const Product = mongoose.models.Product || mongoose.model("Product", productSchema);
export const ComboProduct =
  mongoose.models.ComboProduct || mongoose.model("ComboProduct", comboProductSchema);
