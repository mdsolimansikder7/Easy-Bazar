"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  CornerDownRight,
  FolderTree,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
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
  parentId: "",
  description: "",
  image: "",
  active: true,
  showInHeader: true,
  showInHomepage: true,
};

function TogglePill({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <div
      className="inline-flex items-center gap-2"
      onClick={(e) => e.stopPropagation()}
    >
      <Switch checked={checked} onCheckedChange={onChange} />
      <span
        className={cn(
          "px-2 py-0.5 rounded-full text-[11px] font-medium border",
          checked
            ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
            : "bg-slate-100 text-slate-500 border-slate-200/80"
        )}
      >
        {checked ? "Active" : "Off"}
      </span>
    </div>
  );
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("All");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<any>(EMPTY_FORM);

  const load = (search = q, st = status) => {
    const params = new URLSearchParams({ q: search, status: st });
    apiFetch(`/api/catalog/categories?${params.toString()}`).then((d) => {
      const list = d.categories || [];
      setCategories(list);
      // Expand parents by default
      const exp: Record<string, boolean> = {};
      list.forEach((c: any) => {
        if (!c.parentId) exp[c._id] = true;
      });
      setExpanded((prev) => (Object.keys(prev).length ? prev : exp));
    });
  };

  useEffect(() => {
    load();
  }, [status]);

  const { topCategories, childrenMap } = useMemo(() => {
    const map: Record<string, any[]> = {};
    const tops: any[] = [];
    const idSet = new Set(categories.map((c) => c._id));

    for (const c of categories) {
      if (c.parentId && idSet.has(c.parentId)) {
        if (!map[c.parentId]) map[c.parentId] = [];
        map[c.parentId].push(c);
      } else {
        tops.push(c);
      }
    }
    return { topCategories: tops, childrenMap: map };
  }, [categories]);

  const allExpanded =
    topCategories.some((c) => (childrenMap[c._id]?.length || 0) > 0) &&
    topCategories
      .filter((c) => (childrenMap[c._id]?.length || 0) > 0)
      .every((c) => expanded[c._id]);

  const toggleAllExpand = () => {
    const next: Record<string, boolean> = {};
    topCategories.forEach((c) => {
      next[c._id] = !allExpanded;
    });
    setExpanded(next);
  };

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const openEdit = (c: any) => {
    setEditingId(c._id);
    setForm({
      name: c.name || "",
      slug: c.slug || "",
      parentId: c.parentId || "",
      description: c.description || "",
      image: c.image || "",
      active: !!c.active,
      showInHeader: !!c.showInHeader,
      showInHomepage: !!c.showInHomepage,
    });
    setOpen(true);
  };

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await apiFetch(`/api/catalog/categories/${editingId}`, {
        method: "PUT",
        body: JSON.stringify(form),
      });
      toast.success("Category updated");
    } else {
      await apiFetch("/api/catalog/categories", {
        method: "POST",
        body: JSON.stringify(form),
      });
      toast.success("Category created");
    }
    setOpen(false);
    load();
  };

  const toggleField = async (id: string, field: string, value: boolean) => {
    await apiFetch(`/api/catalog/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify({ [field]: value }),
    });
    load();
  };

  const moveOrder = async (list: any[], idx: number, dir: -1 | 1) => {
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= list.length) return;
    const a = list[idx];
    const b = list[swapIdx];
    await Promise.all([
      apiFetch(`/api/catalog/categories/${a._id}`, {
        method: "PUT",
        body: JSON.stringify({ sortOrder: swapIdx }),
      }),
      apiFetch(`/api/catalog/categories/${b._id}`, {
        method: "PUT",
        body: JSON.stringify({ sortOrder: idx }),
      }),
    ]);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this category?")) return;
    await apiFetch(`/api/catalog/categories/${id}`, { method: "DELETE" });
    toast.success("Category deleted");
    load();
  };

  const headerCount = categories.filter((c) => c.showInHeader).length;
  const maxHeaderItems = 13;
  const pct = Math.min(100, Math.round((headerCount / maxHeaderItems) * 100));
  const estPx = Math.min(1232, headerCount * 94);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-5 space-y-4">
          {/* Header Row */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">All categories</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {categories.length} total • {topCategories.length} top categories (Unlimited)
              </p>
            </div>
            <Button size="sm" onClick={openNew}>
              <Plus className="w-3.5 h-3.5" /> New category
            </Button>
          </div>

          {/* Header Menu Width Progress Bar */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="w-44 h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  pct >= 95 ? "bg-rose-500" : pct >= 70 ? "bg-amber-500" : "bg-indigo-600"
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span
              className={cn(
                "text-xs font-medium",
                pct >= 95 ? "text-rose-600" : "text-slate-600"
              )}
            >
              Header Menu: {headerCount} items • {estPx}/1232px
              {pct >= 95 && " — Full (disable an item to add another)"}
            </span>
          </div>

          {/* Expand / Collapse All Subcategories */}
          <div>
            <Button size="sm" variant="outline" onClick={toggleAllExpand}>
              {allExpanded ? (
                <>
                  <ChevronDown className="w-3.5 h-3.5" /> Collapse All Subcategories
                </>
              ) : (
                <>
                  <ChevronRight className="w-3.5 h-3.5" /> Expand All Subcategories
                </>
              )}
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

          {/* Hierarchical Category Table */}
          <div className="overflow-x-auto -mx-5 border-t border-slate-100">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>NAME</TableHead>
                  <TableHead>SLUG</TableHead>
                  <TableHead className="text-right">PRODUCTS</TableHead>
                  <TableHead>HEADER</TableHead>
                  <TableHead>HOMEPAGE</TableHead>
                  <TableHead>STATUS</TableHead>
                  <TableHead className="text-right">ACTIONS</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topCategories.map((c, idx) => {
                  const children = childrenMap[c._id] || [];
                  const isOpen = !!expanded[c._id];
                  return (
                    <React.Fragment key={c._id}>
                      <TableRow
                        onClick={() => openEdit(c)}
                        className="cursor-pointer"
                      >
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            {children.length > 0 ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpanded((prev) => ({ ...prev, [c._id]: !prev[c._id] }));
                                }}
                                className="w-6 h-6 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
                              >
                                {isOpen ? (
                                  <ChevronDown className="w-4 h-4" />
                                ) : (
                                  <ChevronRight className="w-4 h-4" />
                                )}
                              </button>
                            ) : (
                              <span className="w-6 shrink-0" />
                            )}

                            <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/80 overflow-hidden flex items-center justify-center shrink-0">
                              {c.image ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={c.image}
                                  alt={c.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <FolderTree className="w-4 h-4 text-indigo-500" />
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900 hover:text-indigo-600 transition-colors">
                                {c.name}
                              </span>
                              {children.length > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
                                  {children.length}
                                </span>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-slate-500">{c.slug}</TableCell>
                        <TableCell className="text-xs font-semibold text-right">
                          {c.productCount ?? 0}
                        </TableCell>
                        <TableCell>
                          <TogglePill
                            checked={!!c.showInHeader}
                            onChange={(v) => toggleField(c._id, "showInHeader", v)}
                          />
                        </TableCell>
                        <TableCell>
                          <TogglePill
                            checked={!!c.showInHomepage}
                            onChange={(v) => toggleField(c._id, "showInHomepage", v)}
                          />
                        </TableCell>
                        <TableCell>
                          <TogglePill
                            checked={!!c.active}
                            onChange={(v) => toggleField(c._id, "active", v)}
                          />
                        </TableCell>
                        <TableCell
                          className="text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveOrder(topCategories, idx, -1)}
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                              title="Move up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveOrder(topCategories, idx, 1)}
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                              title="Move down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(c)}
                              className="p-1.5 rounded-lg hover:bg-indigo-50 text-indigo-600 cursor-pointer"
                              title="Edit category"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => remove(c._id)}
                              className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer"
                              title="Delete category"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>

                      {/* Subcategories */}
                      {isOpen &&
                        children.map((sub, sIdx) => (
                          <TableRow
                            key={sub._id}
                            onClick={() => openEdit(sub)}
                            className="bg-slate-50/55 cursor-pointer"
                          >
                            <TableCell>
                              <div className="flex items-center gap-2.5 pl-8">
                                <CornerDownRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 overflow-hidden flex items-center justify-center shrink-0">
                                  {sub.image ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={sub.image}
                                      alt={sub.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <FolderTree className="w-3.5 h-3.5 text-slate-400" />
                                  )}
                                </div>
                                <div>
                                  <div className="font-semibold text-slate-800 text-[13px]">
                                    {sub.name}
                                  </div>
                                  <div className="text-[11px] text-slate-400">in {c.name}</div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-xs text-slate-500">{sub.slug}</TableCell>
                            <TableCell className="text-xs font-semibold text-right">
                              {sub.productCount ?? 0}
                            </TableCell>
                            <TableCell>
                              <TogglePill
                                checked={!!sub.showInHeader}
                                onChange={(v) => toggleField(sub._id, "showInHeader", v)}
                              />
                            </TableCell>
                            <TableCell>
                              <TogglePill
                                checked={!!sub.showInHomepage}
                                onChange={(v) => toggleField(sub._id, "showInHomepage", v)}
                              />
                            </TableCell>
                            <TableCell>
                              <TogglePill
                                checked={!!sub.active}
                                onChange={(v) => toggleField(sub._id, "active", v)}
                              />
                            </TableCell>
                            <TableCell
                              className="text-right whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => moveOrder(children, sIdx, -1)}
                                  className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-500 cursor-pointer"
                                  title="Move up"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveOrder(children, sIdx, 1)}
                                  className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-500 cursor-pointer"
                                  title="Move down"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEdit(sub)}
                                  className="p-1.5 rounded-lg hover:bg-indigo-50 text-indigo-600 cursor-pointer"
                                  title="Edit subcategory"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => remove(sub._id)}
                                  className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer"
                                  title="Delete subcategory"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                    </React.Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Create / Edit Category Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Category" : "New Category"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveCategory} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Name *</Label>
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
              <Label>Parent Category</Label>
              <select
                value={form.parentId}
                onChange={(e) => setForm({ ...form, parentId: e.target.value })}
                className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white focus:outline-none focus:border-indigo-500"
              >
                <option value="">— None (Main Category) —</option>
                {topCategories
                  .filter((c) => c._id !== editingId)
                  .map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>

            <ImageUploadField
              label="Category Image (Link or ImgBB Upload)"
              value={form.image}
              onChange={(url) => setForm({ ...form, image: url })}
            />

            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <span className="text-xs font-medium text-slate-700">Header</span>
                <Switch
                  checked={!!form.showInHeader}
                  onCheckedChange={(v) => setForm({ ...form, showInHeader: v })}
                />
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <span className="text-xs font-medium text-slate-700">Homepage</span>
                <Switch
                  checked={!!form.showInHomepage}
                  onCheckedChange={(v) => setForm({ ...form, showInHomepage: v })}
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
              {editingId ? "Update Category" : "Save Category"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
