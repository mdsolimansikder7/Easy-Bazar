"use client";

import React, { useEffect, useState } from "react";
import { Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import {
  Button,
  Card,
  CardContent,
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
  Textarea,
} from "@/components/kit";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const TARGET_PAGES = [
  "All pages",
  "Home page",
  "Shop / category pages",
  "Product pages",
  "Checkout page",
];

const EMPTY_FORM = {
  title: "",
  buttonText: "Shop Now",
  link: "/shop",
  text: "",
  image: "",
  showAfterSeconds: 3,
  autoCloseSeconds: 0,
  frequency: "Once per session",
  devices: "All devices",
  targetPages: ["All pages"] as string[],
  allowDontShowAgain: true,
  active: true,
};

export default function PopupAdsPage() {
  const [popups, setPopups] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<any>(EMPTY_FORM);

  const load = () => apiFetch("/api/content/popup-ads").then((d) => setPopups(d.popups || []));
  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const openEdit = (p: any) => {
    setEditingId(p._id);
    setForm({
      ...EMPTY_FORM,
      ...p,
      targetPages: p.targetPages?.length ? p.targetPages : ["All pages"],
    });
    setOpen(true);
  };

  const savePopup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await apiFetch(`/api/content/popup-ads/${editingId}`, {
        method: "PUT",
        body: JSON.stringify(form),
      });
      toast.success("Popup ad updated");
    } else {
      await apiFetch("/api/content/popup-ads", {
        method: "POST",
        body: JSON.stringify(form),
      });
      toast.success("Popup ad created");
    }
    setOpen(false);
    load();
  };

  const toggleActive = async (p: any) => {
    await apiFetch(`/api/content/popup-ads/${p._id}`, {
      method: "PUT",
      body: JSON.stringify({ active: !p.active }),
    });
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this popup ad?")) return;
    await apiFetch(`/api/content/popup-ads/${id}`, { method: "DELETE" });
    toast.success("Popup ad deleted");
    load();
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-5 space-y-4">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">All popups</h2>
              <p className="text-xs text-slate-500 mt-0.5">{popups.length} total</p>
            </div>
            <Button size="sm" onClick={openNew}>
              <Plus className="w-3.5 h-3.5" /> New popup
            </Button>
          </div>

          {/* Popups Table */}
          <div className="overflow-x-auto -mx-5 border-t border-slate-100">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">IMAGE</TableHead>
                  <TableHead>TITLE</TableHead>
                  <TableHead>PAGES</TableHead>
                  <TableHead>DEVICES</TableHead>
                  <TableHead>TIMING</TableHead>
                  <TableHead>STATUS</TableHead>
                  <TableHead className="text-right">ACTIONS</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {popups.map((p) => (
                  <TableRow
                    key={p._id}
                    onClick={() => openEdit(p)}
                    className="cursor-pointer"
                  >
                    <TableCell>
                      <div className="w-11 h-11 rounded-xl bg-slate-50 border border-slate-200/80 overflow-hidden flex items-center justify-center shrink-0">
                        {p.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.image}
                            alt={p.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Megaphone className="w-4 h-4 text-indigo-500" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-[13px] font-semibold text-slate-900">{p.title}</div>
                      {p.text && (
                        <div className="text-[11px] text-slate-400 line-clamp-1 max-w-xs">
                          {p.text}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">
                      {(p.targetPages || ["All pages"]).join(", ")}
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">{p.devices}</TableCell>
                    <TableCell className="text-xs">
                      <div className="font-semibold text-slate-800">
                        {p.showAfterSeconds}s delay •{" "}
                        {p.autoCloseSeconds > 0
                          ? `closes after ${p.autoCloseSeconds}s`
                          : "stays until closed"}
                      </div>
                      <div className="text-[11px] text-slate-400">{p.frequency}</div>
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => toggleActive(p)}
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer",
                          p.active
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100"
                            : "bg-slate-100 text-slate-500 border-slate-200/80 hover:bg-slate-200"
                        )}
                      >
                        {p.active ? "Active" : "Inactive"}
                      </button>
                    </TableCell>
                    <TableCell
                      className="text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-indigo-50 text-indigo-600 inline-flex items-center justify-center cursor-pointer"
                          title="Edit popup"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(p._id)}
                          className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-rose-50 text-rose-600 inline-flex items-center justify-center cursor-pointer"
                          title="Delete popup"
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

      {/* Create / Edit Popup Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Popup Ad" : "New Popup Ad"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={savePopup} className="space-y-3.5">
            <div className="space-y-1">
              <Label>Title *</Label>
              <Input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Message Text</Label>
              <Textarea
                rows={2}
                value={form.text}
                onChange={(e) => setForm({ ...form, text: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Button Text</Label>
                <Input
                  value={form.buttonText}
                  onChange={(e) => setForm({ ...form, buttonText: e.target.value })}
                />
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
              label="Popup Image (Link or ImgBB Upload)"
              value={form.image}
              onChange={(url) => setForm({ ...form, image: url })}
            />

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Show after (seconds)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.showAfterSeconds}
                  onChange={(e) =>
                    setForm({ ...form, showAfterSeconds: Number(e.target.value) })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Auto close after (0 = stay open)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.autoCloseSeconds}
                  onChange={(e) =>
                    setForm({ ...form, autoCloseSeconds: Number(e.target.value) })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Show Frequency</Label>
                <select
                  value={form.frequency}
                  onChange={(e) => setForm({ ...form, frequency: e.target.value })}
                  className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
                >
                  <option>Once per session</option>
                  <option>Again after 15 min</option>
                  <option>Every page load</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Devices</Label>
                <select
                  value={form.devices}
                  onChange={(e) => setForm({ ...form, devices: e.target.value })}
                  className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
                >
                  <option>All devices</option>
                  <option>Desktop only</option>
                  <option>Mobile only</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Target Pages</Label>
              <div className="flex flex-wrap gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                {TARGET_PAGES.map((pg) => {
                  const checked = (form.targetPages || []).includes(pg);
                  return (
                    <label key={pg} className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(v) =>
                          setForm({
                            ...form,
                            targetPages: v
                              ? [...(form.targetPages || []), pg]
                              : (form.targetPages || []).filter((x: string) => x !== pg),
                          })
                        }
                      />
                      {pg}
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <span className="text-xs font-medium text-slate-700">Popup Active</span>
              <Switch
                checked={!!form.active}
                onCheckedChange={(v) => setForm({ ...form, active: v })}
              />
            </div>

            <Button type="submit" size="lg" className="w-full">
              {editingId ? "Update Popup" : "Save Popup"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
