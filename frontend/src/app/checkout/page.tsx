"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Minus, Package, Plus, Printer, ShoppingBag, Trash2, Truck } from "lucide-react";
import { apiFetch, formatBDT } from "@/lib/api";
import { getCachedBootstrapSync, getStoreBootstrap } from "@/lib/storeCache";
import { printBrandedReceipt } from "@/lib/printReceipt";
import { StoreShell } from "@/components/store/StoreShell";
import { useCart } from "@/context/CartContext";
import { Button, Checkbox, Input, Label, Textarea } from "@/components/kit";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function CheckoutPage() {
  const { items, subtotal, updateQty, removeItem, clearCart } = useCart();
  const [bootstrap, setBootstrap] = useState<any>(() => getCachedBootstrapSync());

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [deliveryZone, setDeliveryZone] = useState("Inside Dhaka City");
  const [paymentMethod, setPaymentMethod] = useState("Cash on Delivery (COD)");
  const [advanceGateway, setAdvanceGateway] = useState<"sslcommerz" | "aamarpay">("sslcommerz");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [agreed, setAgreed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<any>(null);

  useEffect(() => {
    getStoreBootstrap().then((b) => {
      setBootstrap(b);
      const codOn = b?.settings?.payments?.codEnabled !== false;
      const sslOn = !!b?.settings?.payments?.sslcommerzEnabled;
      const aamarOn = !!b?.settings?.payments?.aamarpayEnabled;
      if (!sslOn && aamarOn) setAdvanceGateway("aamarpay");
      if (!codOn) {
        if (sslOn) setPaymentMethod("SSLCommerz Online Payment");
        else if (aamarOn) setPaymentMethod("aamarPay Online Payment");
      }
    }).catch(() => {});

    if (typeof window !== "undefined") {
      try {
        const rawCust = localStorage.getItem("eb_customer");
        if (rawCust) {
          const c = JSON.parse(rawCust);
          if (c?.name) setCustomerName((prev) => prev || c.name);
          if (c?.phone) setCustomerPhone((prev) => prev || c.phone);
          if (c?.email) setCustomerEmail(c.email);
          if (c?.address) setDeliveryAddress((prev) => prev || c.address);
        }
      } catch {
        // ignore
      }

      const sp = new URLSearchParams(window.location.search);
      const payStatus = sp.get("payment");
      const orderNo = sp.get("orderNo");
      if (payStatus === "success" && orderNo) {
        apiFetch<{ order: any }>(`/api/store/orders/track/${encodeURIComponent(orderNo)}`)
          .then((res) => {
            setPlacedOrder(res.order);
            clearCart();
            toast.success(`Payment successful for order ${orderNo}!`);
          })
          .catch(() => {});
      } else if (payStatus === "failed") {
        toast.error("SSLCommerz payment failed. Please try again.");
      } else if (payStatus === "cancelled") {
        toast.info("SSLCommerz payment was cancelled.");
      }
    }
  }, []);

  const shippingCfg = bootstrap?.settings?.shipping || {
    insideDhakaFee: 60,
    outsideDhakaFee: 120,
    freeDeliveryMin: 2000,
    insideDhakaEta: "24 hours",
    outsideDhakaEta: "48–72 hours",
  };
  const checkoutCfg = bootstrap?.settings?.checkout || {};

  const freeOfferEnabled = !!shippingCfg.freeDeliveryOfferEnabled;
  const freeMin = Number(shippingCfg.freeDeliveryMin ?? 0);
  const baseFee =
    deliveryZone === "Inside Dhaka City"
      ? Number(shippingCfg.insideDhakaFee ?? 60)
      : Number(shippingCfg.outsideDhakaFee ?? 120);
  const isFreeDelivery = freeOfferEnabled && subtotal >= freeMin;
  const deliveryCharge = isFreeDelivery ? 0 : baseFee;
  const discount = appliedCoupon?.discount || 0;
  const total = Math.max(0, subtotal + deliveryCharge - discount);
  const sslOn = !!bootstrap?.settings?.payments?.sslcommerzEnabled;
  const aamarOn = !!bootstrap?.settings?.payments?.aamarpayEnabled;
  const codAdvanceRequired =
    paymentMethod === "Cash on Delivery (COD)" &&
    !!bootstrap?.settings?.payments?.codAdvanceDelivery &&
    deliveryCharge > 0;

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const res = await apiFetch<{ code: string; discount: number }>("/api/store/coupons/validate", {
        method: "POST",
        body: JSON.stringify({ code: couponInput, subtotal }),
      });
      setAppliedCoupon({ code: res.code, discount: res.discount });
      toast.success(`Coupon ${res.code} applied (-${formatBDT(res.discount)})`);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!items.length) return toast.error("Your cart is empty");
    if (!agreed) return toast.error("Please agree to Terms & Conditions");
    setSubmitting(true);
    try {
      const res = await apiFetch<{ order: any }>("/api/store/orders", {
        method: "POST",
        body: JSON.stringify({
          items,
          customerName,
          customerPhone,
          customerEmail,
          deliveryAddress,
          deliveryZone,
          customerNote,
          paymentMethod,
          couponCode: appliedCoupon?.code || "",
          discount,
        }),
      });

      // Sync phone & address back to logged-in customer profile so Dashboard shows orders immediately
      try {
        const rawCust = localStorage.getItem("eb_customer");
        if (rawCust) {
          const parsed = JSON.parse(rawCust);
          const merged = {
            ...parsed,
            name: parsed.name || customerName,
            phone: customerPhone.trim() || parsed.phone || "",
            address: deliveryAddress.trim() || parsed.address || "",
          };
          localStorage.setItem("eb_customer", JSON.stringify(merged));
          window.dispatchEvent(new Event("eb-customer-updated"));
        }
      } catch {
        // ignore
      }

      if (codAdvanceRequired) {
        const chosenGw =
          advanceGateway === "aamarpay" && aamarOn
            ? "aamarpay"
            : sslOn
            ? "sslcommerz"
            : aamarOn
            ? "aamarpay"
            : null;

        if (!chosenGw) {
          toast.error(
            "Online payment gateway (SSLCommerz or aamarPay) must be enabled in Admin Integrations to collect advance delivery charge."
          );
          return;
        }

        const gw = await apiFetch<{ gatewayUrl: string }>(
          `/api/store/payments/${chosenGw}/init`,
          {
            method: "POST",
            body: JSON.stringify({
              orderNumber: res.order.orderNumber,
              frontendOrigin: window.location.origin,
              mode: "delivery_advance",
            }),
          }
        );
        if (gw?.gatewayUrl) {
          clearCart();
          window.location.href = gw.gatewayUrl;
          return;
        }
      }

      if (paymentMethod === "SSLCommerz Online Payment") {
        const gw = await apiFetch<{ gatewayUrl: string }>("/api/store/payments/sslcommerz/init", {
          method: "POST",
          body: JSON.stringify({
            orderNumber: res.order.orderNumber,
            frontendOrigin: window.location.origin,
          }),
        });
        if (gw?.gatewayUrl) {
          clearCart();
          window.location.href = gw.gatewayUrl;
          return;
        }
      }

      if (paymentMethod === "aamarPay Online Payment") {
        const gw = await apiFetch<{ gatewayUrl: string }>("/api/store/payments/aamarpay/init", {
          method: "POST",
          body: JSON.stringify({
            orderNumber: res.order.orderNumber,
            frontendOrigin: window.location.origin,
          }),
        });
        if (gw?.gatewayUrl) {
          clearCart();
          window.location.href = gw.gatewayUrl;
          return;
        }
      }

      setPlacedOrder(res.order);
      clearCart();
      toast.success(`Order ${res.order.orderNumber} placed successfully!`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <StoreShell bootstrapData={bootstrap}>
        <div className="max-w-lg mx-auto px-4 py-14">
          <div className="eb-card p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">
              {checkoutCfg.codHeadline || "Order Placed Successfully!"}
            </h1>
            <p className="text-xs text-slate-500 leading-relaxed">
              {checkoutCfg.codMessage ||
                "Thank you for shopping with Easy Bazar. Your order is confirmed and will be delivered shortly."}
            </p>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 text-xs space-y-2 text-left">
              <div className="flex justify-between">
                <span className="text-slate-500">Order Number</span>
                <span className="font-bold text-slate-900">{placedOrder.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Method</span>
                <span className="font-semibold text-slate-800">{placedOrder.paymentMethod}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200/70">
                <span className="text-slate-500">Total Payable</span>
                <span className="text-base font-bold text-indigo-600">
                  {formatBDT(placedOrder.total)}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5 pt-2">
              <Button asChild>
                <Link href={`/track/order?orderNo=${encodeURIComponent(placedOrder.orderNumber)}`}>
                  <Truck className="w-4 h-4" /> Track Order
                </Link>
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  printBrandedReceipt(placedOrder, bootstrap?.settings, placedOrder.paymentMethod)
                }
              >
                <Printer className="w-4 h-4" /> Print Receipt
              </Button>
              <Button variant="outline" asChild>
                <Link href="/shop">
                  <ShoppingBag className="w-4 h-4" /> Continue Shopping
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </StoreShell>
    );
  }

  return (
    <StoreShell bootstrapData={bootstrap}>
      <form
        onSubmit={placeOrder}
        className="w-full min-w-0 max-w-[1200px] mx-auto px-3 sm:px-4 pt-5 pb-10 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start"
      >
        {/* Left Column: Steps 1, 2, 3 */}
        <div className="lg:col-span-7 min-w-0 space-y-4 sm:space-y-5">
          {/* 1 Delivery Information */}
          <div className="eb-card p-4 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                1
              </span>
              <h2 className="text-base font-bold text-slate-900">Delivery Information</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <Label>Your full name *</Label>
                <Input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="আপনার নাম লিখুন"
                />
              </div>
              <div className="space-y-1">
                <Label>Phone number *</Label>
                <Input
                  required
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <Label>Email address (for Invoice)</Label>
                <Input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@gmail.com"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <Label>Full delivery address *</Label>
                <Textarea
                  required
                  rows={2}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House #, Road #, Area, District"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <Label>Order notes (optional)</Label>
                <Input
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder="Special instructions for the delivery rider"
                />
              </div>
            </div>
          </div>

          {/* 2 Delivery Zone */}
          <div className="eb-card p-4 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                2
              </span>
              <h2 className="text-base font-bold text-slate-900">Delivery Zone</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  id: "Inside Dhaka City",
                  label: "Inside Dhaka",
                  eta: shippingCfg.insideDhakaEta || "24 hours",
                  fee: shippingCfg.insideDhakaFee ?? 60,
                },
                {
                  id: "Outside Dhaka City",
                  label: "Outside Dhaka",
                  eta: shippingCfg.outsideDhakaEta || "48–72 hours",
                  fee: shippingCfg.outsideDhakaFee ?? 120,
                },
              ].map((z) => {
                const active = deliveryZone === z.id;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setDeliveryZone(z.id)}
                    className={cn(
                      "p-4 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer",
                      active
                        ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    )}
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">{z.label}</div>
                      <div className="text-[11px] text-slate-500">{z.eta}</div>
                    </div>
                    <span className="text-sm font-bold text-indigo-700">{formatBDT(z.fee)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 Payment Method */}
          <div className="eb-card p-4 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                3
              </span>
              <h2 className="text-base font-bold text-slate-900">Payment Method</h2>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {bootstrap?.settings?.payments?.codEnabled !== false && (
                <div
                  onClick={() => setPaymentMethod("Cash on Delivery (COD)")}
                  className={cn(
                    "p-4 rounded-xl border text-left transition-all cursor-pointer space-y-2.5",
                    paymentMethod === "Cash on Delivery (COD)"
                      ? "border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-500/20"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        Cash on Delivery (COD)
                      </span>
                      {bootstrap?.settings?.payments?.codAdvanceDelivery && deliveryCharge > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                          Advance Delivery: {formatBDT(deliveryCharge)}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      {bootstrap?.settings?.payments?.codAdvanceDelivery && deliveryCharge > 0
                        ? `অর্ডার কনফার্ম করতে শুধু ডেলিভারি চার্জ (${formatBDT(
                            deliveryCharge
                          )}) আগে অনলাইনে পেমেন্ট করতে হবে। বাকি ${formatBDT(
                            Math.max(0, total - deliveryCharge)
                          )} ডেলিভারির সময় ক্যাশে দেবেন।`
                        : "Pay cash when you receive the product at your doorstep."}
                    </div>
                  </div>

                  {codAdvanceRequired && sslOn && aamarOn && (
                    <div
                      className="pt-2 border-t border-indigo-200/60 flex flex-wrap items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="text-[11px] font-semibold text-slate-700">
                        Pay delivery charge via:
                      </span>
                      <button
                        type="button"
                        onClick={() => setAdvanceGateway("sslcommerz")}
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer",
                          advanceGateway === "sslcommerz"
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-white text-slate-700 border-slate-200"
                        )}
                      >
                        SSLCommerz
                      </button>
                      <button
                        type="button"
                        onClick={() => setAdvanceGateway("aamarpay")}
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer",
                          advanceGateway === "aamarpay"
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-white text-slate-700 border-slate-200"
                        )}
                      >
                        aamarPay
                      </button>
                    </div>
                  )}
                </div>
              )}

              {bootstrap?.settings?.payments?.sslcommerzEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("SSLCommerz Online Payment")}
                  className={cn(
                    "p-4 rounded-xl border text-left transition-all cursor-pointer",
                    paymentMethod === "SSLCommerz Online Payment"
                      ? "border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-500/20"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      SSLCommerz Online Payment
                    </span>
                    {bootstrap?.settings?.payments?.sslcommerzSandbox && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                        Sandbox
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Pay securely via bKash, Nagad, Rocket, Visa, or MasterCard.
                  </div>
                </button>
              )}

              {bootstrap?.settings?.payments?.aamarpayEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("aamarPay Online Payment")}
                  className={cn(
                    "p-4 rounded-xl border text-left transition-all cursor-pointer",
                    paymentMethod === "aamarPay Online Payment"
                      ? "border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-500/20"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      aamarPay Online Payment
                    </span>
                    {bootstrap?.settings?.payments?.aamarpaySandbox && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                        Sandbox
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Pay instantly via bKash, Nagad, Rocket, Upay, Visa, or MasterCard.
                  </div>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: 4 Review Your Order */}
        <div className="lg:col-span-5 eb-card p-6 space-y-4 sticky top-24">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
              4
            </span>
            <h2 className="text-base font-bold text-slate-900">Review Your Order</h2>
          </div>

          <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
            {items.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No items in cart.{" "}
                <Link href="/shop" className="text-indigo-600 font-semibold hover:underline">
                  Shop now
                </Link>
              </div>
            ) : (
              items.map((it) => (
                <div key={it.productId + (it.variant || "")} className="py-3 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg bg-slate-50 border border-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                    {it.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={it.image} alt={it.name} className="w-full h-full object-cover" />
                    ) : (
                      <Package className="w-4 h-4 text-slate-300" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">{it.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {it.variant ? `${it.variant} • ` : ""}
                      {formatBDT(it.unitPrice)}
                    </div>
                    <div className="mt-1 inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateQty(it.productId, it.variant, -1)}
                        aria-label="Decrease quantity"
                        className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-5 text-center text-xs font-semibold">{it.qty}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(it.productId, it.variant, 1)}
                        aria-label="Increase quantity"
                        className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-bold text-slate-900">
                      {formatBDT(it.unitPrice * it.qty)}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(it.productId, it.variant)}
                      aria-label={`Remove ${it.name}`}
                      className="text-slate-400 hover:text-rose-600 mt-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Coupon Code */}
          {bootstrap?.settings?.couponSettings?.showCouponBoxAtCheckout !== false && (
            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <Input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Coupon code (e.g. EASY10)"
                className="text-xs uppercase"
              />
              <Button type="button" variant="outline" onClick={applyCoupon}>
                Apply
              </Button>
            </div>
          )}

          {/* Totals */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-semibold">{formatBDT(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Delivery Charge</span>
              <span className="font-semibold">
                {deliveryCharge === 0 ? "FREE" : formatBDT(deliveryCharge)}
              </span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Discount ({appliedCoupon?.code})</span>
                <span>-{formatBDT(discount)}</span>
              </div>
            )}
            <div className="flex justify-between items-center pt-2 border-t border-slate-200/80 text-sm">
              <span className="font-bold text-slate-900">Total</span>
              <span className="text-xl font-bold text-indigo-600">{formatBDT(total)}</span>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
            <Checkbox checked={agreed} onCheckedChange={(v) => setAgreed(!!v)} />I agree to the{" "}
            <Link href="/page/return-policy" className="text-indigo-600 hover:underline">
              Terms &amp; Privacy Policy
            </Link>
          </label>

          <Button type="submit" size="lg" className="w-full" disabled={submitting || !items.length}>
            {submitting
              ? "Processing..."
              : codAdvanceRequired
              ? `Pay Delivery Charge (${formatBDT(deliveryCharge)}) & Confirm COD`
              : `Place Order · ${formatBDT(total)}`}
          </Button>

          <div className="text-center">
            <Link href="/shop" className="text-xs font-medium text-slate-500 hover:text-indigo-600">
              ← Continue Shopping
            </Link>
          </div>
        </div>
      </form>
    </StoreShell>
  );
}
