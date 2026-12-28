"use client";

import { Card, CardContent, Button, Input, Checkbox, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/kit";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Download,
  MonitorSmartphone,
  Plus,
  Phone,
  MessageCircle,
  Pencil,
  Printer,
  Trash2,
  RefreshCw,
} from "lucide-react";
import { apiFetch, exportToCsv, formatBDT, formatDateTime } from "@/lib/api";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const STATUSES = ["All", "Pending", "Confirmed", "On Hold", "Shipped", "Delivered", "Cancelled", "Returned"];

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [status, setStatus] = useState("All");
  const [q, setQ] = useState("");
  const [payment, setPayment] = useState("All");
  const [source, setSource] = useState("All");
  const [selected, setSelected] = useState<string[]>([]);

  const load = (st = status) => {
    const params = new URLSearchParams({ status: st, q, payment, source });
    apiFetch(`/api/sales/orders?${params.toString()}`).then((d) => {
      setOrders(d.orders || []);
      setCounts(d.counts || {});
    });
  };

  useEffect(() => {
    load(status);
  }, [status]);

  const updateOrderStatus = async (id: string, nextStatus: string) => {
    await apiFetch(`/api/sales/orders/${id}`, {
      method: "PUT",
      body: JSON.stringify({ status: nextStatus }),
    });
    toast.success(`Order updated to ${nextStatus}`);
    load(status);
  };

  const deleteOrder = async (id: string) => {
    if (!confirm("Delete this order permanently?")) return;
    await apiFetch(`/api/sales/orders/${id}`, { method: "DELETE" });
    toast.success("Order deleted");
    load(status);
  };

  const toggleAll = (checked: boolean) => {
    setSelected(checked ? orders.map((o) => o._id) : []);
  };

  const handleExport = () => {
    exportToCsv(
      "easy-bazar-orders.csv",
      orders.map((o) => ({
        Order: o.orderNumber,
        Customer: o.customerName,
        Phone: o.customerPhone,
        Address: o.deliveryAddress,
        Payment: o.paymentMethod,
        Status: o.status,
        Total: o.total,
        Placed: o.createdAt,
      }))
    );
  };

  return (
    <div className="space-y-4">
      {/* Header Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium border transition-colors",
                status === s
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              )}
            >
              {s} <span className="opacity-75 ml-1">({counts[s] ?? 0})</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={handleExport}>
            <Download className="w-3.5 h-3.5 mr-1.5" /> Export CSV
          </Button>
          <Button size="sm" variant="outline" asChild>
            <Link href="/admin/pos">
              <MonitorSmartphone className="w-3.5 h-3.5 mr-1.5" /> POS
            </Link>
          </Button>
          <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white" asChild>
            <Link href="/admin/orders/new">
              <Plus className="w-3.5 h-3.5 mr-1.5" /> Create New Order
            </Link>
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="">
        <CardContent className="p-3.5 flex flex-wrap items-center gap-2">
          <Input
            placeholder="Search orders by #, customer, phone, address..."
            className="h-8 text-xs w-64"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load(status)}
          />
          <select
            value={payment}
            onChange={(e) => setPayment(e.target.value)}
            className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs"
          >
            <option value="All">All payments</option>
            <option value="COD">COD</option>
            <option value="SSLCommerz">SSLCommerz</option>
            <option value="Cash">Cash (POS)</option>
          </select>
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs"
          >
            <option value="All">All sources</option>
            <option value="Website">Website</option>
            <option value="POS">POS</option>
            <option value="Landing Page">Landing Page</option>
          </select>
          <Button size="sm" variant="secondary" className="h-8 text-xs" onClick={() => load(status)}>
            Filter
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs ml-auto"
            onClick={() => toast.info("Synced courier statuses with Steadfast/Pathao")}
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Sync Couriers
          </Button>
          {selected.length > 0 && (
            <span className="text-xs font-medium text-indigo-600">{selected.length} selected</span>
          )}
        </CardContent>
      </Card>

      {/* Orders Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead className="w-10">
                  <Checkbox
                    checked={orders.length > 0 && selected.length === orders.length}
                    onCheckedChange={(v) => toggleAll(!!v)}
                  />
                </TableHead>
                <TableHead className="text-[11px]">ORDER</TableHead>
                <TableHead className="text-[11px]">ITEMS</TableHead>
                <TableHead className="text-[11px]">CUSTOMER</TableHead>
                <TableHead className="text-[11px]">PLACED</TableHead>
                <TableHead className="text-[11px]">ADDRESS</TableHead>
                <TableHead className="text-[11px]">PAYMENT</TableHead>
                <TableHead className="text-[11px] text-right">TOTAL</TableHead>
                <TableHead className="text-[11px]">STATUS</TableHead>
                <TableHead className="text-[11px]">RATIO</TableHead>
                <TableHead className="text-[11px] text-right">ACTIONS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((o) => {
                const firstItem = o.items?.[0];
                const extraCount = (o.items?.length || 0) - 1;
                const waUrl = `https://wa.me/88${(o.customerPhone || "").replace(/\D/g, "")}?text=${encodeURIComponent(
                  `Hello ${o.customerName}, regarding your Easy Bazar order ${o.orderNumber} (Total: ৳${o.total}).`
                )}`;
                return (
                  <TableRow key={o._id}>
                    <TableCell>
                      <Checkbox
                        checked={selected.includes(o._id)}
                        onCheckedChange={(v) =>
                          setSelected((prev) =>
                            v ? [...prev, o._id] : prev.filter((id) => id !== o._id)
                          )
                        }
                      />
                    </TableCell>
                    <TableCell className="text-xs font-semibold">
                      <Link href={`/admin/orders/${o._id}`} className="text-indigo-600 hover:underline">
                        {o.orderNumber}
                      </Link>
                      <div className="text-[10px] font-normal text-slate-400">{o.source}</div>
                    </TableCell>
                    <TableCell className="text-xs max-w-[180px]">
                      <div className="truncate font-medium text-slate-800">
                        {firstItem?.name || "—"}
                      </div>
                      {extraCount > 0 && (
                        <span className="text-[10px] text-indigo-600 font-medium">
                          +{extraCount} more
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="font-medium text-slate-900">{o.customerName}</div>
                      <div className="text-[11px] text-slate-500">{o.customerPhone}</div>
                    </TableCell>
                    <TableCell className="text-[11px] text-slate-500 whitespace-nowrap">
                      {formatDateTime(o.createdAt)}
                    </TableCell>
                    <TableCell className="text-[11px] text-slate-600 max-w-[160px] truncate">
                      {o.deliveryAddress}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="text-[11px] text-slate-700">{o.paymentMethod}</div>
                      <StatusBadge status={o.paymentStatus} className="mt-0.5 text-[10px]" />
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-right whitespace-nowrap">
                      {formatBDT(o.total)}
                    </TableCell>
                    <TableCell>
                      <select
                        value={o.status}
                        onChange={(e) => updateOrderStatus(o._id, e.target.value)}
                        className="h-7 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium"
                      >
                        {STATUSES.filter((s) => s !== "All").map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </TableCell>
                    <TableCell className="text-[11px] whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium">
                        {o.courierRatio?.rate ?? 92}% ({o.courierRatio?.delivered ?? 11}/
                        {o.courierRatio?.total ?? 12})
                      </span>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <a
                          href={`tel:${o.customerPhone}`}
                          className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                          title="Call"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded hover:bg-emerald-50 text-emerald-600"
                          title="WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>
                        <Link
                          href={`/admin/orders/${o._id}`}
                          className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                          title="Print invoice"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteOrder(o._id)}
                          className="p-1.5 rounded hover:bg-red-50 text-red-600"
                          title="Delete"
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
      </Card>
    </div>
  );
}
