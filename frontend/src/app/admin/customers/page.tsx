"use client";

import { Card, CardContent, Button, Input, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { Download, MessageCircle, Phone } from "lucide-react";
import { apiFetch, exportToCsv, formatBDT, formatDate } from "@/lib/api";
import { cn } from "@/lib/utils";

export default function CustomersPage() {
  const [sort, setSort] = useState("latest");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<any>({ customers: [], total: 0, page: 1, totalPages: 1 });

  const load = (p = page, s = sort) => {
    const params = new URLSearchParams({ sort: s, q, page: String(p) });
    apiFetch(`/api/sales/customers?${params.toString()}`).then(setData);
  };

  useEffect(() => {
    load(page, sort);
  }, [sort, page]);

  const handleExport = () => {
    exportToCsv(
      "easy-bazar-customers.csv",
      data.customers.map((c: any) => ({
        Name: c.name,
        Phone: c.phone,
        Email: c.email,
        District: c.district,
        Orders: c.totalOrders,
        TotalSpent: c.totalSpent,
      }))
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {[
            { id: "latest", label: "Latest activity" },
            { id: "spent", label: "Highest spent" },
            { id: "orders", label: "Most orders" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSort(t.id);
                setPage(1);
              }}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium border",
                sort === t.id
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-slate-600 border-slate-200"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <Button size="sm" variant="outline" onClick={handleExport}>
          <Download className="w-3.5 h-3.5 mr-1.5" /> Export CSV
        </Button>
      </div>

      <Card className="">
        <CardContent className="p-3.5 flex items-center gap-2">
          <Input
            placeholder="Search by name, phone or email..."
            className="h-8 text-xs w-72"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load(1, sort)}
          />
          <Button size="sm" variant="secondary" className="h-8 text-xs" onClick={() => load(1, sort)}>
            Search
          </Button>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead className="text-[11px]">CUSTOMER</TableHead>
                <TableHead className="text-[11px]">PHONE</TableHead>
                <TableHead className="text-[11px]">EMAIL</TableHead>
                <TableHead className="text-[11px]">DISTRICT</TableHead>
                <TableHead className="text-[11px] text-right">ORDERS</TableHead>
                <TableHead className="text-[11px]">COURIER RATIO</TableHead>
                <TableHead className="text-[11px] text-right">TOTAL SPENT</TableHead>
                <TableHead className="text-[11px]">LAST ORDER</TableHead>
                <TableHead className="text-[11px] text-right">ACTIONS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.customers.map((c: any) => (
                <TableRow key={c._id}>
                  <TableCell className="text-xs font-medium text-slate-900">{c.name}</TableCell>
                  <TableCell className="text-xs text-slate-600">{c.phone}</TableCell>
                  <TableCell className="text-xs text-slate-500">{c.email || "—"}</TableCell>
                  <TableCell className="text-xs">{c.district}</TableCell>
                  <TableCell className="text-xs text-right">{c.totalOrders}</TableCell>
                  <TableCell className="text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium">
                      {c.courierRatio?.rate ?? 90}%
                    </span>
                  </TableCell>
                  <TableCell className="text-xs font-semibold text-right">
                    {formatBDT(c.totalSpent)}
                  </TableCell>
                  <TableCell className="text-[11px] text-slate-500">
                    {formatDate(c.lastOrderAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <a
                        href={`tel:${c.phone}`}
                        className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                      <a
                        href={`https://wa.me/88${(c.phone || "").replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded hover:bg-emerald-50 text-emerald-600"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          Page {data.page} / {data.totalPages} ({data.total} customers)
        </span>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= data.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
