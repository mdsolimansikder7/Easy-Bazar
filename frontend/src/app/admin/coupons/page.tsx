"use client";

import { Card, CardContent, Button, Input, Label, Checkbox, Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { apiFetch, formatBDT, formatDate } from "@/lib/api";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { toast } from "sonner";

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<any[]>([]);
  const [showBox, setShowBox] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("All");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    code: "",
    title: "",
    categoryName: "All Categories",
    type: "percentage",
    value: 10,
    minOrder: 0,
    maxDiscount: 0,
    usageLimit: 100,
    active: true,
  });

  const load = () => {
    const params = new URLSearchParams({ q, status });
    apiFetch(`/api/sales/coupons?${params.toString()}`).then((d) => {
      setCoupons(d.coupons || []);
      setShowBox(d.showCouponBoxAtCheckout ?? true);
    });
  };

  useEffect(() => {
    load();
  }, [status]);

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/sales/coupons", { method: "POST", body: JSON.stringify(form) });
    setOpen(false);
    toast.success("Coupon created");
    load();
  };

  const saveCheckoutSetting = async () => {
    await apiFetch("/api/sales/coupons/settings", {
      method: "PUT",
      body: JSON.stringify({ showCouponBoxAtCheckout: showBox }),
    });
    toast.success("Checkout coupon setting saved");
  };

  const remove = async (id: string) => {
    await apiFetch(`/api/sales/coupons/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Input
            placeholder="Search code or title..."
            className="h-8 text-xs w-60"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-8 rounded-md border border-slate-200 px-2.5 text-xs bg-white"
          >
            <option value="All">All statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Expired">Expired</option>
          </select>
          <Button size="sm" variant="secondary" className="h-8 text-xs" onClick={load}>
            Filter
          </Button>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white">
              <Plus className="w-3.5 h-3.5 mr-1.5" /> New coupon
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Coupon</DialogTitle>
            </DialogHeader>
            <form onSubmit={createCoupon} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Coupon Code *</Label>
                  <Input
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="SAVE15"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Type</Label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full h-9 rounded-md border border-slate-200 px-2 text-xs bg-white"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (৳)</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Title / Description</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Value *</Label>
                  <Input
                    type="number"
                    required
                    value={form.value}
                    onChange={(e) => setForm({ ...form, value: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Min. Order (৳)</Label>
                  <Input
                    type="number"
                    value={form.minOrder}
                    onChange={(e) => setForm({ ...form, minOrder: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Max Discount (৳)</Label>
                  <Input
                    type="number"
                    value={form.maxDiscount}
                    onChange={(e) => setForm({ ...form, maxDiscount: Number(e.target.value) })}
                  />
                </div>
              </div>
              <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white">
                Save Coupon
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="">
        <CardContent className="p-3.5 flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <Checkbox checked={showBox} onCheckedChange={(v) => setShowBox(!!v)} />
            Show coupon box at checkout
          </label>
          <Button size="sm" variant="outline" className="h-8 text-xs" onClick={saveCheckoutSetting}>
            Save settings
          </Button>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="text-[11px]">CODE</TableHead>
              <TableHead className="text-[11px]">DISCOUNT</TableHead>
              <TableHead className="text-[11px]">MIN. ORDER</TableHead>
              <TableHead className="text-[11px]">USAGE</TableHead>
              <TableHead className="text-[11px]">PRODUCTS</TableHead>
              <TableHead className="text-[11px]">EXPIRES</TableHead>
              <TableHead className="text-[11px]">STATUS</TableHead>
              <TableHead className="text-[11px] text-right">ACTIONS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {coupons.map((c) => (
              <TableRow key={c._id}>
                <TableCell className="text-xs">
                  <div className="font-semibold text-indigo-700">{c.code}</div>
                  <div className="text-[11px] text-slate-500">{c.title}</div>
                </TableCell>
                <TableCell className="text-xs font-medium">
                  {c.type === "percentage" ? `${c.value}%` : formatBDT(c.value)}
                </TableCell>
                <TableCell className="text-xs">{formatBDT(c.minOrder)}</TableCell>
                <TableCell className="text-xs">
                  {c.usedCount} / {c.usageLimit}
                </TableCell>
                <TableCell className="text-xs">{c.categoryName}</TableCell>
                <TableCell className="text-[11px] text-slate-500">
                  {formatDate(c.expiresAt)}
                </TableCell>
                <TableCell>
                  <StatusBadge status={c.active ? "Active" : "Inactive"} />
                </TableCell>
                <TableCell className="text-right">
                  <button
                    type="button"
                    onClick={() => remove(c._id)}
                    className="p-1.5 rounded hover:bg-red-50 text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
