"use client";

import { Card, CardContent, CardHeader, CardTitle, Button, Input, Tabs, TabsContent, TabsList, TabsTrigger, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/kit";
import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { apiFetch, formatBDT } from "@/lib/api";
import { KpiCard } from "@/components/admin/KpiCard";
import { StatusBadge } from "@/components/admin/StatusBadge";

const PRESETS = [
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 days" },
  { id: "14d", label: "Last 14 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "this_month", label: "This month" },
  { id: "last_month", label: "Last month" },
  { id: "all", label: "All time" },
];

export default function ReportsPage() {
  const [preset, setPreset] = useState("30d");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<any>(null);

  const load = (p = preset, f = from, t = to) => {
    const params = new URLSearchParams({ preset: p });
    if (p === "custom" && f) params.set("from", f);
    if (p === "custom" && t) params.set("to", t);
    apiFetch(`/api/overview/reports?${params.toString()}`).then(setData);
  };

  useEffect(() => {
    load("30d");
  }, []);

  if (!data) return <div className="text-sm text-slate-500 py-8">Loading reports...</div>;

  return (
    <div className="space-y-5">
      {/* Date Presets & Custom Range */}
      <Card className="">
        <CardContent className="p-4 flex flex-wrap items-center gap-2 justify-between">
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <Button
                key={p.id}
                size="sm"
                variant={preset === p.id ? "default" : "outline"}
                className={preset === p.id ? "bg-indigo-600 hover:bg-indigo-700 text-white" : ""}
                onClick={() => {
                  setPreset(p.id);
                  load(p.id);
                }}
              >
                {p.label}
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Input
              type="date"
              className="h-8 text-xs w-36"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
            <Input
              type="date"
              className="h-8 text-xs w-36"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setPreset("custom");
                load("custom", from, to);
              }}
            >
              Apply
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <KpiCard label="Revenue" value={formatBDT(data.kpis.revenue)} tone="blue" />
        <KpiCard label="Average Order Value" value={formatBDT(data.kpis.avgOrderValue)} />
        <KpiCard label="Discounts Given" value={formatBDT(data.kpis.discountsGiven)} tone="amber" />
        <KpiCard
          label="Delivery Collected"
          value={formatBDT(data.kpis.deliveryCollected)}
          tone="emerald"
        />
      </div>

      {/* 5 Report Tabs */}
      <Tabs defaultValue="sales" className="space-y-4">
        <TabsList>
          <TabsTrigger value="sales">Sales</TabsTrigger>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="customers">Customers</TabsTrigger>
          <TabsTrigger value="products">Products</TabsTrigger>
        </TabsList>

        <TabsContent value="sales" className="space-y-4">
          <Card className="">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Revenue per day</CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.revenuePerDay}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: any) => [formatBDT(Number(v)), "Revenue"]} />
                  <Bar dataKey="revenue" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Sales by status</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-[11px]">STATUS</TableHead>
                      <TableHead className="text-[11px] text-right">ORDERS</TableHead>
                      <TableHead className="text-[11px] text-right">REVENUE</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.salesByStatus.map((row: any) => (
                      <TableRow key={row.status}>
                        <TableCell>
                          <StatusBadge status={row.status} />
                        </TableCell>
                        <TableCell className="text-xs text-right">{row.orders}</TableCell>
                        <TableCell className="text-xs font-medium text-right">
                          {formatBDT(row.revenue)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card className="">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Sales by delivery zone</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-[11px]">DELIVERY ZONE</TableHead>
                      <TableHead className="text-[11px] text-right">ORDERS</TableHead>
                      <TableHead className="text-[11px] text-right">REVENUE</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.salesByZone.map((row: any) => (
                      <TableRow key={row.zone}>
                        <TableCell className="text-xs font-medium">{row.zone}</TableCell>
                        <TableCell className="text-xs text-right">{row.orders}</TableCell>
                        <TableCell className="text-xs font-medium text-right">
                          {formatBDT(row.revenue)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="revenue">
          <Card className="">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Daily Revenue Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[11px]">DATE</TableHead>
                    <TableHead className="text-[11px] text-right">ORDERS</TableHead>
                    <TableHead className="text-[11px] text-right">REVENUE</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.revenuePerDay.map((d: any) => (
                    <TableRow key={d.date}>
                      <TableCell className="text-xs">{d.label}</TableCell>
                      <TableCell className="text-xs text-right">{d.orders}</TableCell>
                      <TableCell className="text-xs font-semibold text-right">
                        {formatBDT(d.revenue)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="orders">
          <Card className="">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Orders by Status</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[11px]">STATUS</TableHead>
                    <TableHead className="text-[11px] text-right">COUNT</TableHead>
                    <TableHead className="text-[11px] text-right">VALUE</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.salesByStatus.map((row: any) => (
                    <TableRow key={row.status}>
                      <TableCell>
                        <StatusBadge status={row.status} />
                      </TableCell>
                      <TableCell className="text-xs text-right">{row.orders}</TableCell>
                      <TableCell className="text-xs font-semibold text-right">
                        {formatBDT(row.revenue)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="customers">
          <Card className="">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Top Customers in Period</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[11px]">CUSTOMER</TableHead>
                    <TableHead className="text-[11px]">PHONE</TableHead>
                    <TableHead className="text-[11px] text-right">ORDERS</TableHead>
                    <TableHead className="text-[11px] text-right">TOTAL SPENT</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.topCustomers.map((c: any) => (
                    <TableRow key={c.phone + c.customer}>
                      <TableCell className="text-xs font-medium">{c.customer}</TableCell>
                      <TableCell className="text-xs text-slate-600">{c.phone}</TableCell>
                      <TableCell className="text-xs text-right">{c.orders}</TableCell>
                      <TableCell className="text-xs font-semibold text-right">
                        {formatBDT(c.totalSpent)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="products">
          <Card className="">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Top Products in Period</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[11px]">PRODUCT</TableHead>
                    <TableHead className="text-[11px] text-right">QTY SOLD</TableHead>
                    <TableHead className="text-[11px] text-right">REVENUE</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.topProducts.map((p: any) => (
                    <TableRow key={p.product}>
                      <TableCell className="text-xs font-medium">{p.product}</TableCell>
                      <TableCell className="text-xs text-right">{p.qtySold}</TableCell>
                      <TableCell className="text-xs font-semibold text-right">
                        {formatBDT(p.revenue)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
