"use client";

import { Card, CardContent, CardHeader, CardTitle, Button, Checkbox } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { apiFetch, formatDateTime } from "@/lib/api";
import { KpiCard } from "@/components/admin/KpiCard";
import { toast } from "sonner";

export default function CachePage() {
  const [data, setData] = useState<any>(null);
  const [deleteOldLogs, setDeleteOldLogs] = useState(false);

  const load = () => apiFetch("/api/system/cache").then(setData);
  useEffect(() => {
    load();
  }, []);

  if (!data) return <div className="text-sm text-slate-500 py-8">Loading cache info...</div>;

  const clearCache = async () => {
    const res = await apiFetch("/api/system/cache/clear", {
      method: "POST",
      body: JSON.stringify({ deleteOldLogs }),
    });
    toast.success(`Cache cleared — now at ${res.version}`);
    load();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <KpiCard label="Cached Entries" value={data.kpis.cachedEntries} />
        <KpiCard label="Uploaded Files" value={data.kpis.uploadedFiles} />
        <KpiCard label="Cache Version" value={data.kpis.cacheVersion} tone="blue" />
        <KpiCard label="Log Entries" value={data.kpis.logEntries} />
      </div>

      <Card className="">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Clear Cache</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            {["Server memory", "Shared version store", "Open browser tabs"].map((layer) => (
              <div key={layer} className="p-2.5 rounded-md bg-slate-50 border border-slate-200 font-medium text-slate-700">
                {layer}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <Checkbox checked={deleteOldLogs} onCheckedChange={(v) => setDeleteOldLogs(!!v)} />
              Also delete old log entries (&gt; 30 days)
            </label>
            <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white" onClick={clearCache}>
              <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Clear cache
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Cache Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between"><span className="text-slate-500">Backend</span><span>{data.details.backend}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Version</span><span>{data.details.version}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Generation</span><span>{data.details.generation}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Process RSS / Heap</span><span>{data.details.rssMb} MB / {data.details.heapMb} MB</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Last Change</span><span>{formatDateTime(data.details.lastChange)}</span></div>
          </CardContent>
        </Card>

        <Card className="">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Storage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between"><span className="text-slate-500">Uploaded Files</span><span>{data.storage.uploadedFiles} ({data.storage.uploadedMb} MB)</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Core Database Records</span><span>{data.storage.coreRecords}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Audit Log Entries</span><span>{data.storage.logEntries}</span></div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
