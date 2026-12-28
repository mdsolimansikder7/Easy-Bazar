"use client";

import React, { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Award, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import {
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/kit";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const EMPTY_FORM = {
  name: "",
  slug: "",
  description: "",
  logo: "",
  active: true,
  showInHomeSlider: true,
};

export default function BrandsPage() {
  const [brands, setBrands] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("All");
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<any>(EMPTY_FORM);

  const load = (search = q, st = status) => {
    const params = new URLSearchParams({ q: search, status: st });
    apiFetch(`/api/catalog/brands?${params.toString()}`).then((d) => setBrands(d.brands || []));
  };

  useEffect(() => {
    load();
  }, [status]);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const openEdit = (b: any) => {
    setEditingId(b._id);
    setForm({
      name: b.name || "",
      slug: b.slug || "",
      description: b.description || "",
      logo: b.logo || "",
      active: !!b.active,
      showInHomeSlider: !!b.showInHomeSlider,
    });
    setOpen(true);
  };

  const saveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await apiFetch(`/api/catalog/brands/${editingId}`, {
        method: "PUT",
        body: JSON.stringify(form),
      });
      toast.success("Brand updated");
    } else {
      await apiFetch("/api/catalog/brands", {
        method: "POST",
        body: JSON.stringify(form),
      });
      toast.success("Brand created");
    }
    setOpen(false);
    load();
  };

  const toggleField = async (id: string, field: string, value: boolean) => {
    await apiFetch(`/api/catalog/brands/${id}`, {
      method: "PUT",
      body: JSON.stringify({ [field]: value }),
    });
    load();
  };

  const moveOrder = async (idx: number, dir: -1 | 1) => {
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= brands.length) return;
    const a = brands[idx];
    const b = brands[swapIdx];
    await Promise.all([
      apiFetch(`/api/catalog/brands/${a._id}`, {
        method: "PUT",
        body: JSON.stringify({ sortOrder: swapIdx }),
      }),
      apiFetch(`/api/catalog/brands/${b._id}`, {
        method: "PUT",
        body: JSON.stringify({ sortOrder: idx }),
      }),
    ]);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this brand?")) return;
    await apiFetch(`/api/catalog/brands/${id}`, { method: "DELETE" });
    toast.success("Brand deleted");
    load();
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-5 space-y-4">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">All Brands</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {brands.length} brands • Manage brand logos & home slider visibility
              </p>
            </div>
            <Button size="sm" onClick={openNew}>
              <Plus className="w-3.5 h-3.5" /> New brand
            </Button>
          </div>

          {/* Search & Status Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                placeholder="Search name or slug..."
                className="pl-9 h-9 text-xs"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && load(q, status)}
              />
            </div>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white focus:outline-none focus:border-indigo-500"
            >
              <option value="All">All statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
            <Button size="sm" variant="outline" className="h-9 px-4" onClick={() => load(q, status)}>
              Filter
            </Button>
          </div>

          {/* Brands Table */}
          <div className="overflow-x-auto -mx-5 border-t border-slate-100">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>BRAND</TableHead>
                  <TableHead className="text-right">PRODUCTS</TableHead>
                  <TableHead>HOME SLIDER</TableHead>
                  <TableHead>STATUS</TableHead>
                  <TableHead className="text-right">ACTIONS</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {brands.map((b, idx) => (
                  <TableRow
                    key={b._id}
                    onClick={() => openEdit(b)}
                    className="cursor-pointer"
                  >
                    <TableCell>
                      <div className="flex items-center gap-3 group">
                        <div className="w-11 h-11 rounded-xl bg-white border border-slate-200/90 shadow-2xs overflow-hidden flex items-center justify-center shrink-0 p-1">
                          {b.logo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={b.logo}
                              alt={b.name}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="w-full h-full rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs">
                              {b.name
                                ?.split(" ")
                                .map((w: string) => w[0])
                                .join("")
                                .slice(0, 2)
                                .toUpperCase() || <Award className="w-4 h-4" />}
                            </span>
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                            {b.name}
                          </div>
                          <div className="text-[11px] text-slate-400">/{b.slug}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-right">
                      {b.productCount ?? 0}
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => toggleField(b._id, "showInHomeSlider", !b.showInHomeSlider)}
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer",
                          b.showInHomeSlider
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100"
                            : "bg-slate-100 text-slate-500 border-slate-200/80 hover:bg-slate-200"
                        )}
                      >
                        {b.showInHomeSlider ? "Shown" : "Hidden"}
                      </button>
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => toggleField(b._id, "active", !b.active)}
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer",
                          b.active
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100"
                            : "bg-slate-100 text-slate-500 border-slate-200/80 hover:bg-slate-200"
                        )}
                      >
                        {b.active ? "Active" : "Inactive"}
                      </button>
                    </TableCell>
                    <TableCell
                      className="text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveOrder(idx, -1)}
                          className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-500 inline-flex items-center justify-center cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveOrder(idx, 1)}
                          className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-500 inline-flex items-center justify-center cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(b)}
                          className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-indigo-50 text-indigo-600 inline-flex items-center justify-center cursor-pointer"
                          title="Edit brand"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(b._id)}
                          className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-rose-50 text-rose-600 inline-flex items-center justify-center cursor-pointer"
                          title="Delete brand"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Create / Edit Brand Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Brand" : "New Brand"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveBrand} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Brand Name *</Label>
                <Input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Slug</Label>
                <Input
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="auto-generated"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Description</Label>
              <Input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <ImageUploadField
              label="Brand Logo (Link or ImgBB Upload)"
              value={form.logo}
              onChange={(url) => setForm({ ...form, logo: url })}
              helperText="Square transparent PNG/SVG logo recommended"
            />

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <span className="text-xs font-medium text-slate-700">Home Slider</span>
                <Switch
                  checked={!!form.showInHomeSlider}
                  onCheckedChange={(v) => setForm({ ...form, showInHomeSlider: v })}
                />
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <span className="text-xs font-medium text-slate-700">Active</span>
                <Switch
                  checked={!!form.active}
                  onCheckedChange={(v) => setForm({ ...form, active: v })}
                />
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full">
              {editingId ? "Update Brand" : "Save Brand"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
