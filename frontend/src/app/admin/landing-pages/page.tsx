"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Eye, Pencil, Plus, Trash2, Truck } from "lucide-react";
import { apiFetch, formatBDT, formatDate } from "@/lib/api";
import { KpiCard } from "@/components/admin/KpiCard";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import {
  Button,
  Card,
  Checkbox,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/kit";
import { toast } from "sonner";

const EMPTY_FORM = {
  title: "",
  slug: "",
  linkedProductName: "",
  heroPillBadge: "Limited Offer",
  headlinePart1: "",
  heroImage: "",
  regularPrice: 0,
  offerPrice: 0,
  discountPillText: "",
  ctaText: "Order Now — Cash on Delivery",
  freeDelivery: true,
  videoUrl: "",
  accentColor: "#4F46E5",
  status: "Published",
};

export default function LandingPagesPage() {
  const [data, setData] = useState<any>({
    pages: [],
    kpis: { totalPages: 0, totalViews: 0, totalOrders: 0, conversionRate: 0 },
  });
  const [products, setProducts] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewing, setViewing] = useState<any>(null);
  const [form, setForm] = useState<any>(EMPTY_FORM);

  const load = () => apiFetch("/api/content/landing-pages").then(setData);
  useEffect(() => {
    load();
    apiFetch("/api/catalog/products").then((d) => setProducts(d.products || []));
  }, []);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const openEdit = (p: any) => {
    setEditingId(p._id);
    setForm({ ...EMPTY_FORM, ...p });
    setOpen(true);
  };

  const saveLanding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await apiFetch(`/api/content/landing-pages/${editingId}`, {
        method: "PUT",
        body: JSON.stringify(form),
      });
      toast.success("Landing page updated");
    } else {
      await apiFetch("/api/content/landing-pages", {
        method: "POST",
        body: JSON.stringify(form),
      });
      toast.success("Landing page funnel created");
    }
    setOpen(false);
    load();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <KpiCard label="Landing Pages" value={data.kpis.totalPages} />
        <KpiCard label="Views" value={data.kpis.totalViews.toLocaleString()} tone="blue" />
        <KpiCard label="Orders" value={data.kpis.totalOrders} tone="emerald" />
        <KpiCard label="Conversion" value={`${data.kpis.conversionRate}%`} tone="blue" />
      </div>

      <div className="flex justify-end">
        <Button size="sm" onClick={openNew}>
          <Plus className="w-3.5 h-3.5" /> Create Landing Page
        </Button>
      </div>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>PRODUCT / FUNNEL</TableHead>
              <TableHead>SLUG / URL</TableHead>
              <TableHead>CREATED</TableHead>
              <TableHead>PERFORMANCE</TableHead>
              <TableHead>STATUS</TableHead>
              <TableHead className="text-right">ACTIONS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.pages.map((p: any) => {
              const cvr = p.views > 0 ? ((p.ordersCount / p.views) * 100).toFixed(1) : "0.0";
              return (
                <TableRow
                  key={p._id}
                  onClick={() => openEdit(p)}
                  className="cursor-pointer"
                >
                  <TableCell className="text-xs">
                    <div className="font-semibold text-slate-900">{p.title}</div>
                    <div className="text-[11px] text-slate-400">{p.linkedProductName}</div>
                  </TableCell>
                  <TableCell className="text-xs text-indigo-600 font-medium">
                    /offer/{p.slug}
                  </TableCell>
                  <TableCell className="text-[11px] text-slate-500">
                    {formatDate(p.createdAt)}
                  </TableCell>
                  <TableCell className="text-xs">
                    {p.views} views • {p.ordersCount} orders ({cvr}%)
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={p.status} />
                  </TableCell>
                  <TableCell
                    className="text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setViewing(p)}
                        className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-600 inline-flex items-center justify-center cursor-pointer"
                        title="Preview landing page"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-indigo-50 text-indigo-600 inline-flex items-center justify-center cursor-pointer"
                        title="Edit landing page"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/content/landing-pages/${p._id}`, {
                            method: "DELETE",
                          });
                          toast.success("Landing page deleted");
                          load();
                        }}
                        className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-rose-50 text-rose-600 inline-flex items-center justify-center cursor-pointer"
                        title="Delete landing page"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      {/* Landing Page Preview Modal */}
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Landing Page Preview</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
                <div
                  className="px-4 py-2 text-center text-xs font-semibold text-white"
                  style={{ backgroundColor: viewing.accentColor || "#4F46E5" }}
                >
                  {viewing.heroPillBadge || "Special Offer — Easy Bazar"}
                </div>
                <div className="p-6 text-center space-y-3 bg-white">
                  <h2 className="text-xl font-bold text-slate-900">{viewing.title}</h2>
                  {viewing.headlinePart1 && (
                    <p className="text-sm text-slate-600">
                      {[viewing.headlinePart1, viewing.headlinePart2, viewing.headlinePart3]
                        .filter(Boolean)
                        .join(" ")}
                    </p>
                  )}
                  {viewing.heroImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={viewing.heroImage}
                      alt={viewing.title}
                      className="mx-auto max-h-56 rounded-xl object-contain border border-slate-100"
                    />
                  )}
                  <div className="flex items-center justify-center gap-3 pt-1">
                    {viewing.regularPrice > 0 && (
                      <span className="text-sm line-through text-slate-400">
                        {formatBDT(viewing.regularPrice)}
                      </span>
                    )}
                    <span className="text-2xl font-bold text-indigo-600">
                      {formatBDT(viewing.offerPrice || viewing.regularPrice)}
                    </span>
                    {viewing.discountPillText && (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                        {viewing.discountPillText}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-center gap-4 text-xs text-slate-600 pt-1">
                    {viewing.freeDelivery && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                        <Truck className="w-3.5 h-3.5" /> Free Delivery
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" /> Cash on Delivery
                    </span>
                  </div>
                  <div className="pt-2">
                    <span
                      className="inline-flex items-center justify-center px-6 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm"
                      style={{ backgroundColor: viewing.accentColor || "#4F46E5" }}
                    >
                      {viewing.ctaText || "Order Now"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>URL: /offer/{viewing.slug}</span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const item = viewing;
                    setViewing(null);
                    openEdit(item);
                  }}
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit Funnel
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create / Edit Landing Page Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Landing Page Funnel" : "Offer Funnel Builder"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={saveLanding} className="space-y-3.5">
            <div className="space-y-1">
              <Label>Linked Store Product</Label>
              <select
                value={form.linkedProductName}
                onChange={(e) => {
                  const p = products.find((x) => x.name === e.target.value);
                  setForm({
                    ...form,
                    linkedProductName: e.target.value,
                    title: p ? `${p.name} — Offer` : form.title,
                    heroImage: p?.images?.[0] || form.heroImage,
                    regularPrice: p?.regularPrice || form.regularPrice,
                    offerPrice: p?.salePrice || p?.regularPrice || form.offerPrice,
                  });
                }}
                className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
              >
                <option value="">Select product to auto-fill...</option>
                {products.map((p) => (
                  <option key={p._id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Landing Page Title *</Label>
                <Input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>URL Slug</Label>
                <Input
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                />
              </div>
            </div>
            <ImageUploadField
              label="Primary Hero Image (Link or ImgBB Upload)"
              value={form.heroImage || ""}
              onChange={(url) => setForm({ ...form, heroImage: url })}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Regular Price (৳)</Label>
                <Input
                  type="number"
                  value={form.regularPrice}
                  onChange={(e) => setForm({ ...form, regularPrice: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1">
                <Label>Offer Price (৳)</Label>
                <Input
                  type="number"
                  value={form.offerPrice}
                  onChange={(e) => setForm({ ...form, offerPrice: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>CTA Button Text</Label>
                <Input
                  value={form.ctaText}
                  onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
                >
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                </select>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <Checkbox
                checked={!!form.freeDelivery}
                onCheckedChange={(v) => setForm({ ...form, freeDelivery: !!v })}
              />
              Enable Free Delivery on this funnel
            </label>
            <Button type="submit" size="lg" className="w-full">
              {editingId ? "Update Funnel" : "Save & Publish Funnel"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
