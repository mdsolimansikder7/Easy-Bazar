"use client";

import { Card, Button, Input, Label, Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { apiFetch, formatBDT } from "@/lib/api";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { toast } from "sonner";

export default function ComboProductsPage() {
  const [combos, setCombos] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({
    name: "",
    slug: "",
    shortDescription: "",
    products: [],
    discountType: "flat",
    discountAmount: 100,
    comboLabelBadge: "COMBO DEAL",
    status: "active",
  });
  const [pickId, setPickId] = useState("");

  const load = () => {
    apiFetch("/api/catalog/combos").then((d) => setCombos(d.combos || []));
  };

  useEffect(() => {
    load();
    apiFetch("/api/catalog/products").then((d) => setProducts(d.products || []));
  }, []);

  const addProduct = () => {
    const p = products.find((x) => x._id === pickId);
    if (!p) return;
    setForm((prev: any) => ({
      ...prev,
      products: [
        ...prev.products,
        { productId: p._id, name: p.name, price: p.salePrice || p.regularPrice, qty: 1 },
      ],
    }));
    setPickId("");
  };

  const regularTotal = (form.products || []).reduce(
    (s: number, p: any) => s + (p.price || 0) * (p.qty || 1),
    0
  );
  const savings =
    form.discountType === "percentage"
      ? Math.round((regularTotal * Number(form.discountAmount || 0)) / 100)
      : Number(form.discountAmount || 0);
  const comboPrice = Math.max(0, regularTotal - savings);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/catalog/combos", { method: "POST", body: JSON.stringify(form) });
    setOpen(false);
    toast.success("Combo product created");
    load();
  };

  const remove = async (id: string) => {
    await apiFetch(`/api/catalog/combos/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white">
              <Plus className="w-3.5 h-3.5 mr-1.5" /> New combo
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Create Combo Product</DialogTitle>
            </DialogHeader>
            <form onSubmit={create} className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Combo Name *</Label>
                <Input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Add Products to Combo</Label>
                <div className="flex gap-2">
                  <select
                    value={pickId}
                    onChange={(e) => setPickId(e.target.value)}
                    className="flex-1 h-9 rounded-md border border-slate-200 px-2 text-xs bg-white"
                  >
                    <option value="">Choose product...</option>
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} (৳{p.salePrice || p.regularPrice})
                      </option>
                    ))}
                  </select>
                  <Button type="button" size="sm" variant="outline" onClick={addProduct}>
                    Add
                  </Button>
                </div>
                <div className="space-y-1 pt-1">
                  {form.products.map((p: any, i: number) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-xs bg-slate-50 px-2.5 py-1.5 rounded"
                    >
                      <span>{p.name}</span>
                      <span>{formatBDT(p.price)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Discount Type</Label>
                  <select
                    value={form.discountType}
                    onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                    className="w-full h-9 rounded-md border border-slate-200 px-2 text-xs bg-white"
                  >
                    <option value="flat">Flat Discount (৳)</option>
                    <option value="percentage">Percentage (%)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Discount Amount</Label>
                  <Input
                    type="number"
                    value={form.discountAmount}
                    onChange={(e) => setForm({ ...form, discountAmount: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="p-3 rounded-md bg-indigo-50 text-xs flex justify-between font-medium text-blue-900">
                <span>Regular: {formatBDT(regularTotal)}</span>
                <span>Savings: {formatBDT(savings)}</span>
                <span>Combo: {formatBDT(comboPrice)}</span>
              </div>
              <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white">
                Save Combo
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="text-[11px]">COMBO</TableHead>
              <TableHead className="text-[11px]">PRODUCTS</TableHead>
              <TableHead className="text-[11px] text-right">COMBO PRICE</TableHead>
              <TableHead className="text-[11px] text-right">REGULAR</TableHead>
              <TableHead className="text-[11px] text-right">SAVINGS</TableHead>
              <TableHead className="text-[11px]">STATUS</TableHead>
              <TableHead className="text-[11px] text-right">ACTIONS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {combos.map((c) => (
              <TableRow key={c._id}>
                <TableCell className="text-xs">
                  <div className="font-medium text-slate-900">{c.name}</div>
                  <div className="text-[11px] text-slate-400">{c.comboLabelBadge}</div>
                </TableCell>
                <TableCell className="text-xs text-slate-600">
                  {(c.products || []).length} items
                </TableCell>
                <TableCell className="text-xs font-semibold text-right text-indigo-700">
                  {formatBDT(c.comboPrice)}
                </TableCell>
                <TableCell className="text-xs text-right text-slate-500">
                  {formatBDT(c.regularTotal)}
                </TableCell>
                <TableCell className="text-xs text-right text-emerald-700 font-medium">
                  {formatBDT(c.savings)}
                </TableCell>
                <TableCell>
                  <StatusBadge status={c.status === "active" ? "Active" : "Inactive"} />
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
