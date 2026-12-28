"use client";

import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label, Switch, Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

const ICONS = ["sparkles", "truck", "shield-check", "heart", "award", "clock", "check-circle", "leaf"];

export default function HeroBadgesPage() {
  const [badges, setBadges] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ icon: "sparkles", text: "", sortOrder: 0, enabled: true });

  const load = () => apiFetch("/api/content/hero-badges").then((d) => setBadges(d.badges || []));
  useEffect(() => {
    load();
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/content/hero-badges", { method: "POST", body: JSON.stringify(form) });
    setOpen(false);
    setForm({ icon: "sparkles", text: "", sortOrder: 0, enabled: true });
    toast.success("Badge added");
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white">
              <Plus className="w-3.5 h-3.5 mr-1.5" /> New badge
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Hero Badge</DialogTitle>
            </DialogHeader>
            <form onSubmit={create} className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Badge Icon</Label>
                <select
                  value={form.icon}
                  onChange={(e) => setForm({ ...form, icon: e.target.value })}
                  className="w-full h-9 rounded-md border border-slate-200 px-2 text-xs bg-white"
                >
                  {ICONS.map((ic) => (
                    <option key={ic} value={ic}>
                      {ic}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Badge Text *</Label>
                <Input
                  required
                  value={form.text}
                  onChange={(e) => setForm({ ...form, text: e.target.value })}
                />
              </div>
              <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white">
                Save Badge
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Preview Strip */}
      <Card className="">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs uppercase tracking-wider text-slate-500">
            Storefront Preview Strip
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {badges
            .filter((b) => b.enabled)
            .map((b) => (
              <div
                key={b._id}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium border border-indigo-100"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {b.text}
              </div>
            ))}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {badges.map((b) => (
          <Card key={b._id} className="">
            <CardContent className="p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-900">{b.text}</div>
                <div className="text-[11px] text-slate-400">Icon: {b.icon}</div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={!!b.enabled}
                  onCheckedChange={async (v) => {
                    await apiFetch(`/api/content/hero-badges/${b._id}`, {
                      method: "PUT",
                      body: JSON.stringify({ enabled: v }),
                    });
                    load();
                  }}
                />
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/content/hero-badges/${b._id}`, { method: "DELETE" });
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
