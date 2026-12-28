"use client";

import { Card, CardContent, Button, Input, Label, Switch, Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

export default function FeaturesPage() {
  const [features, setFeatures] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ icon: "Truck", title: "", description: "", active: true });

  const load = () => apiFetch("/api/content/features").then((d) => setFeatures(d.features || []));
  useEffect(() => {
    load();
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/content/features", { method: "POST", body: JSON.stringify(form) });
    setOpen(false);
    setForm({ icon: "Truck", title: "", description: "", active: true });
    toast.success("Feature added");
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="text-xs text-slate-500">Why Shop With Us — Storefront Feature Strip</div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white">
              <Plus className="w-3.5 h-3.5 mr-1.5" /> New feature
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Feature</DialogTitle>
            </DialogHeader>
            <form onSubmit={create} className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Icon</Label>
                <select
                  value={form.icon}
                  onChange={(e) => setForm({ ...form, icon: e.target.value })}
                  className="w-full h-9 rounded-md border border-slate-200 px-2 text-xs bg-white"
                >
                  {["Truck", "Shield Check", "Check Circle", "Sparkles", "Heart", "Layers"].map(
                    (ic) => (
                      <option key={ic}>{ic}</option>
                    )
                  )}
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Title *</Label>
                <Input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Description</Label>
                <Input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white">
                Save Feature
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {features.map((f) => (
          <Card key={f._id} className="">
            <CardContent className="p-4 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-[11px] font-medium text-indigo-600">{f.icon}</div>
                <div className="text-sm font-semibold text-slate-900">{f.title}</div>
                <div className="text-xs text-slate-500">{f.description}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <Switch
                  checked={!!f.active}
                  onCheckedChange={async (v) => {
                    await apiFetch(`/api/content/features/${f._id}`, {
                      method: "PUT",
                      body: JSON.stringify({ active: v }),
                    });
                    load();
                  }}
                />
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/content/features/${f._id}`, { method: "DELETE" });
                    load();
                  }}
                  className="p-1.5 rounded hover:bg-red-50 text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
