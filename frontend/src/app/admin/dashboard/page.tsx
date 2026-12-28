"use client";

import { Card, CardContent, CardHeader, CardTitle, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/kit";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bell, Package, ShoppingBag, TrendingUp } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { apiFetch, formatBDT, formatDateTime } from "@/lib/api";
import { KpiCard } from "@/components/admin/KpiCard";
import { StatusBadge } from "@/components/admin/StatusBadge";

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/overview/dashboard")
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <div className="text-sm text-slate-500 py-10">Loading dashboard metrics...</div>;
  }

  const { kpis, salesChart14d, topProducts, recentOrders, notifications } = data;
  const chartTotal = salesChart14d.reduce((s: number, d: any) => s + d.revenue, 0);
  const chartOrders = salesChart14d.reduce((s: number, d: any) => s + d.orders, 0);

  return (
    <div className="space-y-6">
      {/* 12 KPI Stat Cards (4x3 grid) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
        <KpiCard
          label="Sales Today"
          value={formatBDT(kpis.salesToday)}
          sub={`${kpis.salesTodayCount} orders`}
          tone="blue"
        />
        <KpiCard label="Revenue Today" value={formatBDT(kpis.revenueToday)} tone="emerald" />
        <KpiCard
          label="Sales (30 Days)"
          value={formatBDT(kpis.sales30d)}
          sub={`${kpis.sales30dCount} orders`}
        />
        <KpiCard label="Revenue (30 Days)" value={formatBDT(kpis.revenue30d)} tone="emerald" />
        <KpiCard
          label="Sales (7 Days)"
          value={formatBDT(kpis.sales7d)}
          sub={`${kpis.sales7dCount} orders`}
        />
        <KpiCard label="Revenue (7 Days)" value={formatBDT(kpis.revenue7d)} />
        <KpiCard label="In Courier (Shipped)" value={kpis.inCourier} tone="blue" />
        <KpiCard label="Pending Orders" value={kpis.pendingOrders} tone="amber" />
        <KpiCard label="Delivered (30D)" value={kpis.delivered30d} tone="emerald" />
        <KpiCard label="Cancelled (30D)" value={kpis.cancelled30d} tone="red" />
        <KpiCard label="Low Stock" value={kpis.lowStock} tone="amber" sub="≤ 5 units" />
        <KpiCard label="Out of Stock" value={kpis.outOfStock} tone="red" />
      </div>

      {/* Chart + Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                Sales — last 14 days
              </CardTitle>
              <p className="text-xs text-slate-500 mt-0.5">
                {formatBDT(chartTotal)} across {chartOrders} orders
              </p>
            </div>
            <Link
              href="/admin/reports"
              className="text-xs font-medium text-indigo-600 hover:underline flex items-center gap-1"
            >
              Full reports <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesChart14d}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip
                  formatter={(val: any) => [formatBDT(Number(val)), "Sales"]}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="revenue" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Package className="w-4 h-4 text-indigo-600" />
              Top products (30 days)
            </CardTitle>
            <Link href="/admin/products" className="text-xs text-indigo-600 hover:underline">
              All products
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {topProducts.length === 0 ? (
              <div className="text-xs text-slate-500 py-6 text-center">No sales yet</div>
            ) : (
              topProducts.map((p: any, idx: number) => (
                <div
                  key={p.name}
                  className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 last:border-0 last:pb-0"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 truncate">{p.name}</div>
                      <div className="text-[11px] text-slate-500">{p.qty} pcs sold</div>
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-slate-900 shrink-0">
                    {formatBDT(p.revenue)}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders + Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-indigo-600" />
              Recent orders
            </CardTitle>
            <Link href="/admin/orders" className="text-xs text-indigo-600 hover:underline">
              All orders
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/70">
                    <TableHead className="text-[11px]">ORDER</TableHead>
                    <TableHead className="text-[11px]">CUSTOMER</TableHead>
                    <TableHead className="text-[11px]">STATUS</TableHead>
                    <TableHead className="text-[11px] text-right">TOTAL</TableHead>
                    <TableHead className="text-[11px] text-right">PLACED</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentOrders.map((o: any) => (
                    <TableRow key={o._id}>
                      <TableCell className="text-xs font-medium">
                        <Link
                          href={`/admin/orders/${o._id}`}
                          className="text-indigo-600 hover:underline"
                        >
                          {o.orderNumber}
                        </Link>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-medium text-slate-900">{o.customerName}</div>
                        <div className="text-[11px] text-slate-500">{o.customerPhone}</div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={o.status} />
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-right">
                        {formatBDT(o.total)}
                      </TableCell>
                      <TableCell className="text-[11px] text-slate-500 text-right">
                        {formatDateTime(o.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card className="">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-indigo-600" />
              Notifications
            </CardTitle>
            <Link href="/admin/notifications" className="text-xs text-indigo-600 hover:underline">
              All
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {notifications.map((n: any) => (
              <div
                key={n._id}
                className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/70 space-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-900">{n.title}</span>
                  {n.total > 0 && (
                    <span className="text-xs font-semibold text-indigo-600">
                      {formatBDT(n.total)}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600">{n.message}</p>
                <div className="text-[10px] text-slate-400">{formatDateTime(n.createdAt)}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
