"use client";

import React, { useEffect, useState } from "react";
import { Download, RotateCcw, Search } from "lucide-react";
import { apiFetch, exportToCsv, formatDateTime } from "@/lib/api";
import { KpiCard } from "@/components/admin/KpiCard";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/kit";
import { cn } from "@/lib/utils";

const CHANNEL_STYLE: Record<string, string> = {
  auth: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  orders: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
  security: "bg-rose-50 text-rose-700 border-rose-200/80",
  catalog: "bg-sky-50 text-sky-700 border-sky-200/80",
  settings: "bg-amber-50 text-amber-700 border-amber-200/80",
  admin: "bg-slate-100 text-slate-700 border-slate-200/80",
};

export default function LogsPage() {
  const [data, setData] = useState<any>({
    logs: [],
    kpis: { adminLogins: 0, userActivity: 0, orderEvents: 0, securityEvents: 0 },
    facets: { actions: [], users: [], channels: [] },
  });
  const [q, setQ] = useState("");
  const [action, setAction] = useState("All");
  const [user, setUser] = useState("All");
  const [channel, setChannel] = useState("All");
  const [severity, setSeverity] = useState("All");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const load = (overrides?: Record<string, string>) => {
    const params = new URLSearchParams({
      action: overrides?.action ?? action,
      user: overrides?.user ?? user,
      channel: overrides?.channel ?? channel,
      severity: overrides?.severity ?? severity,
      from: overrides?.from ?? from,
      to: overrides?.to ?? to,
    });
    apiFetch(`/api/system/logs?${params.toString()}`).then(setData);
  };

  useEffect(() => {
    load();
  }, []);

  const resetFilters = () => {
    setQ("");
    setAction("All");
    setUser("All");
    setChannel("All");
    setSeverity("All");
    setFrom("");
    setTo("");
    load({ action: "All", user: "All", channel: "All", severity: "All", from: "", to: "" });
  };

  const visibleLogs = q.trim()
    ? data.logs.filter(
        (l: any) =>
          (l.details || "").toLowerCase().includes(q.toLowerCase()) ||
          (l.user || "").toLowerCase().includes(q.toLowerCase()) ||
          (l.action || "").toLowerCase().includes(q.toLowerCase()) ||
          (l.ipAddress || "").toLowerCase().includes(q.toLowerCase())
      )
    : data.logs;

  const doExport = () =>
    exportToCsv(
      "easy-bazar-logs.csv",
      visibleLogs.map((l: any) => ({
        Time: l.createdAt,
        Channel: l.channel,
        Severity: l.severity,
        Action: l.action,
        Details: l.details,
        User: l.user,
      }))
    );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <KpiCard label="Admin Logins" value={data.kpis.adminLogins} tone="blue" />
        <KpiCard label="User Activity" value={data.kpis.userActivity} />
        <KpiCard label="Order Events" value={data.kpis.orderEvents} tone="emerald" />
        <KpiCard label="Security Events" value={data.kpis.securityEvents} tone="amber" />
      </div>

      {/* 2-Row Filter Card */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                placeholder="Description, user, IP..."
                className="pl-8 h-9 text-xs"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <select
              value={action}
              onChange={(e) => setAction(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
            >
              <option value="All">All actions</option>
              {(data.facets.actions || []).map((a: string) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
            <select
              value={user}
              onChange={(e) => setUser(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
            >
              <option value="All">All users</option>
              {(data.facets.users || []).map((u: string) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
            >
              <option value="All">All channels</option>
              {(data.facets.channels || []).map((c: string) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
            >
              <option value="All">All severities</option>
              <option value="Info">Info</option>
              <option value="Warning">Warning</option>
              <option value="Error">Error</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span>From</span>
              <Input
                type="date"
                className="w-36 h-8 text-xs"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
              <span>To</span>
              <Input
                type="date"
                className="w-36 h-8 text-xs"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2">
              <Button size="sm" onClick={() => load()}>
                Apply filters
              </Button>
              <Button size="sm" variant="outline" onClick={resetFilters}>
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </Button>
              <Button size="sm" variant="outline" onClick={doExport}>
                <Download className="w-3.5 h-3.5" /> CSV
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Log Entries Table */}
      <Card className="overflow-hidden">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold">Log entries</CardTitle>
          <p className="text-xs text-slate-500 mt-0.5">{visibleLogs.length} entries found</p>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>TIME</TableHead>
                  <TableHead>CHANNEL</TableHead>
                  <TableHead>SEVERITY</TableHead>
                  <TableHead>ACTION</TableHead>
                  <TableHead>DETAILS</TableHead>
                  <TableHead>USER</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleLogs.map((l: any) => (
                  <TableRow key={l._id}>
                    <TableCell className="text-[11px] text-slate-500 whitespace-nowrap">
                      {formatDateTime(l.createdAt)}
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-lg text-[11px] font-semibold border capitalize whitespace-nowrap",
                          CHANNEL_STYLE[l.channel] || CHANNEL_STYLE.admin
                        )}
                      >
                        {l.channel === "auth" ? "Admin login" : l.channel}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-md text-[10px] font-bold uppercase",
                          l.severity === "Warning"
                            ? "bg-amber-50 text-amber-700"
                            : l.severity === "Error"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-indigo-50 text-indigo-700"
                        )}
                      >
                        {l.severity || "INFO"}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs font-mono font-semibold text-slate-800 whitespace-nowrap">
                      {l.action}
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">{l.details}</TableCell>
                    <TableCell className="text-xs font-medium text-slate-800 whitespace-nowrap">
                      {l.user}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
