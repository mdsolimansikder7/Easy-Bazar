"use client";

import { Card, CardContent, Button, Input, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { Download, Minus, Plus } from "lucide-react";
import { apiFetch, exportToCsv, formatBDT } from "@/lib/api";
import { KpiCard } from "@/components/admin/KpiCard";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function InventoryPage() {
  const [data, setData] = useState<any>({
    kpis: { totalProducts: 0, unitsInStock: 0, lowStockCount: 0, outOfStockCount: 0 },
    products: [],
  });
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");

  const load = (t = tab) => {
    const params = new URLSearchParams({ tab: t, q });
    apiFetch(`/api/catalog/inventory?${params.toString()}`).then(setData);
  };

  useEffect(() => {
    load(tab);
  }, [tab]);

  const adjustStock = async (id: string, stock: number) => {
    const next = Math.max(0, stock);
    await apiFetch(`/api/catalog/inventory/${id}/stock`, {
      method: "PATCH",
      body: JSON.stringify({ stock: next }),
    });
    toast.success("Stock updated");
    load(tab);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <KpiCard label="Total Products" value={data.kpis.totalProducts} />
        <KpiCard label="Units In Stock" value={data.kpis.unitsInStock} tone="blue" />
        <KpiCard label="Low Stock Alert" value={data.kpis.lowStockCount} sub="≤ 5 units" tone="amber" />
        <KpiCard label="Out Of Stock" value={data.kpis.outOfStockCount} tone="red" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "All Products" },
            { id: "in_stock", label: "In Stock" },
            { id: "low_stock", label: "Low Stock" },
            { id: "out_of_stock", label: "Out of Stock" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium border",
                tab === t.id
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-slate-600 border-slate-200"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Input
            placeholder="Search product name or SKU..."
            className="h-8 text-xs w-56"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load(tab)}
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              exportToCsv(
                "easy-bazar-inventory.csv",
                data.products.map((p: any) => ({
                  Name: p.name,
                  SKU: p.sku,
                  Price: p.salePrice || p.regularPrice,
                  Stock: p.stock,
                }))
              )
            }
          >
            <Download className="w-3.5 h-3.5 mr-1.5" /> Export CSV
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="text-[11px]">PRODUCT</TableHead>
              <TableHead className="text-[11px]">CATEGORY</TableHead>
              <TableHead className="text-[11px] text-right">UNIT PRICE</TableHead>
              <TableHead className="text-[11px]">STOCK STATUS</TableHead>
              <TableHead className="text-[11px] text-right">QUICK ADJUST STOCK</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.products.map((p: any) => {
              const st = p.stock <= 0 ? "Out of Stock" : p.stock <= 5 ? "Low Stock" : "In Stock";
              return (
                <TableRow key={p._id}>
                  <TableCell className="text-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200/70 overflow-hidden flex items-center justify-center shrink-0">
                        {p.images?.[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.images[0]}
                            alt={p.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400">IMG</span>
                        )}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900">{p.name}</div>
                        <div className="text-[11px] text-slate-400">{p.sku || p._id.slice(-6)}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">
                    {(p.categories || [])[0] || "—"}
                  </TableCell>
                  <TableCell className="text-xs font-medium text-right">
                    {formatBDT(p.salePrice || p.regularPrice)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      status={st === "In Stock" ? "Active" : st === "Low Stock" ? "Pending" : "Cancelled"}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-7 w-7"
                        onClick={() => adjustStock(p._id, (p.stock || 0) - 1)}
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="w-10 text-center text-xs font-semibold">{p.stock}</span>
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-7 w-7"
                        onClick={() => adjustStock(p._id, (p.stock || 0) + 1)}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
