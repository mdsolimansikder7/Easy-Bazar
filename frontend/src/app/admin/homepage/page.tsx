"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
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

const SECTION_LINKS: Record<string, { label: string; href: string }> = {
  hero: { label: "Manage Hero Slider", href: "/admin/hero-slider" },
  hero_badges: { label: "Manage Hero Badges", href: "/admin/hero-badges" },
  feature_strip: { label: "Manage Features", href: "/admin/features" },
  featured_categories: { label: "Manage Categories", href: "/admin/categories" },
  top_selling: { label: "Manage Products", href: "/admin/products" },
  brand_slider: { label: "Manage Brands", href: "/admin/brands" },
  wide_banner: { label: "Manage Wide Banners", href: "/admin/hero-slider" },
  combo_products: { label: "Manage Combo Products", href: "/admin/combo-products" },
  just_for_you: { label: "Manage Products", href: "/admin/products" },
  customer_reviews: { label: "Manage Reviews", href: "/admin/reviews" },
};

const EMPTY_ROW = {
  title: "",
  categoryName: "",
  productsCount: 8,
  slug: "",
  placement: "Before Wide Banner",
  enabled: true,
};

export default function HomepageManagerPage() {
  const [sections, setSections] = useState<any[]>([]);
  const [rows, setRows] = useState<any[]>([]);
  const [comboCarousel, setComboCarousel] = useState({
    title: "Combo Offers",
    placement: "Before Wide Banner",
  });

  // Edit Section modal state
  const [editingSection, setEditingSection] = useState<any>(null);

  // Add / Edit Category Row modal state
  const [openRow, setOpenRow] = useState(false);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [rowForm, setRowForm] = useState<any>(EMPTY_ROW);

  const load = () => {
    apiFetch("/api/content/homepage").then((d) => {
      setSections(d.sections || []);
      setRows(d.categoryRows || []);
      if (d.comboCarousel) setComboCarousel(d.comboCarousel);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const moveSection = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= sections.length) return;
    const copy = [...sections];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setSections(copy);
  };

  const saveSections = async (list = sections) => {
    await apiFetch("/api/content/homepage/sections", {
      method: "PUT",
      body: JSON.stringify({ sections: list }),
    });
    toast.success("Homepage sections saved");
  };

  const saveEditedSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSection) return;
    const next = sections.map((s) => (s._id === editingSection._id ? editingSection : s));
    setSections(next);
    await saveSections(next);
    setEditingSection(null);
  };

  const saveCombo = async () => {
    await apiFetch("/api/content/homepage/combo-carousel", {
      method: "PUT",
      body: JSON.stringify(comboCarousel),
    });
    toast.success("Combo carousel placement saved");
  };

  const openNewRow = () => {
    setEditingRowId(null);
    setRowForm(EMPTY_ROW);
    setOpenRow(true);
  };

  const openEditRow = (r: any) => {
    setEditingRowId(r._id);
    setRowForm({
      title: r.title || "",
      categoryName: r.categoryName || "",
      productsCount: r.productsCount ?? 8,
      slug: r.slug || "",
      placement: r.placement || "Before Wide Banner",
      enabled: r.enabled ?? true,
    });
    setOpenRow(true);
  };

  const saveRow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingRowId) {
      await apiFetch(`/api/content/homepage/category-rows/${editingRowId}`, {
        method: "PUT",
        body: JSON.stringify(rowForm),
      });
      toast.success("Category row updated");
    } else {
      await apiFetch("/api/content/homepage/category-rows", {
        method: "POST",
        body: JSON.stringify(rowForm),
      });
      toast.success("Category row added");
    }
    setOpenRow(false);
    load();
  };

  const deleteRow = async (id: string) => {
    await apiFetch(`/api/content/homepage/category-rows/${id}`, { method: "DELETE" });
    toast.success("Category row removed");
    load();
  };

  return (
    <div className="space-y-6">
      {/* Homepage Sections */}
      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold">Homepage Sections (12)</CardTitle>
          <Button size="sm" onClick={() => saveSections()}>
            <Save className="w-3.5 h-3.5" /> Save order
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SECTION</TableHead>
                <TableHead>TITLE</TableHead>
                <TableHead>SHOWS</TableHead>
                <TableHead>STATUS</TableHead>
                <TableHead className="text-right">ACTIONS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sections.map((s, idx) => (
                <TableRow
                  key={s._id}
                  onClick={() => setEditingSection({ ...s })}
                  className="cursor-pointer"
                >
                  <TableCell className="text-xs font-mono text-slate-500">{s.key}</TableCell>
                  <TableCell className="text-xs font-semibold text-slate-900">{s.title}</TableCell>
                  <TableCell className="text-xs text-slate-500">{s.shows}</TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Switch
                      checked={!!s.enabled}
                      onCheckedChange={(v) =>
                        setSections((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, enabled: v } : x))
                        )
                      }
                    />
                  </TableCell>
                  <TableCell
                    className="text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveSection(idx, -1)}
                        className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-500 inline-flex items-center justify-center cursor-pointer"
                        title="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(idx, 1)}
                        className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-500 inline-flex items-center justify-center cursor-pointer"
                        title="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingSection({ ...s })}
                        className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-indigo-50 text-indigo-600 inline-flex items-center justify-center cursor-pointer"
                        title="Edit section"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Combo Carousel Placement */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Combo Carousel Placement</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div className="space-y-1 flex-1 min-w-[200px]">
            <Label>Section Title</Label>
            <Input
              value={comboCarousel.title}
              onChange={(e) => setComboCarousel({ ...comboCarousel, title: e.target.value })}
            />
          </div>
          <div className="space-y-1 w-56">
            <Label>Placement</Label>
            <select
              value={comboCarousel.placement}
              onChange={(e) => setComboCarousel({ ...comboCarousel, placement: e.target.value })}
              className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white focus:outline-none focus:border-indigo-500"
            >
              <option>Before Wide Banner</option>
              <option>After Wide Banner</option>
              <option>Hidden</option>
            </select>
          </div>
          <Button size="sm" variant="outline" className="h-9" onClick={saveCombo}>
            Save
          </Button>
        </CardContent>
      </Card>

      {/* Category Rows */}
      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold">Category Rows</CardTitle>
          <Button size="sm" variant="outline" onClick={openNewRow}>
            <Plus className="w-3.5 h-3.5" /> Add row
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>TITLE</TableHead>
                <TableHead>CATEGORY</TableHead>
                <TableHead>PRODUCTS</TableHead>
                <TableHead>PLACEMENT</TableHead>
                <TableHead className="text-right">ACTIONS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow
                  key={r._id}
                  onClick={() => openEditRow(r)}
                  className="cursor-pointer"
                >
                  <TableCell className="text-xs font-semibold text-slate-900">{r.title}</TableCell>
                  <TableCell className="text-xs">{r.categoryName}</TableCell>
                  <TableCell className="text-xs">{r.productsCount}</TableCell>
                  <TableCell className="text-xs text-slate-500">{r.placement}</TableCell>
                  <TableCell
                    className="text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditRow(r)}
                        className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-indigo-50 text-indigo-600 inline-flex items-center justify-center cursor-pointer"
                        title="Edit row"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteRow(r._id)}
                        className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-rose-50 text-rose-600 inline-flex items-center justify-center cursor-pointer"
                        title="Delete row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Edit Section Modal */}
      <Dialog open={!!editingSection} onOpenChange={(o) => !o && setEditingSection(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Section — {editingSection?.key}</DialogTitle>
          </DialogHeader>
          {editingSection && (
            <form onSubmit={saveEditedSection} className="space-y-3.5">
              <div className="space-y-1">
                <Label>Section Title *</Label>
                <Input
                  required
                  value={editingSection.title || ""}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, title: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Shows / Subtitle</Label>
                <Input
                  value={editingSection.shows || ""}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, shows: e.target.value })
                  }
                />
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <span className="text-xs font-medium text-slate-700">Section Enabled</span>
                <Switch
                  checked={!!editingSection.enabled}
                  onCheckedChange={(v) => setEditingSection({ ...editingSection, enabled: v })}
                />
              </div>

              {SECTION_LINKS[editingSection.key] && (
                <Button type="button" variant="outline" className="w-full" asChild>
                  <Link href={SECTION_LINKS[editingSection.key].href}>
                    <ExternalLink className="w-3.5 h-3.5" />
                    {SECTION_LINKS[editingSection.key].label}
                  </Link>
                </Button>
              )}

              <Button type="submit" size="lg" className="w-full">
                Save Section Changes
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Add / Edit Category Row Modal */}
      <Dialog open={openRow} onOpenChange={setOpenRow}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingRowId ? "Edit Homepage Category Row" : "Add Homepage Category Row"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={saveRow} className="space-y-3.5">
            <div className="space-y-1">
              <Label>Row Title *</Label>
              <Input
                required
                value={rowForm.title}
                onChange={(e) => setRowForm({ ...rowForm, title: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Category Name *</Label>
              <Input
                required
                value={rowForm.categoryName}
                onChange={(e) => setRowForm({ ...rowForm, categoryName: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Products Count</Label>
                <Input
                  type="number"
                  value={rowForm.productsCount}
                  onChange={(e) =>
                    setRowForm({ ...rowForm, productsCount: Number(e.target.value) })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Placement</Label>
                <select
                  value={rowForm.placement}
                  onChange={(e) => setRowForm({ ...rowForm, placement: e.target.value })}
                  className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
                >
                  <option>Before Wide Banner</option>
                  <option>After Wide Banner</option>
                </select>
              </div>
            </div>
            <Button type="submit" size="lg" className="w-full">
              {editingRowId ? "Update Row" : "Add Row"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
