"use client";

import { Card, CardContent, Button, Input, Label, Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { ShieldBan, Trash2 } from "lucide-react";
import { apiFetch, formatDate } from "@/lib/api";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function BlockedCustomersPage() {
  const [items, setItems] = useState<any[]>([]);
  const [status, setStatus] = useState("All");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    phone: "",
    ipAddress: "",
    reason: "",
    duration: "Permanent",
  });

  const load = () => {
    const params = new URLSearchParams({ status, q });
    apiFetch(`/api/sales/blocked-customers?${params.toString()}`).then((d) =>
      setItems(d.items || [])
    );
  };

  useEffect(() => {
    load();
  }, [status]);

  const blockCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/sales/blocked-customers", {
      method: "POST",
      body: JSON.stringify(form),
    });
    setOpen(false);
    setForm({ phone: "", ipAddress: "", reason: "", duration: "Permanent" });
    toast.success("Customer blocked");
    load();
  };

  const unblock = async (id: string) => {
    await apiFetch(`/api/sales/blocked-customers/${id}`, { method: "DELETE" });
    toast.success("Customer unblocked");
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {["All", "Active", "Expired"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium border",
                status === s
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-slate-600 border-slate-200"
              )}
            >
              {s}
            </button>
          ))}
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white">
              <ShieldBan className="w-3.5 h-3.5 mr-1.5" /> Block a customer
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Block Customer</DialogTitle>
            </DialogHeader>
            <form onSubmit={blockCustomer} className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Phone Number (Optional if IP provided)</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="017XXXXXXXX"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">IP Address (Blocks entire site access)</Label>
                <Input
                  value={form.ipAddress}
                  onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
                  placeholder="103.88.21.44"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Reason for blocking *</Label>
                <Input
                  required
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Block Duration</Label>
                <select
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  className="w-full h-9 rounded-md border border-slate-200 px-2.5 text-xs bg-white"
                >
                  <option value="Permanent">Permanent</option>
                  <option value="7 Days">7 Days</option>
                  <option value="30 Days">30 Days</option>
                  <option value="90 Days">90 Days</option>
                </select>
              </div>
              <Button type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white">
                Confirm Block
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="">
        <CardContent className="p-3.5 flex gap-2">
          <Input
            placeholder="Search by IP, phone or reason..."
            className="h-8 text-xs w-72"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
          />
          <Button size="sm" variant="secondary" className="h-8 text-xs" onClick={load}>
            Search
          </Button>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="text-[11px]">PHONE / IP</TableHead>
              <TableHead className="text-[11px]">REASON</TableHead>
              <TableHead className="text-[11px]">BLOCKED UNTIL</TableHead>
              <TableHead className="text-[11px]">STATUS</TableHead>
              <TableHead className="text-[11px]">CREATED</TableHead>
              <TableHead className="text-[11px]">ORDER</TableHead>
              <TableHead className="text-[11px] text-right">ACTIONS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((b) => (
              <TableRow key={b._id}>
                <TableCell className="text-xs">
                  <div className="font-medium">{b.phone || "—"}</div>
                  <div className="text-[11px] text-slate-500">{b.ipAddress || "—"}</div>
                </TableCell>
                <TableCell className="text-xs text-slate-700">{b.reason}</TableCell>
                <TableCell className="text-xs">
                  {b.blockedUntil ? formatDate(b.blockedUntil) : "Permanent"}
                </TableCell>
                <TableCell>
                  <StatusBadge status={b.status} />
                </TableCell>
                <TableCell className="text-[11px] text-slate-500">
                  {formatDate(b.createdAt)}
                </TableCell>
                <TableCell className="text-xs">{b.orderNumber || "—"}</TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs text-red-600"
                    onClick={() => unblock(b._id)}
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1" /> Unblock
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
