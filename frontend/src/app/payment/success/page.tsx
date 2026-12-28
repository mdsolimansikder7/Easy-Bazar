"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  MapPin,
  Package,
  Printer,
  ShieldCheck,
  ShoppingBag,
  Truck,
  User,
} from "lucide-react";
import { StoreShell } from "@/components/store/StoreShell";
import { Button } from "@/components/kit";
import { apiFetch, formatBDT, formatDate } from "@/lib/api";
import { getCachedBootstrapSync, getStoreBootstrap } from "@/lib/storeCache";
import { printBrandedReceipt } from "@/lib/printReceipt";
import { useCart } from "@/context/CartContext";

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const { clearCart } = useCart();

  const orderNo = searchParams.get("orderNo") || "";
  const gateway = searchParams.get("gateway") || "Online Payment";
  const isAdvanceMode = searchParams.get("mode") === "delivery_advance";

  const [order, setOrder] = useState<any>(null);
  const [storeSettings, setStoreSettings] = useState<any>(() => getCachedBootstrapSync()?.settings);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clearCart();
    getStoreBootstrap()
      .then((b) => setStoreSettings(b?.settings))
      .catch(() => {});
    if (!orderNo) {
      setLoading(false);
      return;
    }
    apiFetch<{ order: any }>(`/api/store/orders/track/${encodeURIComponent(orderNo)}`)
      .then((res) => setOrder(res.order))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [orderNo]);

  const gatewayLabel =
    gateway.toLowerCase() === "sslcommerz"
      ? "SSLCommerz"
      : gateway.toLowerCase() === "aamarpay"
      ? "aamarPay"
      : order?.paymentMethod || "Online Payment";

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="eb-card p-6 sm:p-9 space-y-6">
        {/* Success Header */}
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto ring-8 ring-emerald-50/60">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" /> Payment Verified &amp; Confirmed
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Payment Successful!
          </h1>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            ধন্যবাদ! আপনার অনলাইন পেমেন্ট সফলভাবে সম্পন্ন হয়েছে এবং অর্ডারটি কনফার্ম করা হয়েছে।
            শীঘ্রই আপনার ঠিকানায় ডেলিভারি করা হবে।
          </p>
        </div>

        {/* Receipt Summary */}
        {loading ? (
          <div className="p-6 text-center text-xs text-slate-500">Loading receipt details...</div>
        ) : order ? (
          <div className="space-y-5">
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200/80 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <div className="text-[11px] text-slate-400">Order ID</div>
                <div className="font-bold text-indigo-700 mt-0.5">{order.orderNumber}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Gateway</div>
                <div className="font-semibold text-slate-800 mt-0.5">{gatewayLabel}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Payment Status</div>
                <div className="font-bold text-emerald-600 mt-0.5">
                  {isAdvanceMode || order.paymentStatus === "Partial"
                    ? "Advance Delivery Paid"
                    : order.paymentStatus || "Paid"}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">
                  {isAdvanceMode || order.paymentStatus === "Partial" ? "Paid Now / COD Due" : "Total Paid"}
                </div>
                <div className="font-bold text-slate-900 mt-0.5">
                  {isAdvanceMode || order.paymentStatus === "Partial"
                    ? `${formatBDT(order.paidAmount || order.deliveryCharge)} / ${formatBDT(order.due || 0)}`
                    : formatBDT(order.total)}
                </div>
              </div>
            </div>

            {/* Ordered Items */}
            <div className="rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500 flex justify-between">
                <span>Ordered Items</span>
                <span>{formatDate(order.createdAt)}</span>
              </div>
              {(order.items || []).map((it: any, i: number) => (
                <div key={i} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                      {it.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={it.image} alt={it.name} className="w-full h-full object-cover" />
                      ) : (
                        <Package className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 truncate">{it.name}</div>
                      <div className="text-[11px] text-slate-500">
                        Qty: {it.qty} × {formatBDT(it.unitPrice)}
                      </div>
                    </div>
                  </div>
                  <div className="font-bold text-slate-900 shrink-0">
                    {formatBDT(it.subtotal || it.qty * it.unitPrice)}
                  </div>
                </div>
              ))}
              <div className="px-4 py-3 bg-slate-50/60 space-y-1 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span>{formatBDT(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Delivery Charge</span>
                  <span>{order.deliveryCharge === 0 ? "Free" : formatBDT(order.deliveryCharge)}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Discount</span>
                    <span>-{formatBDT(order.discount)}</span>
                  </div>
                )}
                {isAdvanceMode || order.paymentStatus === "Partial" ? (
                  <div className="pt-1.5 border-t border-slate-200/70 space-y-1">
                    <div className="flex justify-between font-semibold text-slate-800">
                      <span>Total Order Bill</span>
                      <span>{formatBDT(order.total)}</span>
                    </div>
                    <div className="flex justify-between font-semibold text-emerald-700">
                      <span>Advance Delivery Paid ({gatewayLabel})</span>
                      <span>{formatBDT(order.paidAmount || order.deliveryCharge)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-sm text-amber-700 pt-1 border-t border-dashed border-slate-200">
                      <span>Due on Delivery (COD)</span>
                      <span>
                        {formatBDT(
                          order.due ??
                            Math.max(0, Number(order.total || 0) - Number(order.paidAmount || order.deliveryCharge || 0))
                        )}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-between font-bold text-sm text-slate-900 pt-1.5 border-t border-slate-200/70">
                    <span>Total Paid</span>
                    <span className="text-emerald-600">{formatBDT(order.total)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Delivery Info */}
            <div className="p-4 rounded-2xl bg-indigo-50/40 border border-indigo-100 flex items-start gap-2.5 text-xs">
              <MapPin className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-semibold text-slate-900">
                  {order.customerName} • {order.customerPhone}
                </div>
                <div className="text-slate-600">
                  {order.deliveryAddress} ({order.deliveryZone})
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 text-center text-xs text-slate-600">
            Order Reference: <strong className="text-slate-900">{orderNo || "Confirmed"}</strong> ({gatewayLabel})
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 print:hidden">
          {orderNo && (
            <Button asChild>
              <Link href={`/track/order?orderNo=${encodeURIComponent(orderNo)}`}>
                <Truck className="w-4 h-4" /> Track Order
              </Link>
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => printBrandedReceipt(order, storeSettings, gatewayLabel)}
            disabled={!order}
          >
            <Printer className="w-4 h-4" /> Print Receipt
          </Button>
          <Button variant="outline" asChild>
            <Link href="/account">
              <User className="w-4 h-4" /> My Dashboard
            </Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link href="/shop">
              <ShoppingBag className="w-4 h-4" /> Continue Shopping
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <StoreShell>
      <Suspense fallback={<div className="py-16 text-center text-xs text-slate-500">Loading receipt...</div>}>
        <PaymentSuccessContent />
      </Suspense>
    </StoreShell>
  );
}
