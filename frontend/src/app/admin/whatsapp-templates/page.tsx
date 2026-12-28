"use client";

import React, { useEffect, useRef, useState } from "react";
import { Copy, ExternalLink, Save } from "lucide-react";
import { apiFetch } from "@/lib/api";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Textarea,
} from "@/components/kit";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const FIELD_GROUPS = [
  {
    title: "CUSTOMER",
    fields: [
      { label: "Customer Name", token: "{{customer_name}}" },
      { label: "Mobile Number", token: "{{customer_phone}}" },
      { label: "Email", token: "{{customer_email}}" },
      { label: "Address", token: "{{shipping_address}}" },
      { label: "District", token: "{{district}}" },
    ],
  },
  {
    title: "ORDER",
    fields: [
      { label: "Order ID", token: "{{order_number}}" },
      { label: "Status (EN)", token: "{{order_status_en}}" },
      { label: "Status (BN)", token: "{{order_status_bn}}" },
      { label: "Order Date", token: "{{order_date}}" },
      { label: "Payment Method", token: "{{payment_method}}" },
      { label: "Payment Status", token: "{{payment_status}}" },
      { label: "Coupon Code", token: "{{coupon_code}}" },
      { label: "Customer Note", token: "{{customer_note}}" },
    ],
  },
  {
    title: "PRICING",
    fields: [
      { label: "Total Amount", token: "{{total}}" },
      { label: "Subtotal", token: "{{subtotal}}" },
      { label: "Product Prices", token: "{{product_prices}}" },
      { label: "Delivery Charge", token: "{{delivery_charge}}" },
      { label: "Discount", token: "{{discount}}" },
      { label: "Paid Amount", token: "{{paid_amount}}" },
      { label: "Due Amount", token: "{{due}}" },
    ],
  },
  {
    title: "ITEMS",
    fields: [
      { label: "Item Names", token: "{{item_names}}" },
      { label: "Items List (Detailed)", token: "{{items_list}}" },
      { label: "Total Quantity", token: "{{total_qty}}" },
      { label: "Items Count", token: "{{items_count}}" },
    ],
  },
  {
    title: "COURIER & STORE",
    fields: [
      { label: "Courier Name", token: "{{courier_name}}" },
      { label: "Consignment ID", token: "{{consignment_id}}" },
      { label: "Tracking ID", token: "{{tracking_id}}" },
      { label: "Track Order URL", token: "{{track_url}}" },
      { label: "Store Name", token: "{{store_name}}" },
      { label: "Store Phone", token: "{{store_phone}}" },
    ],
  },
];

const STATUS_BN: Record<string, string> = {
  Pending: "পেন্ডিং",
  Confirmed: "কনফার্মড",
  "On Hold": "অন হোল্ড",
  Shipped: "শিপড",
  Delivered: "ডেলিভার্ড",
  Cancelled: "ক্যানসেল্ড",
  Returned: "রিটার্নড",
  Incomplete: "অসম্পূর্ণ",
};

export default function WhatsappTemplatesPage() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [activeKey, setActiveKey] = useState("Pending");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    apiFetch("/api/content/whatsapp-templates").then((d) => {
      setTemplates(d.templates || []);
    });
  }, []);

  const current = templates.find((t) => t.statusKey === activeKey);

  const updateCurrent = (patch: Record<string, any>) => {
    setTemplates((prev) =>
      prev.map((t) => (t.statusKey === activeKey ? { ...t, ...patch } : t))
    );
  };

  const insertToken = (tok: string) => {
    if (!current) return;
    const el = textareaRef.current;
    const body = current.body || "";
    if (el) {
      const start = el.selectionStart ?? body.length;
      const end = el.selectionEnd ?? body.length;
      const updated = body.slice(0, start) + tok + body.slice(end);
      updateCurrent({ body: updated });
      setTimeout(() => {
        el.focus();
        el.setSelectionRange(start + tok.length, start + tok.length);
      }, 0);
    } else {
      updateCurrent({ body: body + " " + tok });
    }
  };

  const renderPreview = (body = "") => {
    const sample: Record<string, string> = {
      "{{customer_name}}": "Rakib Hasan",
      "{{customer_phone}}": "01712345601",
      "{{customer_email}}": "rakib@mail.com",
      "{{shipping_address}}": "House 12, Road 5, Dhanmondi, Dhaka",
      "{{district}}": "Dhaka",
      "{{order_number}}": "EB1048",
      "{{order_status_en}}": activeKey,
      "{{order_status_bn}}": STATUS_BN[activeKey] || activeKey,
      "{{order_date}}": "27 Dec 2026",
      "{{payment_method}}": "Cash on Delivery",
      "{{payment_status}}": "Unpaid",
      "{{coupon_code}}": "EASY10",
      "{{customer_note}}": "Call before delivery",
      "{{total}}": "1,280",
      "{{subtotal}}": "1,220",
      "{{product_prices}}": "৳850, ৳370",
      "{{delivery_charge}}": "60",
      "{{discount}}": "0",
      "{{paid_amount}}": "0",
      "{{due}}": "1,280",
      "{{item_names}}": "Sundarbans Honey, Deshi Cow Ghee",
      "{{items_list}}": "Sundarbans Honey (500g) × 1 (৳850), Pure Ghee (250g) × 1 (৳370)",
      "{{total_qty}}": "2",
      "{{items_count}}": "2",
      "{{courier_name}}": "Steadfast",
      "{{consignment_id}}": "SF-440101",
      "{{tracking_id}}": "SF-440101",
      "{{track_url}}": "https://easybazar.com/track/EB1048",
      "{{store_name}}": "Easy Bazar",
      "{{store_phone}}": "+880 1711-000000",
    };
    let out = body;
    for (const [k, v] of Object.entries(sample)) {
      out = out.split(k).join(v);
    }
    return out;
  };

  const saveAll = async () => {
    await apiFetch("/api/content/whatsapp-templates", {
      method: "PUT",
      body: JSON.stringify({ templates }),
    });
    toast.success("WhatsApp templates saved");
  };

  const previewText = renderPreview(current?.body || "");

  return (
    <div className="space-y-4">
      {/* Status Tabs + Save */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {templates.map((t) => (
            <button
              key={t.statusKey}
              type="button"
              onClick={() => setActiveKey(t.statusKey)}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer",
                activeKey === t.statusKey
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              )}
            >
              {t.statusKey}
            </button>
          ))}
        </div>
        <Button size="sm" onClick={saveAll}>
          <Save className="w-3.5 h-3.5" /> Save Templates
        </Button>
      </div>

      {current && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Editor & Dynamic Fields */}
          <div className="lg:col-span-7 space-y-4">
            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                  <CardTitle className="text-sm">Message Body (Bangla or English)</CardTitle>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 cursor-pointer">
                    <Checkbox
                      checked={!!current.enabled}
                      onCheckedChange={(v) => updateCurrent({ enabled: !!v })}
                    />
                    Enabled
                  </label>
                </div>
                <span className="text-[11px] text-slate-400 font-medium">
                  {(current.body || "").length} / 4000 chars
                </span>
              </CardHeader>
              <CardContent>
                <textarea
                  ref={textareaRef}
                  rows={8}
                  value={current.body}
                  onChange={(e) => updateCurrent({ body: e.target.value })}
                  className="w-full p-3.5 rounded-xl border border-slate-200 bg-white text-[13px] leading-relaxed text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
                />
              </CardContent>
            </Card>

            {/* Categorized Insert Dynamic Fields */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Insert Dynamic Fields</CardTitle>
                <p className="text-xs text-slate-500">
                  Place your cursor in the message box, then click any field to insert it at that exact spot.
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {FIELD_GROUPS.map((grp) => (
                  <div key={grp.title} className="space-y-1.5">
                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                      {grp.title}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {grp.fields.map((f) => (
                        <button
                          key={f.token}
                          type="button"
                          onClick={() => insertToken(f.token)}
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-200/90 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                        >
                          + {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Right Live Preview & Notes */}
          <div className="lg:col-span-5 space-y-4 sticky top-20">
            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm">Live Preview ({activeKey})</CardTitle>
                <span className="text-[11px] font-medium text-slate-400">Demo Order #EB1048</span>
              </CardHeader>
              <CardContent className="space-y-3.5">
                <div className="p-4 rounded-xl bg-emerald-50/75 border border-emerald-200/80 text-[13px] leading-relaxed text-slate-800 whitespace-pre-wrap">
                  {previewText || "Empty message preview..."}
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      navigator.clipboard.writeText(previewText);
                      toast.success("Preview copied to clipboard");
                    }}
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy Preview
                  </Button>
                  <Button size="sm" variant="outline" className="flex-1" asChild>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(previewText)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Test in WhatsApp
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1.5 text-xs text-slate-500 list-disc pl-4 leading-relaxed">
                  <li>Each order row uses the template matching its current status.</li>
                  <li>Inside Order Details, changing the status dropdown updates the WhatsApp link immediately.</li>
                  <li>Both Bangla and English text are fully supported with Hind Siliguri &amp; Plus Jakarta Sans fonts.</li>
                  <li>Live orders always substitute real customer, item, pricing, and courier values.</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
