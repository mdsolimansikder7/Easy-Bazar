"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ExternalLink, Menu as MenuIcon, Pencil, Plus, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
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

const LOCATIONS = [
  { id: "mobile_drawer", label: "Mobile drawer" },
  { id: "desktop_header", label: "Desktop header" },
  { id: "desktop_category_bar", label: "Desktop category bar" },
  { id: "flash_sale", label: "Flash Sale button" },
];

const DEFAULT_LINKS: Record<string, { label: string; link: string }[]> = {
  mobile_drawer: [
    { label: "Home", link: "/" },
    { label: "Shop All", link: "/shop" },
    { label: "Combo Deals", link: "/combos" },
    { label: "Track Order", link: "/track-order" },
  ],
  desktop_header: [
    { label: "Home", link: "/" },
    { label: "Shop All", link: "/shop" },
    { label: "Combo Deals", link: "/combos" },
    { label: "Track Order", link: "/track-order" },
  ],
  desktop_category_bar: [
    { label: "Organic Honey", link: "/category/organic-honey" },
    { label: "Ghee & Dairy", link: "/category/ghee-dairy" },
    { label: "Mustard & Oils", link: "/category/mustard-oils" },
    { label: "Dates & Dry Fruits", link: "/category/dates-dry-fruits" },
  ],
  flash_sale: [{ label: "Flash Sale", link: "/flash-sale" }],
};

const EMPTY_FORM = {
  label: "",
  link: "/",
  parentId: "",
  icon: "",
  target: "_self",
  sortOrder: 0,
  visible: true,
};

export default function MenuManagerPage() {
  const [location, setLocation] = useState("mobile_drawer");
  const [allItems, setAllItems] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<any>(EMPTY_FORM);

  const load = () => {
    apiFetch("/api/content/menus").then((d) => setAllItems(d.items || []));
  };

  useEffect(() => {
    load();
  }, []);

  const items = allItems
    .filter((i) => i.location === location)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const countFor = (locId: string) => allItems.filter((i) => i.location === locId).length;

  const openNew = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, sortOrder: items.length });
    setOpen(true);
  };

  const openEdit = (m: any) => {
    setEditingId(m._id);
    setForm({
      label: m.label || "",
      link: m.link || "/",
      parentId: m.parentId || "",
      icon: m.icon || "",
      target: m.target || "_self",
      sortOrder: m.sortOrder ?? 0,
      visible: !!m.visible,
    });
    setOpen(true);
  };

  const saveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await apiFetch(`/api/content/menus/${editingId}`, {
        method: "PUT",
        body: JSON.stringify({ ...form, location }),
      });
      toast.success("Menu item updated");
    } else {
      await apiFetch("/api/content/menus", {
        method: "POST",
        body: JSON.stringify({ ...form, location }),
      });
      toast.success("Menu item added");
    }
    setOpen(false);
    load();
  };

  const importDefaults = async () => {
    const defaults = DEFAULT_LINKS[location] || [];
    for (let i = 0; i < defaults.length; i++) {
      await apiFetch("/api/content/menus", {
        method: "POST",
        body: JSON.stringify({
          location,
          label: defaults[i].label,
          link: defaults[i].link,
          sortOrder: i,
          visible: true,
        }),
      });
    }
    toast.success("Default links imported for customization");
    load();
  };

  const moveItem = async (idx: number, dir: -1 | 1) => {
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= items.length) return;
    const a = items[idx];
    const b = items[swapIdx];
    await Promise.all([
      apiFetch(`/api/content/menus/${a._id}`, {
        method: "PUT",
        body: JSON.stringify({ sortOrder: swapIdx }),
      }),
      apiFetch(`/api/content/menus/${b._id}`, {
        method: "PUT",
        body: JSON.stringify({ sortOrder: idx }),
      }),
    ]);
    load();
  };

  const remove = async (id: string) => {
    await apiFetch(`/api/content/menus/${id}`, { method: "DELETE" });
    toast.success("Menu item removed");
    load();
  };

  return (
    <div className="space-y-4">
      {/* Top Action Row */}
      <div className="flex justify-end items-center gap-2">
        <Button size="sm" variant="outline" asChild>
          <Link href="/admin/homepage">
            Preview site <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </Button>
        <Button size="sm" onClick={openNew}>
          <Plus className="w-3.5 h-3.5" /> New menu item
        </Button>
      </div>

      {/* Main Tabbed Card */}
      <Card className="overflow-hidden">
        {/* Underline Tab Strip */}
        <div className="flex flex-wrap items-center gap-1 px-4 border-b border-slate-200/80 bg-white">
          {LOCATIONS.map((l) => {
            const active = location === l.id;
            const count = countFor(l.id);
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => setLocation(l.id)}
                className={cn(
                  "relative inline-flex items-center gap-2 px-3.5 py-3.5 text-xs font-medium transition-colors cursor-pointer",
                  active ? "text-indigo-700 font-semibold" : "text-slate-600 hover:text-slate-900"
                )}
              >
                <span>{l.label}</span>
                {l.id !== "flash_sale" && (
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded-md text-[10px] font-semibold",
                      active ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-500"
                    )}
                  >
                    {count}
                  </span>
                )}
                {active && (
                  <span className="absolute bottom-0 inset-x-0 h-[2px] bg-indigo-600 rounded-t-full" />
                )}
              </button>
            );
          })}
        </div>

        {/* Body: Empty State or Menu Items Table */}
        <CardContent className="p-0">
          {items.length === 0 ? (
            <div className="py-16 px-4 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3.5">
                <MenuIcon className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">No menu items yet</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Until you add items the storefront shows its default links.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4 border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                onClick={importDefaults}
              >
                Import Default Links to Customize
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>LABEL</TableHead>
                  <TableHead>LINK</TableHead>
                  <TableHead>OPENS IN</TableHead>
                  <TableHead>VISIBLE</TableHead>
                  <TableHead className="text-right">ACTIONS</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((m, idx) => (
                  <TableRow
                    key={m._id}
                    onClick={() => openEdit(m)}
                    className="cursor-pointer"
                  >
                    <TableCell className="text-xs font-semibold text-slate-900">
                      {m.label}
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">{m.link}</TableCell>
                    <TableCell className="text-xs text-slate-500">
                      {m.target === "_blank" ? "New tab" : "Same tab"}
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-2">
                        <Switch
                          checked={!!m.visible}
                          onCheckedChange={async (v) => {
                            await apiFetch(`/api/content/menus/${m._id}`, {
                              method: "PUT",
                              body: JSON.stringify({ visible: v }),
                            });
                            load();
                          }}
                        />
                        <span className="text-xs text-slate-500">
                          {m.visible ? "Visible" : "Hidden"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell
                      className="text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveItem(idx, -1)}
                          className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-500 inline-flex items-center justify-center cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItem(idx, 1)}
                          className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-500 inline-flex items-center justify-center cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(m)}
                          className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-indigo-50 text-indigo-600 inline-flex items-center justify-center cursor-pointer"
                          title="Edit item"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(m._id)}
                          className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-rose-50 text-rose-600 inline-flex items-center justify-center cursor-pointer"
                          title="Delete item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Menu Item Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Menu Item" : "New Menu Item"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveItem} className="space-y-3.5">
            <div className="space-y-1">
              <Label>Label *</Label>
              <Input
                required
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                placeholder="e.g. Shop All"
              />
            </div>
            <div className="space-y-1">
              <Label>Link *</Label>
              <Input
                required
                value={form.link}
                onChange={(e) => setForm({ ...form, link: e.target.value })}
                placeholder="/shop"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Opens in</Label>
                <select
                  value={form.target}
                  onChange={(e) => setForm({ ...form, target: e.target.value })}
                  className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="_self">Same tab</option>
                  <option value="_blank">New tab</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Sort Order</Label>
                <Input
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <span className="text-xs font-medium text-slate-700">Visible</span>
              <Switch
                checked={!!form.visible}
                onCheckedChange={(v) => setForm({ ...form, visible: v })}
              />
            </div>
            <Button type="submit" size="lg" className="w-full">
              {editingId ? "Update Menu Item" : "Save Menu Item"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
