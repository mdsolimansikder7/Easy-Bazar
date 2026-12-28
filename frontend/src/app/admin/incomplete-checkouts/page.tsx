"use client";

import { Card, CardContent, Input, Button, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { ArrowRightCircle, MessageCircle, Phone, Trash2 } from "lucide-react";
import { apiFetch, formatBDT, formatDateTime } from "@/lib/api";
import { KpiCard } from "@/components/admin/KpiCard";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { toast } from "sonner";

export default function IncompleteCheckoutsPage() {
  const [data, setData] = useState<any>({
    items: [],
    kpis: { incompleteCount: 0, recoverableValue: 0, convertedCount: 0 },
  });
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("All");

  const load = () => {
    const params = new URLSearchParams({ q, status });
    apiFetch(`/api/sales/incomplete-checkouts?${params.toString()}`).then(setData);
  };

  useEffect(() => {
    load();
  }, [status]);

  const convert = async (id: string) => {
    const res = await apiFetch(`/api/sales/incomplete-checkouts/${id}/convert`, {
      method: "POST",
    });
    toast.success(`Converted to Order ${res.order.orderNumber}`);
    load();
  };

  const remove = async (id: string) => {
    await apiFetch(`/api/sales/incomplete-checkouts/${id}`, { method: "DELETE" });
    toast.success("Removed checkout");
    load();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <KpiCard label="Incomplete" value={data.kpis.incompleteCount} tone="amber" />
        <KpiCard
          label="Recoverable Value"
          value={formatBDT(data.kpis.recoverableValue)}
          tone="blue"
        />
        <KpiCard label="Converted" value={data.kpis.convertedCount} tone="emerald" />
      </div>

      <Card className="">
        <CardContent className="p-3.5 flex flex-wrap items-center gap-2">
          <Input
            placeholder="Search name, phone, checkout ID..."
            className="h-8 text-xs w-64"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs"
          >
            <option value="All">All checkouts</option>
            <option value="Not ordered yet">Not ordered yet</option>
            <option value="Converted">Converted</option>
          </select>
          <Button size="sm" variant="secondary" className="h-8 text-xs" onClick={load}>
            Filter
          </Button>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead className="text-[11px]">CHECKOUT ID</TableHead>
                <TableHead className="text-[11px]">CUSTOMER</TableHead>
                <TableHead className="text-[11px]">RATIO</TableHead>
                <TableHead className="text-[11px]">PRODUCTS</TableHead>
                <TableHead className="text-[11px] text-right">TOTAL</TableHead>
                <TableHead className="text-[11px]">SOURCE</TableHead>
                <TableHead className="text-[11px]">LAST ACTIVITY</TableHead>
                <TableHead className="text-[11px]">STATUS</TableHead>
                <TableHead className="text-[11px] text-right">ACTIONS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((ic: any) => (
                <TableRow key={ic._id}>
                  <TableCell className="text-xs font-semibold text-indigo-600">
                    {ic.checkoutId}
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="font-medium">{ic.customerName}</div>
                    <div className="text-[11px] text-slate-500">{ic.customerPhone}</div>
                  </TableCell>
                  <TableCell className="text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium">
                      {ic.courierRatio?.rate ?? 88}%
                    </span>
                  </TableCell>
                  <TableCell className="text-xs">
                    {ic.items?.[0]?.name || "—"}
                    {ic.items?.length > 1 && ` +${ic.items.length - 1}`}
                  </TableCell>
                  <TableCell className="text-xs font-semibold text-right">
                    {formatBDT(ic.total)}
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">{ic.source}</TableCell>
                  <TableCell className="text-[11px] text-slate-500">
                    {formatDateTime(ic.lastActivityAt)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={ic.status} />
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <a
                        href={`tel:${ic.customerPhone}`}
                        className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                      <a
                        href={`https://wa.me/88${(ic.customerPhone || "").replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded hover:bg-emerald-50 text-emerald-600"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                      {ic.status !== "Converted" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-[11px] px-2"
                          onClick={() => convert(ic._id)}
                        >
                          <ArrowRightCircle className="w-3.5 h-3.5 mr-1" /> Convert
                        </Button>
                      )}
                      <button
                        type="button"
                        onClick={() => remove(ic._id)}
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
        </div>
      </Card>
    </div>
  );
}
