"use client";

import React, { useEffect, useState } from "react";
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
      <div className="max-w-[1320px] mx-auto px-4 py-6 space-y-10">
        {/* Main 2-Column Product Card */}
        <div className="eb-card p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Image */}
          <div className="lg:col-span-5 relative aspect-square rounded-2xl bg-slate-50 border border-slate-100 overflow-hidden flex items-center justify-center">
            {discountPct > 0 && (
              <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-bold shadow">
                Save {discountPct}%
              </span>
            )}
            {product.images?.[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.images[0]}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <Package className="w-16 h-16 text-slate-300" />
            )}
          </div>

          {/* Right Product Info */}
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{product.name}</h1>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product._id)}
                  className={cn(
                    "shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer",
                    isWished
                      ? "bg-rose-50 border-rose-200 text-rose-600"
                      : "bg-white border-slate-200 text-slate-600 hover:border-rose-200 hover:text-rose-600"
                  )}
                >
                  <Heart className={cn("w-4 h-4", isWished && "fill-rose-500 text-rose-600")} />
                  <span>{isWished ? "Saved" : "Add to Wishlist"}</span>
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1 text-amber-500 font-semibold">
                  <Star className="w-4 h-4 fill-amber-400" /> {avgRating} ({reviews.length} Reviews)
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

            <div className="flex items-baseline gap-2.5 sm:gap-3">
              <span className="text-2xl sm:text-3xl font-bold text-indigo-600">{formatBDT(sellPrice)}</span>
              {hasDiscount && (
                <span className="text-sm sm:text-base line-through text-slate-400">
                  {formatBDT(product.regularPrice)}
                </span>
              )}
            </div>

            {product.shortDescription && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-700 leading-relaxed">
                {product.shortDescription}
              </div>
            )}

            {/* Variant Selector */}
            {product.variations?.[0]?.options?.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-800">
                  {product.variations[0].groupName}:{" "}
                  <span className="text-indigo-600">{selectedVariant?.name}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.variations[0].options.map((opt: any) => (
                    <button
                      key={opt.name}
                      type="button"
                      onClick={() => setSelectedVariant(opt)}
                      className={cn(
                        "px-4 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer",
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

            {/* Qty + Add To Cart */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-11 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-bold">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="w-10 h-11 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <Button
                size="lg"
                className="flex-1 h-11"
                disabled={product.stock <= 0}
                onClick={handleAddToCart}
              >
                <ShoppingCart className="w-4 h-4" /> ADD TO CART
              </Button>
            </div>

            {/* Express Order Row: Buy Now + WhatsApp + Call */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
              <Button
                size="lg"
                className="col-span-2 sm:flex-1 h-11 bg-[#0E1525] hover:bg-slate-800 text-white"
                disabled={product.stock <= 0}
                onClick={handleBuyNow}
              >
                BUY NOW
              </Button>
              <a
                href={waLink}
                target="_blank"
                rel="noreferrer"
                className="h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </a>
              <a
                href="tel:+8801711000000"
                className="h-11 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Phone className="w-4 h-4" /> Call
              </a>
            </div>

            {/* Meta Row */}
            {product.brand && (
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs">
                <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
                  Brand: {product.brand}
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              {reviews.length === 0 ? (
                <p className="text-xs text-slate-500">No reviews yet. Be the first to review!</p>
              ) : (
                reviews.map((r: any) => (
                  <div key={r._id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">{r.reviewerName}</span>
                      <span className="text-[11px] text-slate-400">{formatDate(r.createdAt)}</span>
                    </div>
                    <div className="flex gap-0.5 text-amber-400">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-amber-400" />
                      ))}
                    </div>
                    <p className="text-xs text-slate-700">{r.reviewText}</p>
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

            <form onSubmit={submitReview} className="space-y-3 p-4 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="text-sm font-bold text-slate-900">Submit Your Review</div>
              <div className="space-y-1">
                <Label>Your Rating (1–5)</Label>
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1">
                <Label>Your Name *</Label>
                <Input
                  required
                  value={reviewForm.reviewerName}
                  onChange={(e) => setReviewForm({ ...reviewForm, reviewerName: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Your Review *</Label>
                <Textarea
                  required
                  rows={3}
                  value={reviewForm.reviewText}
                  onChange={(e) => setReviewForm({ ...reviewForm, reviewText: e.target.value })}
                />
              </div>
              <Button type="submit" size="sm">
                Submit Review
              </Button>
            </form>
          </div>
        </section>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Related Products</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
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
