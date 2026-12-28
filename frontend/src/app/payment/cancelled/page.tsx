"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Home, RefreshCw } from "lucide-react";
import { StoreShell } from "@/components/store/StoreShell";
import { Button } from "@/components/kit";

function PaymentCancelledContent() {
  const sp = useSearchParams();
  const orderNo = sp.get("orderNo") || "";

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="eb-card p-8 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto ring-8 ring-amber-50/60">
          <AlertCircle className="w-9 h-9" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-bold text-slate-900">Payment Cancelled</h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            আপনি পেমেন্ট প্রক্রিয়াটি বাতিল করেছেন। চাইলে আবার চেকআউটে গিয়ে অর্ডার সম্পন্ন করতে পারেন।
          </p>
          {orderNo && (
            <p className="text-xs font-semibold text-slate-700 pt-1">Order ID: {orderNo}</p>
          )}
        </div>
        <div className="flex flex-wrap justify-center gap-2.5 pt-2">
          <Button asChild>
            <Link href="/checkout">
              <RefreshCw className="w-4 h-4" /> Return to Checkout
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/">
              <Home className="w-4 h-4" /> Back to Home
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function PaymentCancelledPage() {
  return (
    <StoreShell>
      <Suspense fallback={<div className="py-16 text-center text-xs text-slate-500">Loading...</div>}>
        <PaymentCancelledContent />
      </Suspense>
    </StoreShell>
  );
}
