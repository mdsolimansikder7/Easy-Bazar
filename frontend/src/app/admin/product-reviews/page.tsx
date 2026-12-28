"use client";

import { Card, CardContent, Button, Checkbox, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { Check, Star, Trash2, X } from "lucide-react";
import { apiFetch, formatDate } from "@/lib/api";
import { KpiCard } from "@/components/admin/KpiCard";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function ProductReviewsPage() {
  const [status, setStatus] = useState("All");
  const [data, setData] = useState<any>({
    reviews: [],
    kpis: { pending: 0, approved: 0, rejected: 0 },
    settings: { enabled: true, autoApprove: false },
  });

  const load = (st = status) => {
    apiFetch(`/api/content/product-reviews?status=${st}`).then(setData);
  };

  useEffect(() => {
    load(status);
  }, [status]);

  const setReviewStatus = async (id: string, next: string) => {
    await apiFetch(`/api/content/product-reviews/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: next }),
    });
    toast.success(`Review ${next.toLowerCase()}`);
    load(status);
  };

  const saveSettings = async () => {
    await apiFetch("/api/content/product-reviews/settings", {
      method: "PUT",
      body: JSON.stringify(data.settings),
    });
    toast.success("Product review settings saved");
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <KpiCard label="Pending" value={data.kpis.pending} tone="amber" />
        <KpiCard label="Approved" value={data.kpis.approved} tone="emerald" />
        <KpiCard label="Rejected" value={data.kpis.rejected} tone="red" />
      </div>

      <Card className="">
        <CardContent className="p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <Checkbox
                checked={!!data.settings?.enabled}
                onCheckedChange={(v) =>
                  setData({ ...data, settings: { ...data.settings, enabled: !!v } })
                }
              />
              Enable product reviews
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <Checkbox
                checked={!!data.settings?.autoApprove}
                onCheckedChange={(v) =>
                  setData({ ...data, settings: { ...data.settings, autoApprove: !!v } })
                }
              />
              Auto-approve new reviews
            </label>
          </div>
          <Button size="sm" variant="outline" onClick={saveSettings}>
            Save settings
          </Button>
        </CardContent>
      </Card>

      <div className="flex gap-1.5">
        {["All", "Pending", "Approved", "Rejected"].map((s) => (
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

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="text-[11px]">REVIEWER</TableHead>
              <TableHead className="text-[11px]">RATING</TableHead>
              <TableHead className="text-[11px]">STATUS</TableHead>
              <TableHead className="text-[11px]">REVIEW</TableHead>
              <TableHead className="text-[11px]">DATE</TableHead>
              <TableHead className="text-[11px] text-right">ACTIONS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.reviews.map((r: any) => (
              <TableRow key={r._id}>
                <TableCell className="text-xs">
                  <div className="font-medium">{r.reviewerName}</div>
                  <div className="text-[11px] text-slate-400">{r.productName}</div>
                </TableCell>
                <TableCell className="text-xs">
                  <span className="inline-flex items-center gap-0.5 text-amber-500 font-medium">
                    <Star className="w-3.5 h-3.5 fill-amber-400" /> {r.rating}
                  </span>
                </TableCell>
                <TableCell>
                  <StatusBadge status={r.status} />
                </TableCell>
                <TableCell className="text-xs text-slate-600 max-w-md">{r.reviewText}</TableCell>
                <TableCell className="text-[11px] text-slate-500">
                  {formatDate(r.createdAt)}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setReviewStatus(r._id, "Approved")}
                      className="p-1.5 rounded hover:bg-emerald-50 text-emerald-600"
                      title="Approve"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setReviewStatus(r._id, "Rejected")}
                      className="p-1.5 rounded hover:bg-amber-50 text-amber-600"
                      title="Reject"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/content/product-reviews/${r._id}`, {
                          method: "DELETE",
                        });
                        load(status);
                      }}
                      className="p-1.5 rounded hover:bg-red-50 text-red-600"
                      title="Delete"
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
