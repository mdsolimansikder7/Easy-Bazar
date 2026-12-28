"use client";

import { Card, CardContent, Button, Input, Label, Textarea, Switch, Checkbox, Dialog, DialogContent, DialogHeader, DialogTitle, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { Pencil, Plus, Star, Trash2 } from "lucide-react";
import { apiFetch, formatBDT } from "@/lib/api";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const EMPTY_PRODUCT = {
  name: "",
  slug: "",
  brand: "",
  sku: "",
  categories: [] as string[],
  shortDescription: "",
  description: "",
  regularPrice: 0,
  salePrice: 0,
  costPrice: 0,
  stock: 10,
  unit: "pcs",
  weight: "",
  origin: "Bangladesh",
  badgeText: "",
  active: true,
  topSelling: false,
  justForYou: false,
  flashSale: false,
  facebookCatalog: true,
  freeShipping: false,
  callForPrice: false,
  preOrder: false,
  metaTitle: "",
  metaDescription: "",
  images: [] as string[],
};

export default function ProductsPage() {
  const [data, setData] = useState<any>({ products: [], totalCount: 0, topSellingCount: 0 });
  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [status, setStatus] = useState("All");
  const [category, setCategory] = useState("All");
  const [brand, setBrand] = useState("All");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<any>(EMPTY_PRODUCT);

  const load = (st = status) => {
    const params = new URLSearchParams({ status: st, category, brand, q });
    apiFetch(`/api/catalog/products?${params.toString()}`).then(setData);
  };

  useEffect(() => {
    load(status);
    apiFetch("/api/catalog/categories").then((d) => setCategories(d.categories || []));
    apiFetch("/api/catalog/brands").then((d) => setBrands(d.brands || []));
  }, [status]);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_PRODUCT);
    setOpen(true);
  };

  const openEdit = (p: any) => {
    setEditingId(p._id);
    setForm({ ...EMPTY_PRODUCT, ...p });
    setOpen(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await apiFetch(`/api/catalog/products/${editingId}`, {
        method: "PUT",
        body: JSON.stringify(form),
      });
      toast.success("Product updated");
    } else {
      await apiFetch("/api/catalog/products", {
        method: "POST",
        body: JSON.stringify(form),
      });
      toast.success("Product created");
    }
    setOpen(false);
    load(status);
  };

  const toggleField = async (id: string, field: string, value: boolean) => {
    await apiFetch(`/api/catalog/products/${id}`, {
      method: "PUT",
      body: JSON.stringify({ [field]: value }),
    });
    load(status);
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this product?")) return;
    await apiFetch(`/api/catalog/products/${id}`, { method: "DELETE" });
    toast.success("Product deleted");
    load(status);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatus("All")}
            className={cn(
              "px-3 py-1.5 rounded-md text-xs font-medium border",
              status === "All"
                ? "bg-indigo-600 text-white border-indigo-600"
                : "bg-white text-slate-600 border-slate-200"
            )}
          >
            All Products ({data.totalCount})
          </button>
          <button
            type="button"
            onClick={() => setStatus("TopSelling")}
            className={cn(
              "px-3 py-1.5 rounded-md text-xs font-medium border inline-flex items-center gap-1",
              status === "TopSelling"
                ? "bg-indigo-600 text-white border-indigo-600"
                : "bg-white text-slate-600 border-slate-200"
            )}
          >
            <Star className="w-3.5 h-3.5" /> Top Selling ({data.topSellingCount})
          </button>
        </div>

        <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white" onClick={openNew}>
          <Plus className="w-3.5 h-3.5 mr-1.5" /> New product
        </Button>
      </div>

      <Card className="">
        <CardContent className="p-3.5 flex flex-wrap items-center gap-2">
          <Input
            placeholder="Search name, slug or SKU..."
            className="h-8 text-xs w-60"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load(status)}
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-8 rounded-md border border-slate-200 px-2.5 text-xs bg-white"
          >
            <option value="All">All categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className="h-8 rounded-md border border-slate-200 px-2.5 text-xs bg-white"
          >
            <option value="All">All brands</option>
            {brands.map((b) => (
              <option key={b._id} value={b.name}>
                {b.name}
              </option>
            ))}
          </select>
          <Button size="sm" variant="secondary" className="h-8 text-xs" onClick={() => load(status)}>
            Filter
          </Button>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead className="text-[11px]">PRODUCT</TableHead>
                <TableHead className="text-[11px]">CATEGORY</TableHead>
                <TableHead className="text-[11px] text-right">PRICE</TableHead>
                <TableHead className="text-[11px] text-right">MARGIN</TableHead>
                <TableHead className="text-[11px] text-right">DISCOUNT</TableHead>
                <TableHead className="text-[11px] text-right">STOCK</TableHead>
                <TableHead className="text-[11px]">STATUS</TableHead>
                <TableHead className="text-[11px]">CATALOG</TableHead>
                <TableHead className="text-[11px] text-right">ACTIONS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.products.map((p: any) => {
                const sell = p.salePrice || p.regularPrice || 0;
                const margin = p.costPrice ? Math.round(((sell - p.costPrice) / sell) * 100) : 0;
                const discount =
                  p.salePrice && p.regularPrice > p.salePrice
                    ? Math.round(((p.regularPrice - p.salePrice) / p.regularPrice) * 100)
                    : 0;
                return (
                  <TableRow
                    key={p._id}
                    onClick={() => openEdit(p)}
                    className="cursor-pointer"
                  >
                    <TableCell className="text-xs">
                      <div className="flex items-center gap-3 group">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200/70 overflow-hidden flex items-center justify-center shrink-0">
                          {p.images?.[0] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={p.images[0]}
                              alt={p.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-[10px] font-bold text-slate-400">IMG</span>
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                            {p.name}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {p.slug} {p.sku ? `• ${p.sku}` : ""}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">
                      {(p.categories || []).join(", ") || "—"}
                    </TableCell>
                    <TableCell className="text-xs text-right whitespace-nowrap">
                      <div className="font-semibold">{formatBDT(sell)}</div>
                      {p.salePrice && p.salePrice < p.regularPrice && (
                        <div className="text-[10px] line-through text-slate-400">
                          {formatBDT(p.regularPrice)}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-right text-emerald-700 font-medium">
                      {margin}%
                    </TableCell>
                    <TableCell className="text-xs text-right">
                      {discount > 0 ? `-${discount}%` : "—"}
                    </TableCell>
                    <TableCell className="text-xs text-right font-medium">{p.stock}</TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Switch
                        checked={!!p.active}
                        onCheckedChange={(v) => toggleField(p._id, "active", v)}
                      />
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Switch
                        checked={!!p.facebookCatalog}
                        onCheckedChange={(v) => toggleField(p._id, "facebookCatalog", v)}
                      />
                    </TableCell>
                    <TableCell
                      className="text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="p-1.5 rounded hover:bg-slate-100 text-slate-600 cursor-pointer"
                        title="Edit product"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(p._id)}
                        className="p-1.5 rounded hover:bg-red-50 text-red-600 cursor-pointer"
                        title="Delete product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Product Create/Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Product" : "New Product"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveProduct} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Name *</Label>
                <Input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Slug</Label>
                <Input
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="auto-generated"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Brand</Label>
                <select
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  className="w-full h-9 rounded-md border border-slate-200 px-2 text-xs bg-white"
                >
                  <option value="">None</option>
                  {brands.map((b) => (
                    <option key={b._id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">SKU</Label>
                <Input
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Categories</Label>
              <div className="flex flex-wrap gap-2 p-2.5 rounded-md border border-slate-200 bg-slate-50/50">
                {categories.map((c) => {
                  const checked = (form.categories || []).includes(c.name);
                  return (
                    <label
                      key={c._id}
                      className="flex items-center gap-1.5 text-xs cursor-pointer"
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(v) =>
                          setForm({
                            ...form,
                            categories: v
                              ? [...(form.categories || []), c.name]
                              : (form.categories || []).filter((x: string) => x !== c.name),
                          })
                        }
                      />
                      {c.name}
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Regular Price *</Label>
                <Input
                  type="number"
                  required
                  value={form.regularPrice}
                  onChange={(e) => setForm({ ...form, regularPrice: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Sale Price</Label>
                <Input
                  type="number"
                  value={form.salePrice || ""}
                  onChange={(e) =>
                    setForm({ ...form, salePrice: e.target.value ? Number(e.target.value) : null })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Cost Price</Label>
                <Input
                  type="number"
                  value={form.costPrice}
                  onChange={(e) => setForm({ ...form, costPrice: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Stock</Label>
                <Input
                  type="number"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Short description</Label>
              <Textarea
                rows={2}
                value={form.shortDescription}
                onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
              />
            </div>

            <ImageUploadField
              label="Primary Product Image (Link or ImgBB Upload)"
              value={(form.images || [])[0] || ""}
              onChange={(url) =>
                setForm({
                  ...form,
                  images: url ? [url, ...(form.images || []).slice(1)] : (form.images || []).slice(1),
                })
              }
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {[
                { k: "active", label: "Active" },
                { k: "topSelling", label: "Top selling" },
                { k: "justForYou", label: "Just for you" },
                { k: "flashSale", label: "Flash sale" },
                { k: "facebookCatalog", label: "FB Catalog" },
                { k: "freeShipping", label: "Free Shipping" },
                { k: "callForPrice", label: "Call for Price" },
                { k: "preOrder", label: "Pre-Order" },
              ].map((f) => (
                <label key={f.k} className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <Checkbox
                    checked={!!form[f.k]}
                    onCheckedChange={(v) => setForm({ ...form, [f.k]: !!v })}
                  />
                  {f.label}
                </label>
              ))}
            </div>

            <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white">
              {editingId ? "Update Product" : "Create Product"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
