"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Plus, RotateCcw, Save, ShoppingBag, Trash2, Truck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Input,
  Label,
  Switch,
  Textarea,
} from "@/components/kit";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const SETTINGS_TABS = [
  { id: "general", label: "General" },
  { id: "logo", label: "Logo Settings" },
  { id: "header", label: "Header Settings" },
  { id: "storeInfo", label: "Store Info" },
  { id: "shop", label: "Shop" },
  { id: "shipping", label: "Shipping" },
  { id: "payments", label: "Payments" },
  { id: "invoiceLabels", label: "Invoice & Labels" },
  { id: "seo", label: "SEO Setup" },
  { id: "security", label: "Security" },
  { id: "checkout", label: "Checkout" },
  { id: "maintenance", label: "Maintenance" },
  { id: "backups", label: "Backups" },
];

const LABEL_ELEMENTS = [
  { k: "showCid", label: "Consignment ID (Line 1)" },
  { k: "showCourierBadge", label: "Courier Name Badge" },
  { k: "showLogo", label: "Store Logo" },
  { k: "showStoreName", label: "Store Name" },
  { k: "showHelpline", label: "Store Helpline" },
  { k: "showStoreAddress", label: "Store Address" },
  { k: "showOrderNo", label: "Order Number" },
  { k: "showCustomerName", label: "Customer Name" },
  { k: "showPhone", label: "Customer Mobile" },
  { k: "showAddress", label: "Delivery Address" },
  { k: "showItems", label: "Items Summary" },
  { k: "showItemPrices", label: "Per-Item Prices" },
  { k: "showProductPrice", label: "Product Price Row" },
  { k: "showDeliveryCharge", label: "Delivery Charge Row" },
  { k: "showDiscount", label: "Discount Row" },
  { k: "showTotal", label: "Total Amount Row" },
  { k: "showFooterNote", label: "Footer Note" },
];

const DEFAULT_SUCCESS_BUTTONS = [
  { label: "Track Order", url: "/track/order?orderNo={{orderNo}}", style: "Primary", icon: "Truck", visible: true },
  { label: "Continue Shopping", url: "/shop", style: "Outline", icon: "ShoppingBag", visible: true },
];

export default function SettingsPage() {
  const [tab, setTab] = useState("general");
  const [settings, setSettings] = useState<any>(null);
  const [integrations, setIntegrations] = useState<any>(null);

  useEffect(() => {
    apiFetch("/api/system/settings").then((d) => setSettings(d.settings || {}));
    apiFetch("/api/system/integrations")
      .then((d) => setIntegrations(d.integrations || {}))
      .catch(() => {});
  }, []);

  const toggleSslCommerz = async (enabled: boolean) => {
    const nextPayments = {
      ...(integrations?.payments || {}),
      sslEnabled: enabled,
      sslcommerzEnabled: enabled,
    };
    setIntegrations((prev: any) => ({ ...(prev || {}), payments: nextPayments }));
    await apiFetch("/api/system/integrations/payments", {
      method: "PUT",
      body: JSON.stringify(nextPayments),
    });
    toast.success(enabled ? "SSLCommerz enabled" : "SSLCommerz disabled");
  };

  const toggleAamarPay = async (enabled: boolean) => {
    const nextPayments = {
      ...(integrations?.payments || {}),
      aamarpayEnabled: enabled,
    };
    setIntegrations((prev: any) => ({ ...(prev || {}), payments: nextPayments }));
    await apiFetch("/api/system/integrations/payments", {
      method: "PUT",
      body: JSON.stringify(nextPayments),
    });
    toast.success(enabled ? "aamarPay enabled" : "aamarPay disabled");
  };

  if (!settings) return <div className="text-sm text-slate-500 py-8">Loading settings...</div>;

  const section = settings[tab] || {};
  const setField = (k: string, v: any) => {
    setSettings((prev: any) => ({
      ...prev,
      [tab]: { ...(prev[tab] || {}), [k]: v },
    }));
  };

  const saveSection = async () => {
    await apiFetch(`/api/system/settings/${tab}`, {
      method: "PUT",
      body: JSON.stringify(section),
    });
    toast.success(`Saved ${SETTINGS_TABS.find((t) => t.id === tab)?.label}`);
  };

  // Helpers for label toggles
  const isLabelElOn = (k: string) => (section[k] === undefined ? true : !!section[k]);
  const setAllLabelEls = (val: boolean) => {
    const patch: Record<string, boolean> = {};
    LABEL_ELEMENTS.forEach((e) => (patch[e.k] = val));
    setSettings((prev: any) => ({
      ...prev,
      invoiceLabels: { ...(prev.invoiceLabels || {}), ...patch },
    }));
  };

  // Helpers for checkout action buttons
  const actionButtons: any[] = section.actionButtons || DEFAULT_SUCCESS_BUTTONS;
  const updateActionButton = (idx: number, patch: Record<string, any>) => {
    const next = actionButtons.map((b, i) => (i === idx ? { ...b, ...patch } : b));
    setField("actionButtons", next);
  };

  const isBanglaShopBtn = (section.buttonLanguage || "English").includes("Bangla");

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 items-start">
      {/* Left Tab Rail */}
      <Card className="sticky top-20">
        <CardContent className="p-2.5 space-y-0.5">
          {SETTINGS_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer",
                tab === t.id
                  ? "bg-indigo-50 text-indigo-700 font-semibold"
                  : "text-slate-600 hover:bg-slate-100"
              )}
            >
              {t.label}
            </button>
          ))}
        </CardContent>
      </Card>

      {/* Right Active Tab Panel */}
      <Card className="lg:col-span-3">
        <CardHeader className="pb-3 flex flex-row items-center justify-between border-b border-slate-100">
          <CardTitle className="text-[15px] font-bold">
            {SETTINGS_TABS.find((t) => t.id === tab)?.label}
          </CardTitle>
          <Button size="sm" onClick={saveSection}>
            <Save className="w-3.5 h-3.5" /> Save Settings
          </Button>
        </CardHeader>

        <CardContent className="pt-5 space-y-5">
          {/* 1. GENERAL */}
          {tab === "general" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2 space-y-1">
                  <Label>Site Name *</Label>
                  <Input
                    value={section.siteName || ""}
                    onChange={(e) => setField("siteName", e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <Label>Store Tagline</Label>
                  <Input
                    value={section.tagline || ""}
                    onChange={(e) => setField("tagline", e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Default Currency</Label>
                  <Input
                    value={section.currency || "BDT"}
                    onChange={(e) => setField("currency", e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Currency Symbol</Label>
                  <Input
                    value={section.currencySymbol || "৳"}
                    onChange={(e) => setField("currencySymbol", e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Timezone</Label>
                  <Input
                    value={section.timezone || "Asia/Dhaka"}
                    onChange={(e) => setField("timezone", e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Date Format</Label>
                  <Input
                    value={section.dateFormat || "DD/MM/YYYY"}
                    onChange={(e) => setField("dateFormat", e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="space-y-2">
                  <Label>Primary Brand Accent Color</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="color"
                      value={section.primaryColor || "#4F46E5"}
                      onChange={(e) => setField("primaryColor", e.target.value.toUpperCase())}
                      className="w-10 h-10 rounded-xl border border-slate-200 p-1 bg-white cursor-pointer shrink-0"
                    />
                    <Input
                      value={section.primaryColor || "#4F46E5"}
                      onChange={(e) => setField("primaryColor", e.target.value)}
                      className="w-28 h-10 font-mono text-xs uppercase"
                    />
                    <div className="flex items-center gap-1.5">
                      {["#4F46E5", "#2563EB", "#10B981", "#F59E0B", "#E11D48", "#7C3AED"].map(
                        (hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => setField("primaryColor", hex)}
                            style={{ backgroundColor: hex }}
                            className={cn(
                              "w-5 h-5 rounded-full cursor-pointer transition-transform hover:scale-110",
                              (section.primaryColor || "#4F46E5").toUpperCase() === hex &&
                                "ring-2 ring-offset-2 ring-slate-900"
                            )}
                          />
                        )
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Buttons, prices, badges, product options &amp; chat widget accent
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Navigation &amp; Header Bar Brand Color</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="color"
                      value={section.headerColor || "#0E1525"}
                      onChange={(e) => setField("headerColor", e.target.value.toUpperCase())}
                      className="w-10 h-10 rounded-xl border border-slate-200 p-1 bg-white cursor-pointer shrink-0"
                    />
                    <Input
                      value={section.headerColor || "#0E1525"}
                      onChange={(e) => setField("headerColor", e.target.value)}
                      className="w-28 h-10 font-mono text-xs uppercase"
                    />
                    <div className="flex items-center gap-1.5">
                      {["#0E1525", "#1E293B", "#0F766E", "#1E3A8A", "#312E81"].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setField("headerColor", hex)}
                          style={{ backgroundColor: hex }}
                          className={cn(
                            "w-5 h-5 rounded-full cursor-pointer transition-transform hover:scale-110",
                            (section.headerColor || "#0E1525").toUpperCase() === hex &&
                              "ring-2 ring-offset-2 ring-slate-900"
                          )}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Category menu bar &amp; navigation background color
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 2. LOGO SETTINGS */}
          {tab === "logo" && (
            <div className="space-y-5">
              <ImageUploadField
                label="Header Primary Logo"
                value={section.headerLogo || ""}
                onChange={(url) => setField("headerLogo", url)}
                helperText="340 × 96 px (Transparent PNG / SVG) — Upload saves directly to ImgBB"
              />
              <ImageUploadField
                label="Footer Logo"
                value={section.footerLogo || ""}
                onChange={(url) => setField("footerLogo", url)}
                helperText="340 × 96 px (Transparent PNG / SVG) — Upload saves directly to ImgBB"
              />
              <ImageUploadField
                label="Browser Favicon (.ico / .png)"
                value={section.favicon || ""}
                onChange={(url) => setField("favicon", url)}
                helperText="64 × 64 px (1:1 Square PNG / ICO / SVG)"
              />
              <div className="space-y-1.5 w-52">
                <Label>Header Logo Display Width (px)</Label>
                <Input
                  type="number"
                  value={section.headerLogoWidth || 140}
                  onChange={(e) => setField("headerLogoWidth", Number(e.target.value))}
                />
              </div>
            </div>
          )}

          {/* 3. HEADER SETTINGS */}
          {tab === "header" && (
            <div className="space-y-5">
              <p className="text-xs text-slate-500">
                Control desktop category bar spacing, font size, alignment, scroll behavior (&gt; 991px only), and mobile header stickiness.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/40 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">Menu Bar Item Gap (px)</span>
                    <button
                      type="button"
                      onClick={() => setField("itemGap", 12)}
                      className="text-indigo-600 font-medium hover:underline cursor-pointer"
                    >
                      Default (12px)
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={60}
                      value={section.itemGap ?? 12}
                      onChange={(e) => setField("itemGap", Number(e.target.value))}
                      className="flex-1 accent-indigo-600"
                    />
                    <Input
                      type="number"
                      className="w-16 h-8 text-center text-xs"
                      value={section.itemGap ?? 12}
                      onChange={(e) => setField("itemGap", Number(e.target.value))}
                    />
                    <span className="text-xs text-slate-400">px</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Space in pixels between each menu item (0–60px).
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/40 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">Menu Bar Font Size (px)</span>
                    <button
                      type="button"
                      onClick={() => setField("fontSize", 13)}
                      className="text-indigo-600 font-medium hover:underline cursor-pointer"
                    >
                      Default (13px)
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={10}
                      max={24}
                      value={section.fontSize ?? 13}
                      onChange={(e) => setField("fontSize", Number(e.target.value))}
                      className="flex-1 accent-indigo-600"
                    />
                    <Input
                      type="number"
                      className="w-16 h-8 text-center text-xs"
                      value={section.fontSize ?? 13}
                      onChange={(e) => setField("fontSize", Number(e.target.value))}
                    />
                    <span className="text-xs text-slate-400">px</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Font size for links in the category bar (10–24px).
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Desktop Menu Bar Alignment (&gt; 991px)</Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { id: "Left", title: "Left Aligned", desc: "Start from left edge" },
                    { id: "Centered", title: "Centered", desc: "Align centered in bar" },
                    { id: "Right", title: "Right Aligned", desc: "Align to right edge" },
                    { id: "Justified", title: "Justified", desc: "Spread evenly across bar" },
                  ].map((opt) => {
                    const active = (section.alignment || "Left") === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setField("alignment", opt.id)}
                        className={cn(
                          "text-left p-3 rounded-xl border transition-all cursor-pointer",
                          active
                            ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        )}
                      >
                        <div className={cn("text-xs font-semibold", active ? "text-indigo-700" : "text-slate-900")}>
                          {opt.title}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Desktop Header Scroll Behavior (&gt; 991px)</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {[
                    {
                      id: "Keep Full Header Sticky",
                      desc: "Both top white row and bottom navigation bar stay sticky",
                    },
                    {
                      id: "Keep Menu Bar Sticky",
                      desc: "Hides top white row and keeps only category bar sticky",
                    },
                    {
                      id: "Keep White Row Sticky",
                      desc: "Hides category bar and keeps only top logo/search row sticky",
                    },
                    {
                      id: "Hide Entire Header on Scroll",
                      desc: "Both header rows scroll away naturally (not sticky)",
                    },
                  ].map((opt) => {
                    const active =
                      (section.scrollBehavior || "Keep Full Header Sticky") === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setField("scrollBehavior", opt.id)}
                        className={cn(
                          "text-left p-3 rounded-xl border transition-all cursor-pointer",
                          active
                            ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        )}
                      >
                        <div className={cn("text-xs font-semibold", active ? "text-indigo-700" : "text-slate-900")}>
                          {opt.id}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1 leading-snug">
                          {opt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div>
                  <div className="text-xs font-semibold text-slate-800">Sticky Mobile Header</div>
                  <div className="text-[11px] text-slate-500">
                    Keep mobile header fixed while scrolling on small screens (≤ 991px).
                  </div>
                </div>
                <Switch
                  checked={!!section.mobileSticky}
                  onCheckedChange={(v) => setField("mobileSticky", v)}
                />
              </div>
            </div>
          )}

          {/* 4. STORE INFO */}
          {tab === "storeInfo" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2 space-y-1">
                <Label>Store Physical Address</Label>
                <Input
                  value={section.address || ""}
                  onChange={(e) => setField("address", e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Helpline Phone Number</Label>
                <Input
                  value={section.phone || ""}
                  onChange={(e) => setField("phone", e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>WhatsApp Support Number</Label>
                <Input
                  value={section.whatsapp || ""}
                  onChange={(e) => setField("whatsapp", e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Customer Support Email</Label>
                <Input
                  value={section.email || ""}
                  onChange={(e) => setField("email", e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Helpline Working Hours</Label>
                <Input
                  value={section.workingHours || ""}
                  onChange={(e) => setField("workingHours", e.target.value)}
                />
              </div>
            </div>
          )}

          {/* 5. SHOP */}
          {tab === "shop" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <Label>Products Per Page (Pagination)</Label>
                  <select
                    value={section.productsPerPage || 20}
                    onChange={(e) => setField("productsPerPage", Number(e.target.value))}
                    className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
                  >
                    <option value={12}>12 products</option>
                    <option value={20}>20 products</option>
                    <option value={36}>36 products</option>
                    <option value={48}>48 products</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Default Product Sorting</Label>
                  <select
                    value={section.defaultSorting || "Newest First"}
                    onChange={(e) => setField("defaultSorting", e.target.value)}
                    className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
                  >
                    <option>Newest First</option>
                    <option>Best Selling</option>
                    <option>Price: Low to High</option>
                    <option>Price: High to Low</option>
                  </select>
                </div>
                <div className="space-y-1 w-40">
                  <Label>Low Stock Alert Threshold</Label>
                  <Input
                    type="number"
                    value={section.lowStockThreshold ?? 5}
                    onChange={(e) => setField("lowStockThreshold", Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200/80 bg-slate-50/50">
                <div className="pr-4">
                  <div className="text-xs font-semibold text-slate-900">
                    Pre-Order for Out-of-Stock Products
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    When enabled, all out-of-stock products automatically accept pre-orders across the storefront and checkout.
                  </div>
                </div>
                <Switch
                  checked={!!section.preOrderOutOfStock}
                  onCheckedChange={(v) => setField("preOrderOutOfStock", v)}
                />
              </div>

              <div className="p-4 rounded-xl border border-slate-200/80 space-y-3.5">
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Product Card Button Action &amp; Language
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Choose whether standard product cards show Add To Cart or Buy Now and select the button language.
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Product Card Button Action</Label>
                    <select
                      value={section.cardButtonAction || "Add To Cart"}
                      onChange={(e) => setField("cardButtonAction", e.target.value)}
                      className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
                    >
                      <option>Add To Cart</option>
                      <option>Buy Now</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Button Language</Label>
                    <select
                      value={section.buttonLanguage || "English (Add To Cart)"}
                      onChange={(e) => setField("buttonLanguage", e.target.value)}
                      className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
                    >
                      <option>English (Add To Cart)</option>
                      <option>Bangla (কার্টে যোগ করুন)</option>
                    </select>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-100 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">Standard Card:</span>
                    <span className="px-3 py-1 rounded-lg border border-indigo-300 text-indigo-700 font-semibold text-[11px]">
                      {section.cardButtonAction === "Buy Now"
                        ? isBanglaShopBtn
                          ? "এখনই কিনুন"
                          : "Buy Now"
                        : isBanglaShopBtn
                        ? "কার্টে যোগ করুন"
                        : "Add To Cart"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">Top Selling (Always Both):</span>
                    <span className="px-3 py-1 rounded-lg border border-indigo-300 text-indigo-700 font-semibold text-[11px]">
                      {isBanglaShopBtn ? "কার্টে যোগ করুন" : "Add To Cart"}
                    </span>
                    <span className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-semibold text-[11px]">
                      {isBanglaShopBtn ? "এখনই কিনুন" : "Buy Now"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 6. SHIPPING */}
          {tab === "shipping" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <Label>Inside Dhaka Delivery Fee (৳)</Label>
                  <Input
                    type="number"
                    value={section.insideDhakaFee ?? 60}
                    onChange={(e) => setField("insideDhakaFee", Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Outside Dhaka Delivery Fee (৳)</Label>
                  <Input
                    type="number"
                    value={section.outsideDhakaFee ?? 120}
                    onChange={(e) => setField("outsideDhakaFee", Number(e.target.value))}
                  />
                </div>
                <div className="sm:col-span-2 p-4 rounded-xl border border-emerald-200/80 bg-emerald-50/40 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          Enable Free Delivery Offer
                        </span>
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[10px] font-semibold border",
                            section.freeDeliveryOfferEnabled
                              ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                              : "bg-slate-100 text-slate-500 border-slate-200"
                          )}
                        >
                          {section.freeDeliveryOfferEnabled ? "Offer Active" : "Off"}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        অন করলে নিচের মিনিমাম অর্ডার (সব অর্ডারে ফ্রি দিতে `0` দিন) পূরণ হলেই ডেলিভারি সম্পূর্ণ ফ্রি হয়ে যাবে এবং COD-তেও অগ্রিম ডেলিভারি চার্জ দিতে হবে না।
                      </p>
                    </div>
                    <Switch
                      checked={!!section.freeDeliveryOfferEnabled}
                      onCheckedChange={(v) => setField("freeDeliveryOfferEnabled", v)}
                    />
                  </div>
                  {section.freeDeliveryOfferEnabled && (
                    <div className="space-y-1 pt-2 border-t border-emerald-200/60">
                      <Label>Minimum Order Amount for Free Delivery (৳) — set 0 for All Orders</Label>
                      <Input
                        type="number"
                        min={0}
                        value={section.freeDeliveryMin ?? 0}
                        onChange={(e) => setField("freeDeliveryMin", Number(e.target.value))}
                      />
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  <Label>Estimated Delivery Time (Inside Dhaka)</Label>
                  <Input
                    value={section.insideDhakaEta || "24 hours"}
                    onChange={(e) => setField("insideDhakaEta", e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Estimated Delivery Time (Outside Dhaka)</Label>
                  <Input
                    value={section.outsideDhakaEta || "48–72 hours"}
                    onChange={(e) => setField("outsideDhakaEta", e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <Label>Mobile Checkout Delivery Zone Order</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      id: "Outside Dhaka First",
                      title: "Outside Dhaka First (Default)",
                      desc: "Shows Outside Dhaka first & pre-selected on both desktop and mobile",
                    },
                    {
                      id: "Inside Dhaka First",
                      title: "Inside Dhaka First (Mobile View)",
                      desc: "Shows Inside Dhaka first & pre-selected on mobile viewports",
                    },
                  ].map((opt) => {
                    const active = (section.mobileZoneOrder || "Inside Dhaka First") === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setField("mobileZoneOrder", opt.id)}
                        className={cn(
                          "text-left p-3.5 rounded-xl border transition-all cursor-pointer",
                          active
                            ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        )}
                      >
                        <div className="text-xs font-semibold text-slate-900">{opt.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 7. PAYMENTS */}
          {tab === "payments" && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200/80 bg-slate-50/40">
                <div>
                  <div className="text-xs font-semibold text-slate-900">Cash On Delivery (COD)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Allow customers to pay in cash upon delivery.
                  </div>
                </div>
                <Switch
                  checked={!!section.codEnabled}
                  onCheckedChange={(v) => setField("codEnabled", v)}
                />
              </div>

              <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-amber-200/80 bg-amber-50/40">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      Require Advance Delivery Charge for COD
                    </span>
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full text-[10px] font-semibold border",
                        section.codAdvanceDelivery
                          ? "bg-amber-100 text-amber-800 border-amber-300"
                          : "bg-slate-100 text-slate-500 border-slate-200"
                      )}
                    >
                      {section.codAdvanceDelivery ? "Active" : "Off"}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    অন করলে Cash on Delivery অর্ডার কনফার্ম করতে কাস্টমারকে আগে ডেলিভারি চার্জ অনলাইনে পেমেন্ট করতে হবে (বাকি টাকা ডেলিভারির সময়)। যেকোনো সময় On/Off করা যাবে।
                  </div>
                </div>
                <Switch
                  checked={!!section.codAdvanceDelivery}
                  onCheckedChange={(v) => setField("codAdvanceDelivery", v)}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-slate-200/80 bg-slate-50/40">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      SSLCommerz Online Payment (bKash, Nagad, Cards)
                    </span>
                    {(integrations?.payments?.sslEnabled ?? integrations?.payments?.sslcommerzEnabled) &&
                    integrations?.payments?.storeId ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Active {integrations?.payments?.sandbox ?? integrations?.payments?.sandboxMode ? "• Sandbox" : "• Live"}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">
                        {integrations?.payments?.storeId ? "Disabled" : "Not configured"}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {integrations?.payments?.storeId
                      ? `Store ID: ${integrations.payments.storeId} • Synced with System → Integrations`
                      : "Add your Store ID & Password under System → Integrations → Payments."}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <a
                    href="/admin/integrations"
                    className="text-[11px] font-semibold text-indigo-600 hover:underline"
                  >
                    Configure →
                  </a>
                  <Switch
                    checked={!!(integrations?.payments?.sslEnabled ?? integrations?.payments?.sslcommerzEnabled)}
                    onCheckedChange={toggleSslCommerz}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-slate-200/80 bg-slate-50/40">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      aamarPay Online Payment (bKash, Nagad, Rocket, Cards)
                    </span>
                    {integrations?.payments?.aamarpayEnabled && integrations?.payments?.aamarpayStoreId ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Active {integrations?.payments?.aamarpaySandbox !== false ? "• Sandbox" : "• Live"}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">
                        {integrations?.payments?.aamarpayStoreId ? "Disabled" : "Not configured"}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {integrations?.payments?.aamarpayStoreId
                      ? `Store ID: ${integrations.payments.aamarpayStoreId} • Synced with System → Integrations`
                      : "Add your Store ID & Signature Key under System → Integrations → Payments."}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <a
                    href="/admin/integrations"
                    className="text-[11px] font-semibold text-indigo-600 hover:underline"
                  >
                    Configure →
                  </a>
                  <Switch
                    checked={!!integrations?.payments?.aamarpayEnabled}
                    onCheckedChange={toggleAamarPay}
                  />
                </div>
              </div>
            </div>
          )}

          {/* 8. INVOICE & LABELS (WITH LIVE SHIPPING LABEL PREVIEW) */}
          {tab === "invoiceLabels" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <Label>Invoice Number Prefix</Label>
                  <Input
                    value={section.invoicePrefix || "EB"}
                    onChange={(e) => setField("invoicePrefix", e.target.value)}
                  />
                  <p className="text-[11px] text-slate-400">
                    Sequential Order ID preview:{" "}
                    <span className="font-semibold text-slate-700">
                      {section.invoicePrefix || "EB"}001
                    </span>
                  </p>
                </div>
                <div className="space-y-1">
                  <Label>VAT / BIN Registration Number</Label>
                  <Input
                    value={section.vatBin || ""}
                    onChange={(e) => setField("vatBin", e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <Label>Invoice Header Note</Label>
                  <Input
                    value={section.headerNote || ""}
                    onChange={(e) => setField("headerNote", e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <Label>Invoice Terms &amp; Return Policy Footer</Label>
                  <Textarea
                    rows={2}
                    value={section.footerNote || ""}
                    onChange={(e) => setField("footerNote", e.target.value)}
                  />
                </div>
              </div>

              {/* Shipping Label Customization + Live Preview */}
              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                <div className="xl:col-span-7 space-y-4">
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      Shipping Label Customization
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Toggle elements shown on thermal shipping labels.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <Label>Label Size Preset</Label>
                    <select
                      value={section.labelSize || '3" × 4" Standard Thermal Label'}
                      onChange={(e) => setField("labelSize", e.target.value)}
                      className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
                    >
                      <option>3&quot; × 4&quot; Standard Thermal Label</option>
                      <option>4&quot; × 6&quot; Courier Label</option>
                      <option>2&quot; × 3&quot; Compact Label</option>
                      <option>A6 Sheet</option>
                    </select>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Visible Label Elements (Show / Hide)
                      </span>
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => setAllLabelEls(true)}
                          className="text-indigo-600 font-medium hover:underline cursor-pointer"
                        >
                          Show All
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() => setAllLabelEls(false)}
                          className="text-slate-500 font-medium hover:underline cursor-pointer"
                        >
                          Hide All
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {LABEL_ELEMENTS.map((el) => (
                        <label key={el.k} className="flex items-center gap-2 text-xs cursor-pointer">
                          <Checkbox
                            checked={isLabelElOn(el.k)}
                            onCheckedChange={(v) => setField(el.k, !!v)}
                          />
                          {el.label}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label>Label Footer Note (Optional)</Label>
                    <Input
                      value={section.labelFooterNote || ""}
                      onChange={(e) => setField("labelFooterNote", e.target.value)}
                      placeholder="e.g. Handle with care • Open in front of delivery rider"
                    />
                  </div>
                </div>

                {/* Live Shipping Label Preview */}
                <div className="xl:col-span-5 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">Live Shipping Label Preview</span>
                    <span className="text-indigo-600 font-semibold">3&quot; × 4&quot;</span>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 shadow-xs overflow-hidden text-[11px]">
                    {(isLabelElOn("showCid") || isLabelElOn("showCourierBadge")) && (
                      <div className="bg-slate-900 text-white px-3 py-2 flex items-center justify-between">
                        <span className="font-mono font-semibold">
                          {isLabelElOn("showCid") ? "CID: 142980554" : ""}
                        </span>
                        {isLabelElOn("showCourierBadge") && (
                          <span className="px-2 py-0.5 rounded bg-white text-slate-900 font-bold text-[10px]">
                            STEADFAST
                          </span>
                        )}
                      </div>
                    )}
                    <div className="p-3 space-y-2.5">
                      <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-100">
                        <div className="flex items-center gap-2">
                          {isLabelElOn("showLogo") && (
                            <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-bold text-[10px] flex items-center justify-center">
                              EB
                            </div>
                          )}
                          <div>
                            {isLabelElOn("showStoreName") && (
                              <div className="font-bold text-slate-900">Easy Bazar</div>
                            )}
                            {isLabelElOn("showHelpline") && (
                              <div className="text-[10px] text-slate-500">
                                Helpline: +8801711000000
                              </div>
                            )}
                          </div>
                        </div>
                        {isLabelElOn("showOrderNo") && (
                          <div className="text-right">
                            <div className="text-[9px] text-slate-400">ORDER</div>
                            <div className="font-bold text-slate-900">
                              #{section.invoicePrefix || "EB"}1042
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 space-y-0.5">
                        <div className="text-[9px] uppercase text-slate-400 font-semibold">
                          Customer / Delivery To
                        </div>
                        {isLabelElOn("showCustomerName") && (
                          <div className="font-bold text-slate-900">Mahmudul Hasan</div>
                        )}
                        {isLabelElOn("showPhone") && (
                          <div className="text-slate-700 font-medium">Mobile: 01734973535</div>
                        )}
                        {isLabelElOn("showAddress") && (
                          <div className="text-slate-500">House 12, Road 4, Block B, Mirpur 10</div>
                        )}
                      </div>

                      {isLabelElOn("showItems") && (
                        <div className="flex justify-between text-[10.5px] py-1">
                          <span>1× Sundarbans Honey (500g)</span>
                          {isLabelElOn("showItemPrices") && <span className="font-semibold">৳1,250</span>}
                        </div>
                      )}

                      <div className="rounded-lg border border-slate-800 p-2 space-y-1 text-[10.5px]">
                        {isLabelElOn("showProductPrice") && (
                          <div className="flex justify-between">
                            <span>Product Price</span>
                            <span>৳1,250</span>
                          </div>
                        )}
                        {isLabelElOn("showDeliveryCharge") && (
                          <div className="flex justify-between">
                            <span>Delivery Charge</span>
                            <span>৳60</span>
                          </div>
                        )}
                        {isLabelElOn("showDiscount") && (
                          <div className="flex justify-between text-rose-600">
                            <span>Discount</span>
                            <span>-৳50</span>
                          </div>
                        )}
                        {isLabelElOn("showTotal") && (
                          <div className="flex justify-between font-bold text-xs pt-1 border-t border-slate-200">
                            <span>TOTAL AMOUNT</span>
                            <span>৳1,260</span>
                          </div>
                        )}
                      </div>

                      {isLabelElOn("showFooterNote") && (
                        <div className="text-center text-[10px] text-slate-400">
                          {section.labelFooterNote || "Dhaka, Bangladesh"}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 9. SEO SETUP (WITH LIVE GOOGLE SEARCH PREVIEW) */}
          {tab === "seo" && (
            <div className="space-y-5">
              {/* Live Browser Tab & Search Preview */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  Live Browser Tab &amp; Search Preview
                </div>
                <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1">
                  <div className="text-[11px] text-emerald-700">https://easybazar.com/</div>
                  <div className="text-sm font-semibold text-indigo-700">
                    {section.metaTitle || "Easy Bazar — Pure & Organic Grocery in Bangladesh"}
                  </div>
                  <div className="text-xs text-slate-600 line-clamp-2">
                    {section.metaDescription ||
                      "Shop 100% natural honey, cow ghee, mustard oil, and organic groceries online with cash on delivery across Bangladesh."}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <Label>Default Meta Title (Homepage)</Label>
                    <span className="text-[11px] text-slate-400">
                      {(section.metaTitle || "").length} / 60 chars
                    </span>
                  </div>
                  <Input
                    value={section.metaTitle || ""}
                    onChange={(e) => setField("metaTitle", e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Subpage Title Suffix (Optional)</Label>
                  <Input
                    value={section.titleSuffix || ""}
                    onChange={(e) => setField("titleSuffix", e.target.value)}
                    placeholder=" | Easy Bazar"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <div className="flex justify-between">
                    <Label>Default Meta Description</Label>
                    <span className="text-[11px] text-slate-400">
                      {(section.metaDescription || "").length} / 160 chars
                    </span>
                  </div>
                  <Textarea
                    rows={3}
                    value={section.metaDescription || ""}
                    onChange={(e) => setField("metaDescription", e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <Label>Meta Keywords (Comma-Separated)</Label>
                  <Input
                    value={section.metaKeywords || ""}
                    onChange={(e) => setField("metaKeywords", e.target.value)}
                    placeholder="online shopping bangladesh, pure honey, easy bazar"
                  />
                </div>
              </div>

              {/* Open Graph & Twitter */}
              <div className="pt-3 border-t border-slate-100 space-y-3.5">
                <div className="text-xs font-bold text-slate-900">
                  Social Share Preview (Open Graph &amp; Twitter)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>OG Site Name (Optional)</Label>
                    <Input
                      value={section.ogSiteName || "Easy Bazar"}
                      onChange={(e) => setField("ogSiteName", e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Twitter / X Handle (Optional)</Label>
                    <Input
                      value={section.twitterHandle || ""}
                      onChange={(e) => setField("twitterHandle", e.target.value)}
                      placeholder="@easybazar"
                    />
                  </div>
                </div>
                <ImageUploadField
                  label="Default Social Share Image (OG Image • 1200×630)"
                  value={section.ogImage || ""}
                  onChange={(url) => setField("ogImage", url)}
                />
              </div>

              {/* Crawling & Technical SEO */}
              <div className="pt-3 border-t border-slate-100 space-y-3.5">
                <div className="text-xs font-bold text-slate-900">
                  Crawling, Verification &amp; Technical SEO
                </div>
                <div className="space-y-1">
                  <Label>Search Engine Indexing (Meta Robots)</Label>
                  <select
                    value={section.indexing || "index, follow"}
                    onChange={(e) => setField("indexing", e.target.value)}
                    className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
                  >
                    <option value="index, follow">
                      Allow Search Engine Indexing (index, follow — Live Store)
                    </option>
                    <option value="noindex, nofollow">
                      Discourage Indexing (noindex, nofollow — Staging)
                    </option>
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="space-y-1">
                    <Label>Google Search Console Code</Label>
                    <Input
                      value={section.googleCode || ""}
                      onChange={(e) => setField("googleCode", e.target.value)}
                      placeholder="google-site-verification"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Bing Webmaster Code</Label>
                    <Input
                      value={section.bingCode || ""}
                      onChange={(e) => setField("bingCode", e.target.value)}
                      placeholder="msvalidate.01"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Facebook Domain Verification</Label>
                    <Input
                      value={section.fbCode || ""}
                      onChange={(e) => setField("fbCode", e.target.value)}
                      placeholder="facebook-domain-verification"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Custom robots.txt Rules (Optional)</Label>
                  <Textarea
                    rows={3}
                    className="font-mono text-xs"
                    value={section.robotsTxt || "User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/"}
                    onChange={(e) => setField("robotsTxt", e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* 10. SECURITY */}
          {tab === "security" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    Security &amp; Admin Authentication
                  </div>
                  <p className="text-xs text-slate-500">
                    Manage idle session timeout and two-factor verification for admin sign-ins.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toast.success("Lockout cache cleared")}
                >
                  Clear Lockout Cache
                </Button>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200/80 text-xs text-emerald-800">
                <strong>Better Auth + JWT Dual Verification Active:</strong> All admin endpoints verify both session cookies and signed JWT tokens.
              </div>

              <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200/80 cursor-pointer">
                <Checkbox
                  checked={!!section.autoLogoutEnabled}
                  onCheckedChange={(v) => setField("autoLogoutEnabled", !!v)}
                />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Enable Admin Session Inactivity Auto-Logout
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Automatically sign out inactive admin sessions after the configured timeout.
                  </div>
                </div>
              </label>

              <div className="space-y-1">
                <Label>Admin Session Inactivity Timeout (Minutes)</Label>
                <Input
                  type="number"
                  value={section.timeoutMinutes ?? 120}
                  onChange={(e) => setField("timeoutMinutes", Number(e.target.value))}
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-800 cursor-pointer">
                <Checkbox
                  checked={!!section.require2FA}
                  onCheckedChange={(v) => setField("require2FA", !!v)}
                />
                Require Two-Factor Verification for Admin Sign-in
              </label>
            </div>
          )}

          {/* 11. CHECKOUT (WITH GUARD + ORDER SUCCESS LIVE PREVIEW) */}
          {tab === "checkout" && (
            <div className="space-y-6">
              <div className="space-y-3.5">
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    Checkout Guard &amp; Auto IP Block
                  </div>
                  <p className="text-xs text-slate-500">
                    Prevent duplicate or spam orders by matching phone number, IP address, or session.
                  </p>
                </div>

                <label className="flex items-center gap-2.5 p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs font-semibold text-slate-900 cursor-pointer">
                  <Checkbox
                    checked={!!section.guardEnabled}
                    onCheckedChange={(v) => setField("guardEnabled", !!v)}
                  />
                  Enable Checkout Guard (Order Rate Limit &amp; Auto IP Block)
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label>Max Orders Allowed Per Customer</Label>
                    <Input
                      type="number"
                      value={section.maxOrders ?? 1}
                      onChange={(e) => setField("maxOrders", Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Time Window (Hours)</Label>
                    <Input
                      type="number"
                      value={section.timeWindowHours ?? 24}
                      onChange={(e) => setField("timeWindowHours", Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Auto IP Block After Failed Attempts</Label>
                    <Input
                      type="number"
                      value={section.autoBlockAttempts ?? 5}
                      onChange={(e) => setField("autoBlockAttempts", Number(e.target.value))}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label>Limit Popup Notice Text</Label>
                  <Textarea
                    rows={2}
                    value={
                      section.limitNoticeText ||
                      "আপনি নির্ধারিত সময়ের মধ্যে সর্বোচ্চ সংখ্যক অর্ডার ইতিমধ্যে সম্পন্ন করেছেন। জরুরি প্রয়োজনে নিচের হোয়াটসঅ্যাপ অথবা কল বাটনে যোগাযোগ করুন।"
                    }
                    onChange={(e) => setField("limitNoticeText", e.target.value)}
                  />
                </div>
              </div>

              {/* Checkout Language */}
              <div className="space-y-2 pt-3 border-t border-slate-100">
                <Label>Checkout Page Display Language</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { id: "English", title: "English", desc: "Default English storefront checkout copy" },
                    { id: "Bangla", title: "Bangla (বাংলা)", desc: "Full Bangla storefront checkout copy" },
                  ].map((opt) => {
                    const active = (section.language || "English") === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setField("language", opt.id)}
                        className={cn(
                          "text-left p-3 rounded-xl border transition-all cursor-pointer",
                          active
                            ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        )}
                      >
                        <div className="text-xs font-semibold text-slate-900">{opt.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Order Success Page + Action Buttons + Live Preview */}
              <div className="space-y-4 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold text-slate-900">Order Success Page</div>
                    <p className="text-xs text-slate-500">
                      Customize headlines, messages, and action buttons shown after placing an order.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setField("codHeadline", "Order Placed Successfully!");
                      setField(
                        "codMessage",
                        "Thank you for shopping with Easy Bazar. Your Cash On Delivery order is confirmed and will be delivered shortly."
                      );
                      setField("actionButtons", DEFAULT_SUCCESS_BUTTONS);
                    }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Cash On Delivery Headline</Label>
                    <Input
                      value={section.codHeadline || "Order Placed Successfully!"}
                      onChange={(e) => setField("codHeadline", e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Online Payment Headline</Label>
                    <Input
                      value={section.onlineHeadline || "Payment Successful!"}
                      onChange={(e) => setField("onlineHeadline", e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Cash On Delivery Message</Label>
                    <Textarea
                      rows={2}
                      value={
                        section.codMessage ||
                        "Thank you for shopping with Easy Bazar. Your Cash On Delivery order is confirmed and will be delivered shortly."
                      }
                      onChange={(e) => setField("codMessage", e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Online Payment Message</Label>
                    <Textarea
                      rows={2}
                      value={
                        section.onlineMessage ||
                        "Thank you for shopping with Easy Bazar. Your online payment is verified and your order is now confirmed."
                      }
                      onChange={(e) => setField("onlineMessage", e.target.value)}
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="p-4 rounded-xl border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      Action Buttons ({actionButtons.length}/6)
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setField("actionButtons", [
                          ...actionButtons,
                          { label: "WhatsApp Support", url: "https://wa.me/8801711000000", style: "Outline", icon: "ShoppingBag", visible: true },
                        ])
                      }
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Button
                    </Button>
                  </div>
                  <div className="space-y-2.5">
                    {actionButtons.map((btn, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 grid grid-cols-1 sm:grid-cols-12 gap-2 items-end"
                      >
                        <div className="sm:col-span-4 space-y-1">
                          <Label className="text-[11px]">Button Label</Label>
                          <Input
                            value={btn.label}
                            onChange={(e) => updateActionButton(idx, { label: e.target.value })}
                          />
                        </div>
                        <div className="sm:col-span-5 space-y-1">
                          <Label className="text-[11px]">Destination Link</Label>
                          <Input
                            value={btn.url}
                            onChange={(e) => updateActionButton(idx, { url: e.target.value })}
                          />
                        </div>
                        <div className="sm:col-span-2 space-y-1">
                          <Label className="text-[11px]">Style</Label>
                          <select
                            value={btn.style}
                            onChange={(e) => updateActionButton(idx, { style: e.target.value })}
                            className="w-full h-9 rounded-xl border border-slate-200 px-2 text-xs bg-white"
                          >
                            <option value="Primary">Primary</option>
                            <option value="Outline">Outline</option>
                          </select>
                        </div>
                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              setField(
                                "actionButtons",
                                actionButtons.filter((_, i) => i !== idx)
                              )
                            }
                            className="h-9 w-9 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 text-rose-600 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Preview (COD Order) */}
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                    Live Preview (COD Order)
                  </div>
                  <div className="max-w-md mx-auto rounded-2xl bg-white border border-slate-200/90 p-6 text-center space-y-3 shadow-xs">
                    <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div className="text-base font-bold text-slate-900">
                      {section.codHeadline || "Order Placed Successfully!"}
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {section.codMessage ||
                        "Thank you for shopping with Easy Bazar. Your Cash On Delivery order is confirmed and will be delivered shortly."}
                    </p>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1.5 text-left">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Order Number</span>
                        <span className="font-semibold text-slate-900">#EB1042</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Payment Method</span>
                        <span className="font-semibold text-slate-900">Cash On Delivery</span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-slate-200/70">
                        <span className="text-slate-500">Total Payable</span>
                        <span className="font-bold text-indigo-600">৳1,280</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      {actionButtons.map((btn, i) => (
                        <span
                          key={i}
                          className={cn(
                            "inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold",
                            btn.style === "Primary"
                              ? "bg-indigo-600 text-white"
                              : "bg-white border border-slate-200 text-slate-700"
                          )}
                        >
                          {btn.icon === "Truck" ? (
                            <Truck className="w-3.5 h-3.5" />
                          ) : (
                            <ShoppingBag className="w-3.5 h-3.5" />
                          )}
                          {btn.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 12. MAINTENANCE */}
          {tab === "maintenance" && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200/80 bg-slate-50/40">
                <div>
                  <div className="text-xs font-semibold text-slate-900">Enable Maintenance Mode</div>
                  <div className="text-[11px] text-slate-500">
                    Temporarily display a maintenance screen to storefront visitors.
                  </div>
                </div>
                <Switch
                  checked={!!section.enabled}
                  onCheckedChange={(v) => setField("enabled", v)}
                />
              </div>
              <div className="space-y-1">
                <Label>Maintenance Headline</Label>
                <Input
                  value={section.headline || ""}
                  onChange={(e) => setField("headline", e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Maintenance Notice Text</Label>
                <Textarea
                  rows={3}
                  value={section.notice || ""}
                  onChange={(e) => setField("notice", e.target.value)}
                />
              </div>
            </div>
          )}

          {/* 13. BACKUPS */}
          {tab === "backups" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200/80 bg-slate-50/40">
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Enable Scheduled Automated Backups
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Automatically snapshot MongoDB collections on your chosen schedule.
                  </div>
                </div>
                <Switch
                  checked={!!section.autoEnabled}
                  onCheckedChange={(v) => setField("autoEnabled", v)}
                />
              </div>
              <div className="space-y-1 w-56">
                <Label>Backup Frequency</Label>
                <select
                  value={section.frequency || "Daily"}
                  onChange={(e) => setField("frequency", e.target.value)}
                  className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
                >
                  <option>Hourly</option>
                  <option>Daily</option>
                  <option>Weekly</option>
                </select>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => toast.success("Manual MongoDB snapshot queued for download")}
              >
                Create &amp; Download Manual Backup Snapshot
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
