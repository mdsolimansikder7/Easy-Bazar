"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Heart,
  MessageCircle,
  Minus,
  Package,
  Phone,
  Plus,
  ShoppingCart,
  Star,
} from "lucide-react";
import { apiFetch, formatBDT, formatDate } from "@/lib/api";
import { StoreShell } from "@/components/store/StoreShell";
import { ProductCard } from "@/components/store/ProductCard";
import { useCart } from "@/context/CartContext";
import { Button, Input, Label, Tabs, TabsContent, TabsList, TabsTrigger, Textarea } from "@/components/kit";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { addItem, wishlist, toggleWishlist } = useCart();

  const [data, setData] = useState<any>(null);
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [reviewForm, setReviewForm] = useState({ reviewerName: "", rating: 5, reviewText: "" });

  const load = () => {
    if (!params?.slug) return;
    apiFetch(`/api/store/products/${params.slug}`).then((d) => {
      setData(d);
      const firstOpt = d.product?.variations?.[0]?.options?.[0];
      if (firstOpt) setSelectedVariant(firstOpt);
    });
  };

  useEffect(() => {
    load();
  }, [params?.slug]);

  if (!data?.product) {
    return (
      <StoreShell>
        <div className="max-w-[1320px] mx-auto px-4 py-16 text-center text-sm text-slate-500">
          Loading product details...
        </div>
      </StoreShell>
    );
  }

  const { product, reviews = [], related = [] } = data;
  const images: string[] = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
  const mainImg = images[activeImg] || images[0] || "";
  const sellPrice = selectedVariant?.price || product.salePrice || product.regularPrice || 0;
  const hasDiscount = product.regularPrice > sellPrice;
  const discountPct = hasDiscount
    ? Math.round(((product.regularPrice - sellPrice) / product.regularPrice) * 100)
    : 0;
  const isWished = wishlist.includes(product._id);
  const avgRating = reviews.length
    ? (reviews.reduce((s: number, r: any) => s + r.rating, 0) / reviews.length).toFixed(1)
    : "5.0";

  const handleAddToCart = () => {
    addItem(
      {
        productId: product._id,
        slug: product.slug,
        name: product.name,
        variant: selectedVariant?.name || "",
        image: product.images?.[0] || "",
        unitPrice: sellPrice,
      },
      qty
    );
  };

  const handleBuyNow = () => {
    handleAddToCart();
    router.push("/checkout");
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ message: string }>(`/api/store/products/${product.slug}/reviews`, {
      method: "POST",
      body: JSON.stringify(reviewForm),
    });
    toast.success(res.message);
    setReviewForm({ reviewerName: "", rating: 5, reviewText: "" });
    load();
  };

  const waLink = `https://wa.me/8801711000000?text=${encodeURIComponent(
    `Assalamu Alaikum, I want to order "${product.name}"${selectedVariant ? ` (${selectedVariant.name})` : ""} × ${qty} — ${formatBDT(sellPrice * qty)}.`
  )}`;

  return (
    <StoreShell>
      <div className="w-full min-w-0 max-w-[1320px] mx-auto px-2.5 sm:px-4 py-2 sm:py-6 space-y-4 sm:space-y-10">
        {/* Compact Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-500 px-0.5">
          <Link href="/" className="hover:text-indigo-600">Home</Link>
          <span>&gt;</span>
          <Link href="/shop" className="hover:text-indigo-600">Products</Link>
          <span className="hidden sm:inline">&gt;</span>
          <span className="hidden sm:inline text-slate-800 font-medium truncate">{product.name}</span>
        </nav>

        {/* Main 2-Column Product Card — Compact above-the-fold layout on mobile */}
        <div className="eb-card p-3 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-8">
          {/* Left Image Gallery (with thumbnail strip when multiple images exist) */}
          <div className="lg:col-span-5 flex gap-2">
            {images.length > 1 && (
              <div className="flex flex-col gap-1.5 w-12 sm:w-16 shrink-0">
                {images.slice(0, 4).map((src, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImg(idx)}
                    aria-label={`View image ${idx + 1}`}
                    className={cn(
                      "w-12 h-12 sm:w-16 sm:h-16 rounded-lg overflow-hidden border bg-slate-50 cursor-pointer transition-all",
                      activeImg === idx
                        ? "border-indigo-600 ring-1 ring-indigo-600"
                        : "border-slate-200 hover:border-slate-300"
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`${product.name} ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
            <div className="relative flex-1 h-[clamp(195px,33svh,290px)] sm:h-auto sm:aspect-square rounded-xl sm:rounded-2xl bg-slate-50 border border-slate-100 overflow-hidden flex items-center justify-center">
              {discountPct > 0 && (
                <span className="absolute top-2.5 right-2.5 sm:top-4 sm:left-4 sm:right-auto px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-rose-600 text-white text-[10.5px] sm:text-xs font-bold shadow">
                  Save {discountPct}%
                </span>
              )}
              {mainImg ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={mainImg}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Package className="w-14 h-14 sm:w-16 sm:h-16 text-slate-300" />
              )}
            </div>
          </div>

          {/* Right Product Info */}
          <div className="lg:col-span-7 space-y-2.5 sm:space-y-5">
            <div className="space-y-1 sm:space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h1 className="text-[15.5px] sm:text-2xl font-bold text-slate-900 leading-snug">
                  {product.name}
                </h1>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product._id)}
                  aria-label={isWished ? "Remove from wishlist" : "Add to wishlist"}
                  className={cn(
                    "shrink-0 inline-flex items-center gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full border text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer",
                    isWished
                      ? "bg-rose-50 border-rose-200 text-rose-600"
                      : "bg-white border-slate-200 text-slate-600 hover:border-rose-200 hover:text-rose-600"
                  )}
                >
                  <Heart className={cn("w-3.5 h-3.5 sm:w-4 sm:h-4", isWished && "fill-rose-500 text-rose-600")} />
                  <span className="hidden sm:inline">{isWished ? "Saved" : "Add to Wishlist"}</span>
                </button>
              </div>

              {/* Price Row directly under title on mobile */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 pt-0.5">
                <span className="text-lg sm:text-3xl font-bold text-indigo-600">
                  {formatBDT(sellPrice)}
                </span>
                {hasDiscount && (
                  <>
                    <span className="text-xs sm:text-base line-through text-slate-400">
                      {formatBDT(product.regularPrice)}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] sm:text-xs font-bold">
                      Save {discountPct}%
                    </span>
                  </>
                )}
              </div>

              {/* Compact meta strip (desktop full, mobile ultra-slim) */}
              <div className="hidden sm:flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1">
                <span className="inline-flex items-center gap-1 text-amber-500 font-semibold">
                  <Star className="w-4 h-4 fill-amber-400" /> {avgRating} ({reviews.length}{" "}
                  {reviews.length === 1 ? "Review" : "Reviews"})
                </span>
                {product.sku && <span>• SKU: {product.sku}</span>}
                <span
                  className={cn(
                    "font-semibold",
                    product.stock > 0 ? "text-emerald-600" : "text-rose-600"
                  )}
                >
                  • {product.stock > 0 ? `In Stock (${product.stock})` : "Out of Stock"}
                </span>
              </div>
            </div>

            {product.shortDescription && (
              <div className="hidden sm:block p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-700 leading-relaxed">
                {product.shortDescription}
              </div>
            )}

            {/* Variant Selector */}
            {product.variations?.[0]?.options?.length > 0 && (
              <div className="space-y-1.5 sm:space-y-2">
                <div className="text-[11px] sm:text-xs font-bold text-slate-800">
                  {product.variations[0].groupName}:{" "}
                  <span className="text-indigo-600">{selectedVariant?.name}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {product.variations[0].options.map((opt: any) => (
                    <button
                      key={opt.name}
                      type="button"
                      onClick={() => setSelectedVariant(opt)}
                      className={cn(
                        "px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold border transition-all cursor-pointer",
                        selectedVariant?.name === opt.name
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                          : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300"
                      )}
                    >
                      {opt.name} — {formatBDT(opt.price)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity Stepper */}
            <div className="flex items-center justify-between sm:justify-start gap-3 pt-0.5">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-bold text-slate-700">Quantity:</span>
                <div className="inline-flex items-center rounded-lg sm:rounded-xl border border-slate-200 bg-white">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-8 h-8 sm:w-9 sm:h-10 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 sm:w-10 text-center text-xs sm:text-sm font-bold">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => q + 1)}
                    aria-label="Increase quantity"
                    className="w-8 h-8 sm:w-9 sm:h-10 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <span
                className={cn(
                  "sm:hidden text-[11px] font-semibold",
                  product.stock > 0 ? "text-emerald-600" : "text-rose-600"
                )}
              >
                {product.stock > 0 ? `In Stock (${product.stock})` : "Out of Stock"}
              </span>
            </div>

            {/* 2x2 Action Button Grid — Scales cleanly across all phones (320px to 430px+) */}
            <div className="grid grid-cols-2 gap-1.5 min-[375px]:gap-2 sm:gap-2.5 pt-0.5">
              <Button
                size="lg"
                className="h-9.5 sm:h-11 text-[10.5px] min-[375px]:text-[11.5px] sm:text-sm px-1.5 min-[375px]:px-2 sm:px-4"
                disabled={product.stock <= 0}
                onClick={handleAddToCart}
              >
                <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> ADD TO CART
              </Button>
              <Button
                size="lg"
                className="h-9.5 sm:h-11 text-[10.5px] min-[375px]:text-[11.5px] sm:text-sm px-1.5 min-[375px]:px-2 sm:px-4 bg-[#0E1525] hover:bg-slate-800 text-white"
                disabled={product.stock <= 0}
                onClick={handleBuyNow}
              >
                BUY NOW
              </Button>
              <a
                href={waLink}
                target="_blank"
                rel="noreferrer"
                className="h-9.5 sm:h-11 px-1.5 min-[375px]:px-2 sm:px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] min-[375px]:text-[11px] sm:text-sm font-semibold inline-flex items-center justify-center gap-1 min-[375px]:gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> Order On WhatsApp
              </a>
              <a
                href="tel:+8801711000000"
                className="h-9.5 sm:h-11 px-1.5 min-[375px]:px-2 sm:px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[10px] min-[375px]:text-[11px] sm:text-sm font-semibold inline-flex items-center justify-center gap-1 min-[375px]:gap-1.5 whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> Call For Order
              </a>
            </div>

            {/* Meta Row */}
            {(product.brand || product.sku) && (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-[11px] sm:text-xs">
                {product.brand && (
                  <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
                    Brand: {product.brand}
                  </span>
                )}
                {product.sku && (
                  <span className="sm:hidden px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                    SKU: {product.sku}
                  </span>
                )}
                <span className="sm:hidden inline-flex items-center gap-1 text-amber-500 font-semibold ml-auto">
                  <Star className="w-3.5 h-3.5 fill-amber-400" /> {avgRating} ({reviews.length})
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Description Section */}
        <section className="eb-card p-5 sm:p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-900 pb-2.5 border-b border-slate-100">
            Description
          </h2>
          <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
            {product.description ||
              product.shortDescription ||
              "100% pure, authentic product sourced directly by Easy Bazar."}
          </div>
        </section>

        {/* Customer Reviews Section (Always visible below Description) */}
        <section className="eb-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              Customer Reviews ({reviews.length})
            </h2>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {avgRating} / 5.0
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-8 space-y-3">
              {reviews.length === 0 ? (
                <p className="text-xs text-slate-500">
                  এখনো কোনো রিভিউ নেই। এই পণ্যটি কিনে ডেলিভারি পাওয়ার পর প্রথম রিভিউ দিন!
                </p>
              ) : (
                reviews.map((r: any) => (
                  <div key={r._id} className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{r.reviewerName}</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-semibold">
                          ✓ Verified Purchase
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">{formatDate(r.createdAt)}</span>
                    </div>
                    <div className="flex gap-0.5 text-amber-400">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                      ))}
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{r.reviewText}</p>
                    {Array.isArray(r.images) && r.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1.5">
                        {r.images.map((imgUrl: string, idx: number) => (
                          <a
                            key={idx}
                            href={imgUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200 bg-white block hover:opacity-90"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={imgUrl}
                              alt="Customer review photo"
                              className="w-full h-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Verified Buyers Only Notice Card */}
            <div className="md:col-span-4 p-5 rounded-2xl bg-indigo-50/50 border border-indigo-100 space-y-3">
              <div className="text-sm font-bold text-slate-900">
                Verified Buyer Reviews Only
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                শুধুমাত্র এই পণ্যটি কিনে <strong>Delivered</strong> হওয়ার পর আপনার{" "}
                <strong>Customer Dashboard → My Orders</strong> থেকে ছবি ও রেটিংসহ রিভিউ দিতে পারবেন।
              </p>
              <Button size="sm" asChild className="w-full">
                <Link href="/account">Go to My Orders →</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Related Products</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
              {related.slice(0, 4).map((p: any) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </StoreShell>
  );
}
