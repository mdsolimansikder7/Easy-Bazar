"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Search, Truck } from "lucide-react";
import { apiFetch, formatBDT, formatDateTime } from "@/lib/api";
import { StoreShell } from "@/components/store/StoreShell";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Button, Input } from "@/components/kit";
import { toast } from "sonner";

function TrackOrderContent() {
  const params = useSearchParams();
  const initialNo = params.get("orderNo") || params.get("id") || params.get("order") || "";
  const [orderNo, setOrderNo] = useState(initialNo);
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const searchOrder = async (num = orderNo) => {
    if (!num.trim()) return;
    setLoading(true);
    try {
      const res = await apiFetch<{ order: any }>(
        `/api/store/orders/track/${encodeURIComponent(num.trim())}`
      );
      setOrder(res.order);
    } catch (err: any) {
      setOrder(null);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialNo) {
      setOrderNo(initialNo);
      searchOrder(initialNo);
    }
  }, [initialNo]);

  return (
    <StoreShell>
      <div className="w-full min-w-0 max-w-3xl mx-auto px-3 sm:px-4 py-6 sm:py-10 space-y-6">
        <div className="eb-card p-6 sm:p-8 text-center space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold">
            ● LIVE ORDER TRACKING
          </span>
          <h1 className="text-2xl font-bold text-slate-900">Track Your Order</h1>
          <p className="text-xs text-slate-500">
            Real-time updates on your Easy Bazar shipment progress
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              searchOrder();
            }}
            className="flex gap-2 max-w-md mx-auto pt-2"
          >
            <Input
              value={orderNo}
              onChange={(e) => setOrderNo(e.target.value)}
              placeholder="ORDER ID (e.g. EB-1001)"
              className="h-10"
            />
            <Button type="submit" className="h-10 px-5" disabled={loading}>
              <Search className="w-4 h-4" /> {loading ? "..." : "Search"}
            </Button>
          </form>
        </div>

        {order && (
          <div className="eb-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <div className="text-lg font-bold text-slate-900">{order.orderNumber}</div>
                <div className="text-xs text-slate-500">
                  Placed on {formatDateTime(order.createdAt)} • {order.customerName}
                </div>
              </div>
              <StatusBadge status={order.status} className="text-xs px-3 py-1" />
            </div>

            {order.courier?.consignmentId && (
              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200/80 flex items-center gap-3 text-xs">
                <Truck className="w-5 h-5 text-indigo-600 shrink-0" />
                <div>
                  <div className="font-bold text-indigo-900">
                    Courier: {order.courier.provider}
                  </div>
                  <div className="text-indigo-700">
                    Tracking ID: {order.courier.consignmentId} ({order.courier.status})
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Status Timeline
              </div>
              {(order.statusHistory || []).map((h: any, i: number) => (
                <div key={i} className="flex items-start gap-3 text-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-slate-900">{h.status}</div>
                    <div className="text-slate-500">{h.note}</div>
                  </div>
                  <span className="text-[11px] text-slate-400">{formatDateTime(h.at)}</span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-2 text-xs">
              <div className="font-bold text-slate-800">Items</div>
              {(order.items || []).map((it: any, i: number) => (
                <div key={i} className="flex justify-between text-slate-600">
                  <span>
                    {it.name} × {it.qty}
                  </span>
                  <span className="font-semibold text-slate-900">{formatBDT(it.subtotal)}</span>
                </div>
              ))}
              <div className="flex justify-between pt-2 border-t border-slate-100 font-bold text-sm text-slate-900">
                <span>Total</span>
                <span className="text-indigo-600">{formatBDT(order.total)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </StoreShell>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Loading...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
