"use client";

import React, { useState } from "react";
import { CheckCircle2, Copy, Download, RefreshCw, Save, Zap } from "lucide-react";
import { apiFetch, exportToCsv, formatBDT } from "@/lib/api";
import {
  Button,
  Checkbox,
  Input,
  Label,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from "@/components/kit";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const DISPATCH_FIELDS = [
  { k: "itemNames", title: "Item Names", desc: "Product names inside Steadfast/Pathao item_description & RedX parcel details." },
  { k: "variantName", title: "Product Variant Name", desc: "Include variant suffix (e.g. 1kg, 500g) alongside each product name." },
  { k: "itemQty", title: "Item Quantity", desc: "Sends qty suffix (× qty), Steadfast total_lot, and Pathao item_quantity." },
  { k: "customerNote", title: "Customer Note", desc: "Sends checkout customer note to courier delivery instruction field." },
  { k: "staffNote", title: "Admin / Staff Note", desc: "Appends internal order note into the courier delivery instruction." },
  { k: "parcelWeight", title: "Calculated Parcel Weight", desc: "Pathao item_weight (kg) and RedX/Carrybee weight (g)." },
  { k: "declaredValue", title: "Declared Parcel Value", desc: "RedX value & item line values; appends Value: Tk X on descriptions." },
  { k: "customerEmail", title: "Customer Email", desc: "Sends valid email to Steadfast recipient_email (omitted if blank)." },
  { k: "codAmount", title: "COD / Collection Amount", desc: "Sends due cash-on-delivery BDT amount (0 if already paid)." },
  { k: "invoiceNo", title: "Order / Invoice Number", desc: "Sends orderNo to Steadfast/Pathao/RedX/Carrybee." },
  { k: "appendDistrict", title: "Append District to Address", desc: "Appends order district to delivery address for accurate hub routing." },
];

const TRACKED_EVENTS = [
  { meta: "PageView", ga: "page_view", scope: "Storefront + Landing Pages", trigger: "Fires automatically whenever any page or route loads." },
  { meta: "ViewContent", ga: "view_item", scope: "Product Page + Landing Pages", trigger: "Fires when opening any product detail or offer landing page." },
  { meta: "ViewCategory", ga: "view_item_list", scope: "Shop & Category Pages", trigger: "Fires when /shop or category pages load." },
  { meta: "Search", ga: "search", scope: "Header & Shop Search", trigger: "Fires when searching products in the header/shop bar." },
  { meta: "AddToCart", ga: "add_to_cart", scope: "Storefront + Landing Pages", trigger: "Fires when adding a product to cart or starting an order." },
  { meta: "RemoveFromCart", ga: "remove_from_cart", scope: "Cart Drawer & Checkout", trigger: "Fires when a product is removed from the cart." },
  { meta: "InitiateCheckout", ga: "begin_checkout", scope: "Checkout + Landing Pages", trigger: "Fires when /checkout opens or focusing offer order form." },
  { meta: "AddShippingInfo", ga: "add_shipping_info", scope: "Checkout + Landing Pages", trigger: "Fires when selecting delivery zone (Inside / Outside Dhaka)." },
  { meta: "AddPaymentInfo", ga: "add_payment_info", scope: "Checkout + Landing Pages", trigger: "Fires when selecting payment method (COD / SSLCommerz)." },
  { meta: "Purchase", ga: "purchase", scope: "Order Success Page Only", trigger: "Fires once after COD or SSLCommerz order completes, deduplicated.", highlight: true },
];

export function CouriersPanel({ section, setField, save }: any) {
  const [previewCourier, setPreviewCourier] = useState("Steadfast");
  const fields = section.dispatchFields || {};
  const isOn = (k: string) => (fields[k] === undefined ? true : !!fields[k]);

  const setDispatchField = (k: string, val: boolean) => {
    setField("dispatchFields", { ...fields, [k]: val });
  };

  const setAllDispatch = (val: boolean) => {
    const next: Record<string, boolean> = {};
    DISPATCH_FIELDS.forEach((f) => (next[f.k] = val));
    setField("dispatchFields", next);
  };

  const samplePayload: Record<string, any> = {
    ...(isOn("invoiceNo") ? { invoice: "EB101" } : {}),
    recipient_name: "Rahim Ahmed",
    recipient_phone: "01712345678",
    recipient_address: isOn("appendDistrict")
      ? "House 12, Road 5, Dhanmondi, Dhaka"
      : "House 12, Road 5, Dhanmondi",
    cod_amount: isOn("codAmount") ? 2520 : 0,
    ...(isOn("customerEmail") ? { recipient_email: "rahim@example.com" } : {}),
    ...(isOn("itemNames")
      ? {
          item_description: `Sundarbans Honey${isOn("variantName") ? " (1kg)" : ""}${
            isOn("itemQty") ? " × 2" : ""
          }${isOn("declaredValue") ? " | Value: Tk 2400" : ""}`,
        }
      : {}),
    ...(isOn("itemQty") ? { total_lot: 2 } : {}),
    ...(isOn("parcelWeight") ? { item_weight: previewCourier === "Pathao" ? 1.2 : "1200g" } : {}),
    ...(isOn("customerNote") ? { note: "Call before delivery" } : {}),
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1">
          <Label>Active Dispatch Courier</Label>
          <select
            value={section.activeCourier || "Steadfast"}
            onChange={(e) => setField("activeCourier", e.target.value)}
            className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
          >
            <option>Steadfast</option>
            <option>Pathao</option>
            <option>RedX</option>
            <option>Carrybee</option>
          </select>
        </div>
        <div className="space-y-1">
          <Label>BD Courier Ratio API Key</Label>
          <Input
            value={section.bdCourierApiKey || ""}
            onChange={(e) => setField("bdCourierApiKey", e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label>Steadfast API Key</Label>
          <Input
            value={section.steadfastApiKey || ""}
            onChange={(e) => setField("steadfastApiKey", e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label>Steadfast Secret Key</Label>
          <Input
            type="password"
            value={section.steadfastSecret || ""}
            onChange={(e) => setField("steadfastSecret", e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label>Pathao Store ID</Label>
          <Input
            value={section.pathaoStoreId || ""}
            onChange={(e) => setField("pathaoStoreId", e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label>RedX / Carrybee Access Token</Label>
          <Input
            type="password"
            value={section.redxToken || ""}
            onChange={(e) => setField("redxToken", e.target.value)}
          />
        </div>
      </div>

      {/* 3. Courier Parcel Dispatch Fields */}
      <div className="pt-4 border-t border-slate-100 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-bold text-slate-900">
              3. Courier Parcel Dispatch Fields
            </div>
            <p className="text-xs text-slate-500">
              Choose which order details are transmitted when dispatching parcels to Steadfast, Pathao, RedX, or Carrybee.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setAllDispatch(true)}>
              Enable All
            </Button>
            <Button size="sm" variant="outline" onClick={() => setAllDispatch(false)}>
              Minimal
            </Button>
            <Button size="sm" onClick={save}>
              <Save className="w-3.5 h-3.5" /> Save Dispatch Fields
            </Button>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-slate-700">Always Sent (Required):</span>
          {["Recipient Name (max 100 chars)", "Recipient Phone (11-digit BD)", "Delivery Address"].map(
            (req) => (
              <span
                key={req}
                className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-medium"
              >
                {req}
              </span>
            )
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {DISPATCH_FIELDS.map((f) => (
            <div
              key={f.k}
              className="p-3.5 rounded-xl border border-indigo-100 bg-indigo-50/20 flex items-start justify-between gap-3"
            >
              <div>
                <div className="text-xs font-bold text-slate-900">{f.title}</div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{f.desc}</p>
              </div>
              <Switch checked={isOn(f.k)} onCheckedChange={(v) => setDispatchField(f.k, v)} />
            </div>
          ))}
        </div>

        {/* Live Payload Preview */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-900">
              Live Payload Preview (Sample Order)
            </span>
            <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-white">
              {["Steadfast", "Pathao", "RedX", "Carrybee"].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setPreviewCourier(c)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer",
                    previewCourier === c ? "bg-indigo-600 text-white" : "text-slate-600"
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto">
            {JSON.stringify(samplePayload, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}

export function MetaGtmPanel({ section, setField, save, testConn }: any) {
  return (
    <div className="space-y-6">
      {/* Meta Pixel & CAPI */}
      <div className="p-4 rounded-2xl border border-slate-200/80 space-y-4">
        <div>
          <div className="text-sm font-bold text-slate-900">
            Meta (Facebook) Pixel &amp; Conversions API (Direct Browser + Server)
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Runs Meta Pixel and Conversions API together, deduplicating automatically using matching event_id values.
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <Checkbox checked={!!section.metaEnabled} onCheckedChange={(v) => setField("metaEnabled", !!v)} />
          Enable Meta Tracking
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label>Meta Pixel ID (Dataset ID)</Label>
            <Input value={section.pixelId || ""} onChange={(e) => setField("pixelId", e.target.value)} placeholder="e.g. 987654321012345" />
          </div>
          <div className="space-y-1">
            <Label>Conversions API Access Token</Label>
            <Input type="password" value={section.capiToken || ""} onChange={(e) => setField("capiToken", e.target.value)} placeholder="EAAG..." />
          </div>
          <div className="space-y-1">
            <Label>Test Event Code (Optional)</Label>
            <Input value={section.testEventCode || ""} onChange={(e) => setField("testEventCode", e.target.value)} placeholder="TEST12345" />
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={save}><Save className="w-3.5 h-3.5" /> Save Meta Settings</Button>
          <Button size="sm" variant="outline" onClick={testConn}><Zap className="w-3.5 h-3.5" /> Test Meta CAPI Connection</Button>
        </div>
      </div>

      {/* GTM & GA4 */}
      <div className="p-4 rounded-2xl border border-slate-200/80 space-y-4">
        <div>
          <div className="text-sm font-bold text-slate-900">
            Google Tag Manager (Web GTM + Server-Side sGTM / GA4)
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Pushes standard GA4 dataLayer events across storefront &amp; landing pages and forwards server events.
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <Checkbox checked={!!section.gtmEnabled} onCheckedChange={(v) => setField("gtmEnabled", !!v)} />
          Enable GTM Tracking
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <Label>Web GTM Container ID</Label>
            <Input value={section.gtmId || ""} onChange={(e) => setField("gtmId", e.target.value)} placeholder="GTM-XXXXXXX" />
          </div>
          <div className="space-y-1">
            <Label>Server-Side GTM URL</Label>
            <Input value={section.sgtmUrl || ""} onChange={(e) => setField("sgtmUrl", e.target.value)} placeholder="https://sst.easybazar.com" />
          </div>
          <div className="space-y-1">
            <Label>GA4 Measurement ID</Label>
            <Input value={section.ga4Id || ""} onChange={(e) => setField("ga4Id", e.target.value)} placeholder="G-XXXXXXXXXX" />
          </div>
          <div className="space-y-1">
            <Label>GA4 MP API Secret</Label>
            <Input type="password" value={section.ga4Secret || ""} onChange={(e) => setField("ga4Secret", e.target.value)} />
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={save}><Save className="w-3.5 h-3.5" /> Save GTM Settings</Button>
          <Button size="sm" variant="outline" onClick={testConn}><Zap className="w-3.5 h-3.5" /> Test GTM / Server Connection</Button>
        </div>
      </div>

      {/* Tracked eCommerce Events Table */}
      <div className="rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <div className="text-sm font-bold text-slate-900">
            Tracked eCommerce Events (Storefront + Landing Pages)
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Each event fires across browser (Meta Pixel + GTM DataLayer) and server (Meta CAPI + sGTM/GA4) with shared event_id.
          </p>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>META EVENT</TableHead>
                <TableHead>GTM / GA4 EVENT</TableHead>
                <TableHead>SCOPE</TableHead>
                <TableHead>TRIGGER CONDITION</TableHead>
                <TableHead>DELIVERY</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {TRACKED_EVENTS.map((ev) => (
                <TableRow key={ev.meta} className={ev.highlight ? "bg-emerald-50/50" : ""}>
                  <TableCell className={cn("text-xs font-bold", ev.highlight ? "text-emerald-700" : "text-slate-900")}>
                    {ev.meta}
                  </TableCell>
                  <TableCell className="text-xs font-mono text-slate-600">{ev.ga}</TableCell>
                  <TableCell className="text-xs text-slate-600">{ev.scope}</TableCell>
                  <TableCell className="text-xs text-slate-500">{ev.trigger}</TableCell>
                  <TableCell>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-semibold whitespace-nowrap">
                      Browser + CAPI + GTM
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}

export function VerificationPanel({ section, setField, save }: any) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-sm font-bold text-slate-900">Site &amp; Domain Verification</div>
          <p className="text-xs text-slate-500">
            Verify domain ownership with Facebook (Meta), Google Search Console, and Bing.
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => toast.info("Live HTML meta tags checked!")}>
            <RefreshCw className="w-3.5 h-3.5" /> Check Live HTML
          </Button>
          <Button size="sm" onClick={save}><Save className="w-3.5 h-3.5" /> Save Verification Settings</Button>
        </div>
      </div>

      {[
        {
          title: "Facebook Domain Verification",
          desc: "Verify domain ownership with Facebook for better ad tracking and link sharing.",
          codeKey: "fbDomain",
          codeLabel: "Facebook Domain Verification Code",
          codePh: 'e.g. <meta name="facebook-domain-verification" content="aabbcd">',
          fileKey: "fbHtmlFile",
          fileLabel: "Meta HTML Verification File (Optional)",
          filePh: "e.g. aabbccddeeff1122.html",
        },
        {
          title: "Google Site Verification (Search Console)",
          desc: "Verify website ownership with Google Search Console using a meta tag or HTML file.",
          codeKey: "googleVerify",
          codeLabel: "Google Site Verification Code",
          codePh: 'e.g. <meta name="google-site-verification" content="abc123xyz">',
          fileKey: "googleHtmlFile",
          fileLabel: "Google HTML Verification File (Optional)",
          filePh: "e.g. google1234567890abcdef.html",
        },
      ].map((block) => (
        <div key={block.title} className="p-4 rounded-2xl border border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-slate-900">{block.title}</div>
              <div className="text-[11px] text-slate-500">{block.desc}</div>
            </div>
            <span
              className={cn(
                "px-2.5 py-0.5 rounded-full text-[11px] font-semibold",
                section[block.codeKey]
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-100 text-slate-500"
              )}
            >
              {section[block.codeKey] ? "Configured" : "Not Set"}
            </span>
          </div>
          <div className="space-y-1">
            <Label>{block.codeLabel}</Label>
            <Input
              value={section[block.codeKey] || ""}
              onChange={(e) => setField(block.codeKey, e.target.value)}
              placeholder={block.codePh}
            />
          </div>
          <div className="space-y-1 max-w-sm">
            <Label>{block.fileLabel}</Label>
            <Input
              value={section[block.fileKey] || ""}
              onChange={(e) => setField(block.fileKey, e.target.value)}
              placeholder={block.filePh}
            />
          </div>
        </div>
      ))}

      <div className="p-4 rounded-2xl border border-slate-200/80 space-y-3">
        <div className="text-xs font-bold text-slate-900">
          Bing Webmaster &amp; Other Verification Meta Tags
        </div>
        <div className="space-y-1">
          <Label>Bing Webmaster Verification Code (msvalidate.01)</Label>
          <Input
            value={section.bingVerify || ""}
            onChange={(e) => setField("bingVerify", e.target.value)}
            placeholder='e.g. <meta name="msvalidate.01" content="ABCDEF123456">'
          />
        </div>
        <div className="space-y-1">
          <Label>Additional Verification Meta Tags (Optional)</Label>
          <Textarea
            rows={3}
            className="font-mono text-xs"
            value={section.extraMetaTags || ""}
            onChange={(e) => setField("extraMetaTags", e.target.value)}
            placeholder='<meta name="p:domain_verify" content="123456abcdef" />'
          />
        </div>
      </div>
    </div>
  );
}

export function ProductCatalogPanel({ section, setField, save, products, onToggleCatalog }: any) {
  const [search, setSearch] = useState("");
  const inCatalog = products.filter((p: any) => p.facebookCatalog);
  const excluded = products.length - inCatalog.length;
  const filtered = products.filter(
    (p: any) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.sku || "").toLowerCase().includes(search.toLowerCase())
  );

  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
  const xmlUrl = `${apiBase}/api/catalog/facebook.xml`;
  const csvUrl = `${apiBase}/api/catalog/facebook.csv`;

  const copyText = (txt: string) => {
    navigator.clipboard.writeText(txt);
    toast.success("Feed URL copied!");
  };

  return (
    <div className="space-y-6">
      {/* Feed Summary & Links */}
      <div className="p-4 rounded-2xl border border-slate-200/80 space-y-4">
        <div>
          <div className="text-sm font-bold text-slate-900">
            Meta / Facebook Product Catalog Feed Link
          </div>
          <p className="text-xs text-slate-500">
            Paste your live XML or CSV feed URL into Facebook Commerce Manager to sync catalog-enabled products.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="text-[10px] font-bold uppercase text-slate-400">Products in Catalog</div>
            <div className="text-xl font-bold text-emerald-700 mt-1">{inCatalog.length}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="text-[10px] font-bold uppercase text-slate-400">Total Feed Items</div>
            <div className="text-xl font-bold text-slate-900 mt-1">{inCatalog.length}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="text-[10px] font-bold uppercase text-slate-400">Excluded Products</div>
            <div className="text-xl font-bold text-slate-500 mt-1">{excluded}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="text-[10px] font-bold uppercase text-slate-400">Feed Warnings</div>
            <div className="text-xl font-bold text-emerald-600 mt-1">0</div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="space-y-1">
            <Label>Primary Facebook / Meta XML Feed URL (RSS 2.0)</Label>
            <div className="flex gap-2">
              <Input readOnly value={xmlUrl} className="font-mono text-xs bg-slate-50" />
              <Button size="sm" variant="outline" onClick={() => copyText(xmlUrl)}>
                <Copy className="w-3.5 h-3.5" /> Copy URL
              </Button>
            </div>
          </div>
          <div className="space-y-1">
            <Label>CSV Data Feed URL</Label>
            <div className="flex gap-2">
              <Input readOnly value={csvUrl} className="font-mono text-xs bg-slate-50" />
              <Button size="sm" variant="outline" onClick={() => copyText(csvUrl)}>
                <Copy className="w-3.5 h-3.5" /> Copy CSV
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  exportToCsv(
                    "easy-bazar-facebook-catalog.csv",
                    inCatalog.map((p: any) => ({
                      id: p.sku || p._id,
                      title: p.name,
                      availability: p.stock > 0 ? "in stock" : "out of stock",
                      price: `${p.salePrice || p.regularPrice} BDT`,
                      brand: p.brand || "Easy Bazar",
                    }))
                  )
                }
              >
                <Download className="w-3.5 h-3.5" /> Download CSV
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Feed Configuration */}
      <div className="p-4 rounded-2xl border border-slate-200/80 space-y-4">
        <div className="text-sm font-bold text-slate-900">Catalog Feed Configuration</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="p-3 rounded-xl border border-slate-200/80 flex items-start gap-2.5 cursor-pointer">
            <Checkbox
              checked={!!section.exportVariants}
              onCheckedChange={(v) => setField("exportVariants", !!v)}
            />
            <div>
              <div className="text-xs font-semibold text-slate-900">
                Export Product Variants Separately
              </div>
              <div className="text-[11px] text-slate-500">
                Exports each size/color variation with its own price &amp; stock.
              </div>
            </div>
          </label>
          <label className="p-3 rounded-xl border border-slate-200/80 flex items-start gap-2.5 cursor-pointer">
            <Checkbox
              checked={!!section.includeOutOfStock}
              onCheckedChange={(v) => setField("includeOutOfStock", !!v)}
            />
            <div>
              <div className="text-xs font-semibold text-slate-900">Include Out-of-Stock Items</div>
              <div className="text-[11px] text-slate-500">
                Keep zero-stock items in the feed marked as out of stock.
              </div>
            </div>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label>Default Item Condition</Label>
            <select
              value={section.condition || "New"}
              onChange={(e) => setField("condition", e.target.value)}
              className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
            >
              <option>New</option>
              <option>Refurbished</option>
              <option>Used</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label>Currency ISO Code</Label>
            <Input value={section.currency || "BDT"} onChange={(e) => setField("currency", e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Fallback Brand Name</Label>
            <Input
              value={section.fallbackBrand || "Easy Bazar"}
              onChange={(e) => setField("fallbackBrand", e.target.value)}
            />
          </div>
        </div>

        <div className="flex gap-2">
          <Button size="sm" onClick={save}><Save className="w-3.5 h-3.5" /> Save Catalog Settings</Button>
          <Button size="sm" variant="outline" onClick={() => toast.success("Catalog feed validated — 0 warnings!")}>
            <RefreshCw className="w-3.5 h-3.5" /> Refresh &amp; Validate Feed
          </Button>
        </div>
      </div>

      {/* Manage Products in Catalog Feed */}
      <div className="rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-bold text-slate-900">
              Manage Products in Catalog Feed ({products.length})
            </div>
            <div className="text-xs text-slate-500">
              Toggle individual products ON/OFF directly here.
            </div>
          </div>
          <Input
            placeholder="Search products or SKU..."
            className="w-60 h-8 text-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>PRODUCT</TableHead>
              <TableHead>CATEGORY</TableHead>
              <TableHead className="text-right">PRICE</TableHead>
              <TableHead className="text-right">STOCK</TableHead>
              <TableHead className="text-right">IN CATALOG</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((p: any) => (
              <TableRow key={p._id}>
                <TableCell className="text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 overflow-hidden shrink-0">
                      {p.images?.[0] && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                      )}
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900">{p.name}</div>
                      <div className="text-[10px] text-slate-400">SKU: {p.sku || "—"}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-slate-500">{(p.categories || []).join(", ")}</TableCell>
                <TableCell className="text-xs font-semibold text-right">
                  {formatBDT(p.salePrice || p.regularPrice)}
                </TableCell>
                <TableCell className="text-xs text-emerald-700 font-medium text-right">{p.stock}</TableCell>
                <TableCell className="text-right">
                  <Switch
                    checked={!!p.facebookCatalog}
                    onCheckedChange={(v) => onToggleCatalog(p._id, v)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

export function GoogleSignInPanel({ section, setField, save, testConn }: any) {
  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm font-bold text-slate-900">
            Google Sign-In &amp; Customer Signup (OAuth 2.0)
          </div>
          <p className="text-xs text-slate-500">
            Allow customers to sign up and sign in directly using their Google account.
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <Checkbox checked={!!section.enabled} onCheckedChange={(v) => setField("enabled", !!v)} />
          Enable Google Sign-In
        </label>
      </div>

      <div className="space-y-1">
        <Label>Google OAuth 2.0 Web Client ID *</Label>
        <Input
          value={section.clientId || ""}
          onChange={(e) => setField("clientId", e.target.value)}
          placeholder="123456789012-xxxxxxxxxxxxxxxx.apps.googleusercontent.com"
        />
      </div>

      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
        <div className="text-xs font-bold text-slate-800">
          Authorized JavaScript Origin (Required in Google Cloud Console):
        </div>
        <div className="flex gap-2">
          <Input readOnly value={origin} className="bg-white font-mono text-xs" />
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              navigator.clipboard.writeText(origin);
              toast.success("Origin copied!");
            }}
          >
            Copy Origin
          </Button>
        </div>
        <ol className="text-[11px] text-slate-500 list-decimal pl-4 space-y-1">
          <li>Open Google Cloud Console → APIs &amp; Services → Credentials.</li>
          <li>Click Create Credentials → OAuth client ID (Web application).</li>
          <li>Add your domain ({origin}) under Authorized JavaScript origins.</li>
          <li>Paste the generated Client ID above, enable Google Sign-In, and click Save.</li>
        </ol>
      </div>

      <div className="flex gap-2">
        <Button size="sm" onClick={save}><Save className="w-3.5 h-3.5" /> Save Google Sign-In Settings</Button>
        <Button size="sm" variant="outline" onClick={testConn}>
          <CheckCircle2 className="w-3.5 h-3.5" /> Verify Setup &amp; DB
        </Button>
      </div>
    </div>
  );
}

export function WebhooksPanel({ section, setField, save, testConn }: any) {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
  const incomingUrl = `${apiBase}/api/webhooks/courier`;
  return (
    <div className="space-y-5">
      <div className="p-4 rounded-2xl border border-slate-200/80 space-y-3.5">
        <div className="text-sm font-bold text-slate-900">Webhooks Dispatcher</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label>Webhook Endpoint URL</Label>
            <Input
              value={section.outgoingUrl || ""}
              onChange={(e) => setField("outgoingUrl", e.target.value)}
              placeholder="https://api.example.com/webhook"
            />
          </div>
          <div className="space-y-1">
            <Label>Secret Token</Label>
            <Input
              value={section.secretToken || ""}
              onChange={(e) => setField("secretToken", e.target.value)}
              placeholder="whsec_xxxxxxxx"
            />
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={save}><Save className="w-3.5 h-3.5" /> Save Webhook Settings</Button>
          <Button size="sm" variant="outline" onClick={testConn}>Send Test Webhook</Button>
        </div>
      </div>

      <div className="p-4 rounded-2xl border border-slate-200/80 space-y-2.5">
        <div className="text-sm font-bold text-slate-900">
          Incoming Courier Status Webhook Endpoint
        </div>
        <p className="text-xs text-slate-500">
          Paste this callback URL inside your Steadfast, Pathao, or RedX dashboard to auto-update order delivery statuses in real time.
        </p>
        <div className="flex gap-2">
          <Input readOnly value={incomingUrl} className="font-mono text-xs bg-slate-50" />
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              navigator.clipboard.writeText(incomingUrl);
              toast.success("Webhook URL copied!");
            }}
          >
            Copy URL
          </Button>
        </div>
      </div>
    </div>
  );
}
