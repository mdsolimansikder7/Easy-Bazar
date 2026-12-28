"use client";

import { Card, Button, Input, Label, Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { apiFetch, formatBDT } from "@/lib/api";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { toast } from "sonner";

export default function ReturnsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    orderNumber: "",
    customerName: "",
    customerPhone: "",
    reason: "",
    amount: 0,
  });

  const load = () => {
    apiFetch("/api/sales/returns").then((d) => setItems(d.items || []));
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/sales/returns", { method: "POST", body: JSON.stringify(form) });
    setOpen(false);
    setForm({ orderNumber: "", customerName: "", customerPhone: "", reason: "", amount: 0 });
    toast.success("Return request created");
    load();
  };

  const updateStatus = async (id: string, status: string) => {
    await apiFetch(`/api/sales/returns/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    toast.success(`Return marked ${status}`);
    load();
  };

  const remove = async (id: string) => {
    await apiFetch(`/api/sales/returns/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-medium text-slate-700">Customer Return Requests</div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white">
              <Plus className="w-3.5 h-3.5 mr-1.5" /> New Return Request
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Return Request</DialogTitle>
            </DialogHeader>
            <form onSubmit={create} className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Order Number *</Label>
                <Input
                  required
                  value={form.orderNumber}
                  onChange={(e) => setForm({ ...form, orderNumber: e.target.value })}
                  placeholder="EB-1001"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Customer Name *</Label>
                  <Input
                    required
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Phone</Label>
                  <Input
                    value={form.customerPhone}
                    onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Reason *</Label>
                <Input
                  required
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Refund Amount (৳)</Label>
                <Input
                  type="number"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                />
              </div>
              <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white">
                Save Return Request
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="text-[11px]">RETURN NO</TableHead>
              <TableHead className="text-[11px]">ORDER</TableHead>
              <TableHead className="text-[11px]">CUSTOMER</TableHead>
              <TableHead className="text-[11px]">REASON</TableHead>
              <TableHead className="text-[11px] text-right">AMOUNT</TableHead>
              <TableHead className="text-[11px]">STATUS</TableHead>
              <TableHead className="text-[11px] text-right">ACTIONS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((r) => (
              <TableRow key={r._id}>
                <TableCell className="text-xs font-semibold text-indigo-600">{r.returnNo}</TableCell>
                <TableCell className="text-xs font-medium">{r.orderNumber}</TableCell>
                <TableCell className="text-xs">
                  <div>{r.customerName}</div>
                  <div className="text-[11px] text-slate-500">{r.customerPhone}</div>
                </TableCell>
                <TableCell className="text-xs text-slate-600 max-w-xs">{r.reason}</TableCell>
                <TableCell className="text-xs font-semibold text-right">
                  {formatBDT(r.amount)}
                </TableCell>
                <TableCell>
                  <StatusBadge status={r.status} />
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <select
                      value={r.status}
                      onChange={(e) => updateStatus(r._id, e.target.value)}
                      className="h-7 rounded border border-slate-200 px-1.5 text-[11px] bg-white"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Approved">Approved</option>
                      <option value="Rejected">Rejected</option>
                      <option value="Refunded">Refunded</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => remove(r._id)}
                      className="p-1.5 rounded hover:bg-red-50 text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
