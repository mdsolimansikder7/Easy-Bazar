"use client";

import React, { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Image as ImageIcon, Pencil, Plus, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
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
  title: "",
  type: "hero",
  link: "/shop",
  desktopImage: "",
  mobileImage: "",
  active: true,
};

const TYPE_META: Record<string, { label: string; cls: string }> = {
  hero: { label: "Hero slide", cls: "bg-indigo-50 text-indigo-700 border-indigo-200/80" },
  side: { label: "Side banner", cls: "bg-sky-50 text-sky-700 border-sky-200/80" },
  wide: { label: "Wide banner", cls: "bg-purple-50 text-purple-700 border-purple-200/80" },
};

export default function HeroSliderPage() {
  const [type, setType] = useState("all");
  const [allSlides, setAllSlides] = useState<any[]>([]);
  const [options, setOptions] = useState<any>({
    enabled: true,
    autoPlay: true,
    showArrows: true,
    showDots: true,
    hideSideOnMobile: true,
    delayMs: 4500,
  });
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<any>(EMPTY_FORM);

  const load = () => {
    apiFetch("/api/content/hero-slider?type=all").then((d) => {
      setAllSlides(d.slides || []);
      if (d.options) setOptions(d.options);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const slides = type === "all" ? allSlides : allSlides.filter((s) => s.type === type);
  const heroCount = allSlides.filter((s) => s.type === "hero").length;
  const sideCount = allSlides.filter((s) => s.type === "side").length;
  const wideCount = allSlides.filter((s) => s.type === "wide").length;

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const openEdit = (s: any) => {
    setEditingId(s._id);
    setForm({
      title: s.title || "",
      type: s.type || "hero",
      link: s.link || "/",
      desktopImage: s.desktopImage || "",
      mobileImage: s.mobileImage || "",
      active: !!s.active,
    });
    setOpen(true);
  };

  const saveSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await apiFetch(`/api/content/hero-slider/${editingId}`, {
        method: "PUT",
        body: JSON.stringify(form),
      });
      toast.success("Slide updated");
    } else {
      await apiFetch("/api/content/hero-slider", {
        method: "POST",
        body: JSON.stringify(form),
      });
      toast.success("Slide added");
    }
    setOpen(false);
    load();
  };

  const moveSlide = async (idx: number, dir: -1 | 1) => {
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= slides.length) return;
    const copy = [...slides];
    [copy[idx], copy[swapIdx]] = [copy[swapIdx], copy[idx]];
    await apiFetch("/api/content/hero-slider/reorder", {
      method: "PUT",
      body: JSON.stringify({ ids: copy.map((s) => s._id) }),
    });
    load();
  };

  const saveOptions = async () => {
    await apiFetch("/api/content/hero-slider/options", {
      method: "PUT",
      body: JSON.stringify(options),
    });
    toast.success("Slider behaviour saved");
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this slide?")) return;
    await apiFetch(`/api/content/hero-slider/${id}`, { method: "DELETE" });
    toast.success("Slide deleted");
    load();
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardContent className="p-5 space-y-4">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Slides</h2>
              <p className="text-xs text-slate-500 mt-0.5">{allSlides.length} total</p>
            </div>
            <Button size="sm" onClick={openNew}>
              <Plus className="w-3.5 h-3.5" /> New slide
            </Button>
          </div>

          {/* Filter Tabs with Counts */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: "All", count: `${allSlides.length}` },
              { id: "hero", label: "Hero slides", count: `${heroCount}` },
              { id: "side", label: "Side banners", count: `${sideCount}/2` },
              { id: "wide", label: "Wide banners", count: `${wideCount}` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setType(t.id)}
                className={cn(
                  "inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer",
                  type === t.id
                    ? "bg-indigo-50 text-indigo-700 border-indigo-300 font-semibold"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                )}
              >
                <span>{t.label}</span>
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-md text-[10px] font-semibold",
                    type === t.id
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-500"
                  )}
                >
                  {t.count}
                </span>
              </button>
            ))}
          </div>

          {/* Slides Table */}
          <div className="overflow-x-auto -mx-5 border-t border-slate-100">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">#</TableHead>
                  <TableHead>DESKTOP</TableHead>
                  <TableHead>MOBILE</TableHead>
                  <TableHead>TITLE</TableHead>
                  <TableHead>TYPE</TableHead>
                  <TableHead>LINK</TableHead>
                  <TableHead>STATUS</TableHead>
                  <TableHead className="text-right">ACTIONS</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {slides.map((s, idx) => {
                  const meta = TYPE_META[s.type] || TYPE_META.hero;
                  const mobileImg = s.mobileImage || s.desktopImage;
                  return (
                    <TableRow
                      key={s._id}
                      onClick={() => openEdit(s)}
                      className="cursor-pointer"
                    >
                      <TableCell className="text-xs font-medium text-slate-500">
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        <div className="w-20 h-11 rounded-lg bg-slate-100 border border-slate-200/80 overflow-hidden flex items-center justify-center">
                          {s.desktopImage ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={s.desktopImage}
                              alt={s.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="w-10 h-11 rounded-lg bg-slate-100 border border-slate-200/80 overflow-hidden flex items-center justify-center">
                          {mobileImg ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={mobileImg}
                              alt={s.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-slate-900 max-w-[200px]">
                        {s.title}
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "inline-flex px-2.5 py-0.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap",
                            meta.cls
                          )}
                        >
                          {meta.label}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-slate-500 max-w-[160px] truncate">
                        {s.link}
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-2">
                          <Switch
                            checked={!!s.active}
                            onCheckedChange={async (v) => {
                              await apiFetch(`/api/content/hero-slider/${s._id}`, {
                                method: "PUT",
                                body: JSON.stringify({ active: v }),
                              });
                              load();
                            }}
                          />
                          <span
                            className={cn(
                              "text-xs font-medium",
                              s.active ? "text-emerald-700" : "text-slate-400"
                            )}
                          >
                            {s.active ? "Enabled" : "Disabled"}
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
                            onClick={() => moveSlide(idx, -1)}
                            className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-500 inline-flex items-center justify-center cursor-pointer"
                            title="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSlide(idx, 1)}
                            className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-500 inline-flex items-center justify-center cursor-pointer"
                            title="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(s)}
                            className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-indigo-50 text-indigo-600 inline-flex items-center justify-center cursor-pointer"
                            title="Edit slide"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => remove(s._id)}
                            className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-rose-50 text-rose-600 inline-flex items-center justify-center cursor-pointer"
                            title="Delete slide"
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
          </div>
        </CardContent>
      </Card>

      {/* Slider Behaviour */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Slider Behaviour</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            {[
              { k: "enabled", label: "Hero Slider enabled" },
              { k: "autoPlay", label: "Auto play" },
              { k: "showArrows", label: "Show prev / next arrows" },
              { k: "showDots", label: "Show dots" },
              { k: "hideSideOnMobile", label: "Hide side banners on mobile" },
            ].map((o) => (
              <label key={o.k} className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={!!options[o.k]}
                  onCheckedChange={(v) => setOptions({ ...options, [o.k]: !!v })}
                />
                {o.label}
              </label>
            ))}
          </div>
          <div className="flex items-end gap-3">
            <div className="space-y-1 w-48">
              <Label>Auto play delay (ms)</Label>
              <Input
                type="number"
                value={options.delayMs}
                onChange={(e) => setOptions({ ...options, delayMs: Number(e.target.value) })}
              />
            </div>
            <Button size="sm" variant="outline" className="h-9" onClick={saveOptions}>
              Save options
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Create / Edit Slide Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Banner / Slide" : "Add Banner / Slide"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveSlide} className="space-y-3.5">
            <div className="space-y-1">
              <Label>Slide Title *</Label>
              <Input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Banner Type</Label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="hero">Hero slide</option>
                  <option value="side">Side banner</option>
                  <option value="wide">Wide banner</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Destination Link</Label>
                <Input
                  value={form.link}
                  onChange={(e) => setForm({ ...form, link: e.target.value })}
                />
              </div>
            </div>

            <ImageUploadField
              label="Desktop Image (Link or ImgBB Upload)"
              value={form.desktopImage}
              onChange={(url) => setForm({ ...form, desktopImage: url })}
            />
            <ImageUploadField
              label="Mobile Image (Optional — Link or ImgBB Upload)"
              value={form.mobileImage}
              onChange={(url) => setForm({ ...form, mobileImage: url })}
            />

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <span className="text-xs font-medium text-slate-700">Slide Enabled</span>
              <Switch
                checked={!!form.active}
                onCheckedChange={(v) => setForm({ ...form, active: v })}
              />
            </div>

            <Button type="submit" size="lg" className="w-full">
              {editingId ? "Update Slide" : "Save Slide"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
