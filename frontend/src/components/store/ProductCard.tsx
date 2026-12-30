"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Package, ShoppingCart, Star } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatBDT } from "@/lib/api";
import { cn } from "@/lib/utils";

export function ProductCard({
  product,
  horizontal = false,
  shopSettings,
  primaryColor,
}: {
  product: any;
  horizontal?: boolean;
  shopSettings?: any;
  primaryColor?: string;
}) {
  const router = useRouter();
  const { addItem, wishlist, toggleWishlist } = useCart();
  const isWished = wishlist.includes(product._id);
  const isBangla = (shopSettings?.buttonLanguage || "").includes("Bangla");
  const isBuyNowPrimary = shopSettings?.cardButtonAction === "Buy Now";
  const addLabel = isBangla ? "কার্টে যোগ করুন" : "Add To Cart";
  const buyLabel = isBangla ? "এখনই কিনুন" : "Buy Now";
  const accent = primaryColor || "#4F46E5";

  const sellPrice = product.salePrice || product.regularPrice || 0;
  const hasDiscount = product.salePrice && product.regularPrice > product.salePrice;
  const discountPct = hasDiscount
    ? Math.round(((product.regularPrice - product.salePrice) / product.regularPrice) * 100)
    : 0;
  const img = product.images?.[0] || "";
  const defaultVariant = product.variations?.[0]?.options?.[0]?.name || "";

  const handleAdd = () => {
    addItem({
      productId: product._id,
      slug: product.slug,
      name: product.name,
      variant: defaultVariant,
      image: img,
      unitPrice: sellPrice,
    });
  };

  const handleBuyNow = () => {
    handleAdd();
    router.push("/checkout");
  };

  if (horizontal) {
    return (
      <div className="eb-card eb-card-hover p-3 sm:p-4 flex flex-row gap-3 sm:gap-4 relative">
        <button
          type="button"
          onClick={() => toggleWishlist(product._id)}
          aria-label={isWished ? "Remove from wishlist" : "Add to wishlist"}
          className={cn(
            "absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-10 w-7 h-7 rounded-full bg-white/90 border border-slate-200/80 flex items-center justify-center transition-colors cursor-pointer",
            isWished ? "text-rose-600" : "text-slate-400 hover:text-rose-500"
          )}
        >
          <Heart className={cn("w-3.5 h-3.5", isWished && "fill-rose-500")} />
        </button>
        <Link
          href={`/products/${product.slug}`}
          className="relative w-24 h-24 sm:w-36 sm:h-36 rounded-xl bg-slate-50 border border-slate-100 overflow-hidden flex items-center justify-center shrink-0"
        >
          {discountPct > 0 && (
            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-bold">
              -{discountPct}%
            </span>
          )}
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={img}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
            />
          ) : (
            <Package className="w-8 h-8 sm:w-10 sm:h-10 text-slate-300" />
          )}
        </Link>
        <div className="flex-1 flex flex-col justify-between min-w-0">
          <div>
            <Link
              href={`/products/${product.slug}`}
              className="text-xs sm:text-sm font-bold text-slate-900 hover:text-indigo-600 transition-colors line-clamp-2 pr-8"
            >
              {product.name}
            </Link>
            {product.shortDescription && (
              <p className="hidden sm:line-clamp-2 text-xs text-slate-500 mt-1">
                {product.shortDescription}
              </p>
            )}
            <div className="mt-1.5 sm:mt-2.5 flex flex-wrap items-baseline gap-1.5 sm:gap-2">
              <span className="text-sm sm:text-lg font-bold" style={{ color: accent }}>
                {formatBDT(sellPrice)}
              </span>
              {hasDiscount && (
                <span className="text-[11px] sm:text-xs line-through text-slate-400">
                  {formatBDT(product.regularPrice)}
                </span>
              )}
              {discountPct > 0 && (
                <span className="text-[10px] sm:text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                  Save {formatBDT(product.regularPrice - sellPrice)}
                </span>
              )}
            </div>
          </div>

          <div className="mt-2.5 sm:mt-3.5 flex items-center gap-2">
            <button
              type="button"
              onClick={handleAdd}
              className="flex-1 h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer"
            >
              {addLabel}
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              style={{ backgroundColor: accent }}
              className="flex-1 h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl text-white hover:opacity-90 text-[11px] sm:text-xs font-semibold shadow-xs transition-opacity cursor-pointer"
            >
              {buyLabel}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="eb-card eb-card-hover h-full p-2.5 sm:p-3 flex flex-col group relative">
      {/* Top Badges */}
      <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10 flex flex-col gap-1">
        {discountPct > 0 && (
          <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-rose-600 text-white text-[9.5px] sm:text-[10px] font-bold shadow-xs">
            -{discountPct}%
          </span>
        )}
        {product.topSelling && (
          <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[9.5px] sm:text-[10px] font-semibold shadow-xs">
            Best Selling
          </span>
        )}
      </div>

      {/* Wishlist Heart */}
      <button
        type="button"
        onClick={() => toggleWishlist(product._id)}
        aria-label="Add to wishlist"
        className={cn(
          "absolute top-3 right-3 sm:top-4 sm:right-4 z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/90 backdrop-blur-xs border border-slate-200/80 flex items-center justify-center transition-colors cursor-pointer",
          isWished ? "text-rose-600" : "text-slate-400 hover:text-rose-500"
        )}
      >
        <Heart className={cn("w-3.5 h-3.5 sm:w-4 sm:h-4", isWished && "fill-rose-500")} />
      </button>

      {/* Product Image */}
      <Link
        href={`/products/${product.slug}`}
        className="w-full aspect-square rounded-xl bg-slate-50 border border-slate-100 overflow-hidden flex items-center justify-center mb-2.5 sm:mb-3"
      >
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={img}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
          />
        ) : (
          <Package className="w-9 h-9 sm:w-10 sm:h-10 text-slate-300" />
        )}
      </Link>

      {/* Title */}
      <Link
        href={`/products/${product.slug}`}
        className="text-xs sm:text-[13.5px] font-semibold text-slate-900 hover:text-indigo-600 transition-colors line-clamp-2 leading-snug"
      >
        {product.name}
      </Link>

      {/* Bottom Price + CTA pinned evenly */}
      <div className="mt-auto pt-1.5 sm:pt-2 space-y-2 sm:space-y-2.5">
        <div className="flex flex-wrap items-baseline gap-1 sm:gap-1.5">
          <span className="text-[13.5px] sm:text-[15px] font-bold" style={{ color: accent }}>
            {formatBDT(sellPrice)}
          </span>
          {hasDiscount && (
            <>
              <span className="text-[10.5px] sm:text-xs line-through text-slate-400">
                {formatBDT(product.regularPrice)}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[9px] sm:text-[9.5px] font-semibold whitespace-nowrap">
                Save {formatBDT(product.regularPrice - sellPrice)}
              </span>
            </>
          )}
        </div>

        {/* Add To Cart / Buy Now Button */}
        <button
          type="button"
          onClick={isBuyNowPrimary ? handleBuyNow : handleAdd}
          disabled={product.stock <= 0}
          style={isBuyNowPrimary && product.stock > 0 ? { backgroundColor: accent, color: "#fff", borderColor: accent } : undefined}
          className="w-full h-8 sm:h-9 px-1.5 rounded-xl border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 text-[10.5px] min-[375px]:text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap transition-all cursor-pointer disabled:opacity-50"
        >
          <ShoppingCart className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
          {product.stock <= 0 ? "Out of Stock" : isBuyNowPrimary ? buyLabel : addLabel}
        </button>
      </div>
    </div>
  );
}
