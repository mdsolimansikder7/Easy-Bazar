"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, Truck } from "lucide-react";
import { apiFetch, formatBDT } from "@/lib/api";
import { getCachedBootstrapSync, getStoreBootstrap } from "@/lib/storeCache";
import { StoreShell } from "@/components/store/StoreShell";
import { Button, Input, Label, Textarea } from "@/components/kit";
import { toast } from "sonner";

export default function PublicOfferLandingPage() {
  const params = useParams<{ slug: string }>();
  const [offer, setOffer] = useState<any>(null);
  const [bootstrap, setBootstrap] = useState<any>(() => getCachedBootstrapSync());
  const [qty, setQty] = useState(1);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryZone, setDeliveryZone] = useState("Inside Dhaka City");
  const [placedOrder, setPlacedOrder] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getStoreBootstrap().then(setBootstrap).catch(() => {});
    try {
      const rawCust = localStorage.getItem("eb_customer");
      if (rawCust) {
        const c = JSON.parse(rawCust);
        if (c?.name) setCustomerName((p) => p || c.name);
        if (c?.phone) setCustomerPhone((p) => p || c.phone);
        if (c?.email) setCustomerEmail(c.email);
        if (c?.address) setDeliveryAddress((p) => p || c.address);
      }
    } catch {
      // ignore
    }
    if (!params?.slug) return;
    apiFetch(`/api/store/offers/${params.slug}`)
      .then((d) => setOffer(d.offer))
      .catch(() => setOffer({ notFound: true }));
  }, [params?.slug]);

  if (!offer) {
    return (
      <StoreShell>
        <div className="p-16 text-center text-sm text-slate-500">Loading offer...</div>
      </StoreShell>
    );
  }

  if (offer.notFound) {
    return (
      <StoreShell>
        <div className="p-16 text-center text-sm text-slate-500">Offer page not found.</div>
      </StoreShell>
    );
  }

  const shippingCfg = bootstrap?.settings?.shipping || { insideDhakaFee: 60, outsideDhakaFee: 120 };
  const codAdvanceOn = !!bootstrap?.settings?.payments?.codAdvanceDelivery;
  const sslOn = !!bootstrap?.settings?.payments?.sslcommerzEnabled;
  const aamarOn = !!bootstrap?.settings?.payments?.aamarpayEnabled;
  const baseDeliveryFee =
    deliveryZone === "Inside Dhaka City"
      ? Number(shippingCfg.insideDhakaFee ?? 60)
      : Number(shippingCfg.outsideDhakaFee ?? 120);

  const price = offer.offerPrice || offer.regularPrice || 0;
  const storeFreeOffer =
    !!shippingCfg.freeDeliveryOfferEnabled &&
    price * qty >= Number(shippingCfg.freeDeliveryMin ?? 0);
  const isFreeDelivery = !!offer.freeDelivery || storeFreeOffer;
  const deliveryFee = isFreeDelivery ? 0 : baseDeliveryFee;
  const total = price * qty + deliveryFee;

  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ order: any }>("/api/store/orders", {
        method: "POST",
        body: JSON.stringify({
          items: [
            {
              productId: offer.linkedProductId || "",
              name: offer.linkedProductName || offer.title,
              qty,
              unitPrice: price,
              image: offer.heroImage || "",
            },
          ],
          customerName,
          customerPhone,
          customerEmail,
          deliveryAddress,
          deliveryZone,
          paymentMethod: "Cash on Delivery (COD)",
          freeDelivery: isFreeDelivery,
        }),
      });

      if (codAdvanceOn && deliveryFee > 0) {
        const chosenGw = sslOn ? "sslcommerz" : aamarOn ? "aamarpay" : null;
        if (!chosenGw) {
          toast.error("Online payment gateway must be active to pay advance delivery charge.");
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
          window.location.href = gw.gatewayUrl;
          return;
        }
      }

      setPlacedOrder(res.order);
      toast.success(`Order ${res.order.orderNumber} placed!`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const accent = offer.accentColor || "#4F46E5";

  return (
    <StoreShell>
      <div className="w-full min-w-0 max-w-4xl mx-auto px-3 sm:px-4 py-5 sm:py-8 space-y-6 sm:space-y-8">
        {/* Hero Funnel Section */}
        <div className="eb-card overflow-hidden">
          <div
            className="px-4 py-2.5 text-center text-xs font-bold text-white"
            style={{ backgroundColor: accent }}
          >
            {offer.heroPillBadge || "Special Limited Offer"}
          </div>
          <div className="p-6 sm:p-10 text-center space-y-4">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{offer.title}</h1>
            {offer.headlinePart1 && (
              <p className="text-sm text-slate-600">
                {[offer.headlinePart1, offer.headlinePart2, offer.headlinePart3]
                  .filter(Boolean)
                  .join(" ")}
              </p>
            )}
            {offer.heroImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={offer.heroImage}
                alt={offer.title}
                className="mx-auto max-h-80 rounded-2xl object-contain border border-slate-100"
              />
            )}
            <div className="flex items-center justify-center gap-3">
              {offer.regularPrice > price && (
                <span className="text-base line-through text-slate-400">
                  {formatBDT(offer.regularPrice)}
                </span>
              )}
              <span className="text-3xl font-bold" style={{ color: accent }}>
                {formatBDT(price)}
              </span>
              {offer.discountPillText && (
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                  {offer.discountPillText}
                </span>
              )}
            </div>
            <div className="flex items-center justify-center gap-4 text-xs text-slate-600">
              {offer.freeDelivery && (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                  <Truck className="w-4 h-4" /> Free Delivery
                </span>
              )}
              <span className="inline-flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-4 h-4 text-indigo-600" /> Cash on Delivery
              </span>
            </div>
          </div>
        </div>

        {/* Inline Order Form */}
        <div className="eb-card p-6 sm:p-8">
          {placedOrder ? (
            <div className="text-center py-6 space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h2 className="text-xl font-bold text-slate-900">
                Order {placedOrder.orderNumber} Confirmed!
              </h2>
              <p className="text-xs text-slate-500">
                Total Payable: <strong>{formatBDT(placedOrder.total)}</strong> (Cash on Delivery)
              </p>
            </div>
          ) : (
            <form onSubmit={submitOrder} className="space-y-4">
              <div className="text-center space-y-1">
                <h2 className="text-lg font-bold text-slate-900">
                  {offer.checkoutTitle || "Complete Your Order"}
                </h2>
                <p className="text-xs text-slate-500">
                  অর্ডার করতে আপনার নাম, মোবাইল নম্বর ও ঠিকানা নিচে লিখুন
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <Label>Full Name *</Label>
                  <Input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Phone Number *</Label>
                  <Input
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <Label>Email Address (for Confirmation &amp; Invoice)</Label>
                  <Input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@gmail.com"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <Label>Full Delivery Address *</Label>
                  <Textarea
                    required
                    rows={2}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Quantity</Label>
                  <Input
                    type="number"
                    min={1}
                    value={qty}
                    onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Delivery Zone</Label>
                  <select
                    value={deliveryZone}
                    onChange={(e) => setDeliveryZone(e.target.value)}
                    className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
                  >
                    <option value="Inside Dhaka City">
                      Inside Dhaka ({isFreeDelivery ? "Free" : `৳${shippingCfg.insideDhakaFee ?? 60}`})
                    </option>
                    <option value="Outside Dhaka City">
                      Outside Dhaka ({isFreeDelivery ? "Free" : `৳${shippingCfg.outsideDhakaFee ?? 120}`})
                    </option>
                  </select>
                </div>
              </div>
              {codAdvanceOn && deliveryFee > 0 && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  অর্ডার কনফার্ম করতে ডেলিভারি চার্জ (<strong>{formatBDT(deliveryFee)}</strong>) আগে অনলাইনে পেমেন্ট করতে হবে। বাকি <strong>{formatBDT(price * qty)}</strong> ডেলিভারির সময় ক্যাশে দেবেন।
                </div>
              )}
              <Button
                type="submit"
                size="lg"
                className="w-full text-white"
                style={{ backgroundColor: accent }}
                disabled={submitting}
              >
                {submitting
                  ? "Processing..."
                  : codAdvanceOn && deliveryFee > 0
                  ? `Pay Delivery Charge (${formatBDT(deliveryFee)}) & Confirm COD`
                  : `${offer.ctaText || "Order Now"} — ${formatBDT(total)}`}
              </Button>
            </form>
          )}
        </div>
      </div>
    </StoreShell>
  );
}
