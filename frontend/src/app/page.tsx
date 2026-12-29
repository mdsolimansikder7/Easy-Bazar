"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import { formatBDT } from "@/lib/api";
import { getCachedBootstrapSync, getStoreBootstrap } from "@/lib/storeCache";
import { StoreShell } from "@/components/store/StoreShell";
import { ProductCard } from "@/components/store/ProductCard";
import { useCart } from "@/context/CartContext";

const CATEGORY_FALLBACK_IMAGES: Record<string, string> = {
  honey: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=360&q=80",
  oil: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=360&q=80",
  ghee: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=360&q=80",
  date: "https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=360&q=80",
  spice: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=360&q=80",
  tea: "https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?w=360&q=80",
  snack: "https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?w=360&q=80",
};

function getCategoryImage(cat: any): string {
  if (cat?.image) return cat.image;
  const n = (cat?.name || "").toLowerCase();
  for (const [key, url] of Object.entries(CATEGORY_FALLBACK_IMAGES)) {
    if (n.includes(key)) return url;
  }
  return "https://images.unsplash.com/photo-1542838132-92c53300491e?w=360&q=80";
}

export default function StorefrontHomePage() {
  const [data, setData] = useState<any>(() => getCachedBootstrapSync());
  const [slideIdx, setSlideIdx] = useState(0);
  const { addItem } = useCart();

  useEffect(() => {
    getStoreBootstrap().then(setData).catch(() => {});
  }, []);

  const heroSlides = (data?.slides || []).filter((s: any) => s.type === "hero");
  const sideBanners = (data?.slides || []).filter((s: any) => s.type === "side");
  const wideBanner = (data?.slides || []).find((s: any) => s.type === "wide");
  const sliderOpts = data?.settings?.sliderOptions || {
    enabled: true,
    autoPlay: true,
    showArrows: true,
    showDots: true,
    delayMs: 4500,
  };

  useEffect(() => {
    if (!sliderOpts.autoPlay || heroSlides.length <= 1) return;
    const t = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, Number(sliderOpts.delayMs) || 4500);
    return () => clearInterval(t);
  }, [heroSlides.length, sliderOpts.autoPlay, sliderOpts.delayMs]);

  const products: any[] = data?.products || [];
  const categories: any[] = (data?.categories || []).filter(
    (c: any) => !c.parentId && c.showInHomepage !== false
  );
  const brands: any[] = (data?.brands || []).filter((b: any) => b.showInHomeSlider);
  const combos: any[] = data?.combos || [];
  const badges: any[] = data?.badges || [];
  const features: any[] = data?.features || [];
  const reviews: any[] = data?.reviews || [];
  const categoryRows: any[] = data?.categoryRows || [];
  const sections: any[] = data?.sections || [];

  const primaryColor = data?.settings?.general?.primaryColor || "#4F46E5";
  const shopSettings = data?.settings?.shop || {};
  const comboCarousel = data?.settings?.comboCarousel || {
    title: "Combo Offers",
    placement: "Before Wide Banner",
  };

  const topSelling = products.filter((p) => p.topSelling).slice(0, 4);
  const justForYou = products.filter((p) => p.justForYou).slice(0, 4);

  const renderCategoryRows = (placement: string) => {
    const matched = categoryRows.filter((r) => r.placement === placement);
    if (!matched.length) return null;
    return (
      <div className="space-y-10">
        {matched.map((row) => {
          const rowProducts = products
            .filter((p) =>
              (p.categories || []).some(
                (c: string) => c.toLowerCase() === (row.categoryName || "").toLowerCase()
              )
            )
            .slice(0, row.productsCount || 8);
          const list = rowProducts.length ? rowProducts : products.slice(0, 4);
          return (
            <section key={row._id} className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">{row.title}</h2>
                <Link
                  href={`/shop?category=${encodeURIComponent(row.categoryName)}`}
                  className="px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                >
                  See All
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
                {list.map((p) => (
                  <ProductCard
                    key={p._id}
                    product={p}
                    shopSettings={shopSettings}
                    primaryColor={primaryColor}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    );
  };

  // Dynamic Section Renderer — obeys exact Admin -> Homepage sortOrder, enabled toggle & custom titles!
  const renderSection = (sec: any) => {
    if (!sec.enabled) return null;

    switch (sec.key) {
      case "hero":
        if (!sliderOpts.enabled) return null;
        return (
          <section key={sec._id} className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
            <div className="lg:col-span-8 relative rounded-2xl overflow-hidden bg-[#0E1525] min-h-[205px] sm:min-h-[340px] flex items-center">
              {heroSlides.length > 0 ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={heroSlides[slideIdx]?.desktopImage}
                    alt={heroSlides[slideIdx]?.title}
                    className="hidden sm:block absolute inset-0 w-full h-full object-cover opacity-55"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={heroSlides[slideIdx]?.mobileImage || heroSlides[slideIdx]?.desktopImage}
                    alt={heroSlides[slideIdx]?.title}
                    className="sm:hidden absolute inset-0 w-full h-full object-cover opacity-55"
                  />
                  <div className="relative z-10 p-5 sm:p-10 max-w-lg space-y-2.5 sm:space-y-3 text-white">
                    <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full bg-indigo-500/25 border border-indigo-300/30 text-[10px] sm:text-[11px] font-semibold text-indigo-100">
                      <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> {data?.settings?.general?.siteName || "Easy Bazar"}
                    </span>
                    <h1 className="text-xl sm:text-4xl font-bold tracking-tight leading-tight">
                      {heroSlides[slideIdx]?.title}
                    </h1>
                    <p className="text-[11.5px] sm:text-sm text-slate-200 line-clamp-2 sm:line-clamp-none">
                      {data?.settings?.general?.tagline ||
                        "১০০% খাঁটি প্রাকৃতিক মধু, গাওয়া ঘি, সরিষার তেল ও নিরাপদ দৈনন্দিন পণ্য — সারাদেশে দ্রুত হোম ডেলিভারি।"}
                    </p>
                    <div className="pt-0.5 sm:pt-1">
                      <Link
                        href={heroSlides[slideIdx]?.link || "/shop"}
                        style={{ backgroundColor: primaryColor }}
                        className="inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-white text-xs font-semibold shadow-md hover:opacity-90 transition-opacity"
                      >
                        Shop Now <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </Link>
                    </div>
                  </div>
                  {sliderOpts.showArrows && heroSlides.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setSlideIdx((slideIdx - 1 + heroSlides.length) % heroSlides.length)
                        }
                        className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/85 text-slate-800 flex items-center justify-center cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSlideIdx((slideIdx + 1) % heroSlides.length)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/85 text-slate-800 flex items-center justify-center cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  {sliderOpts.showDots && heroSlides.length > 1 && (
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex gap-1.5">
                      {heroSlides.map((_: any, i: number) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setSlideIdx(i)}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                            i === slideIdx ? "w-6 bg-white" : "w-1.5 bg-white/50"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="p-10 text-white space-y-3">
                  <h1 className="text-3xl font-bold">
                    {data?.settings?.general?.siteName || "Easy Bazar"}
                  </h1>
                  <p className="text-sm text-slate-300">
                    {data?.settings?.general?.tagline || "Pure & Trusted Daily Essentials"}
                  </p>
                </div>
              )}
            </div>

            <div
              className={`lg:col-span-4 rounded-2xl overflow-hidden bg-indigo-950 relative min-h-[220px] flex flex-col justify-end p-6 text-white ${
                sliderOpts.hideSideOnMobile ? "hidden lg:flex" : "flex"
              }`}
            >
              {sideBanners[0]?.desktopImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={sideBanners[0].desktopImage}
                  alt={sideBanners[0].title}
                  className="absolute inset-0 w-full h-full object-cover opacity-50"
                />
              )}
              <div className="relative z-10 space-y-2">
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[10.5px] font-semibold">
                  Special Offer
                </span>
                <h2 className="text-lg font-bold leading-snug">
                  {sideBanners[0]?.title || "Combo Savings Up to 15%"}
                </h2>
                <Link
                  href={sideBanners[0]?.link || "/shop"}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-200 hover:text-white"
                >
                  Explore Deals <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </section>
        );

      case "hero_badges":
        if (!badges.length) return null;
        return (
          <section key={sec._id} className="w-full flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
            {badges.map((b) => (
              <div
                key={b._id}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-white border border-slate-200/80 shadow-2xs text-[11px] sm:text-xs font-medium text-slate-700"
              >
                <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" style={{ color: primaryColor }} />
                <span>{b.text}</span>
              </div>
            ))}
          </section>
        );

      case "feature_strip":
        if (!features.length) return null;
        return (
          <section key={sec._id} className="w-full grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
            {features.map((f, idx) => (
              <div key={f._id} className="eb-card p-4 sm:p-5 flex items-start gap-3 sm:gap-3.5">
                <div
                  className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0"
                  style={{ color: primaryColor }}
                >
                  {idx === 0 ? (
                    <Truck className="w-5 h-5" />
                  ) : idx === 1 ? (
                    <ShieldCheck className="w-5 h-5" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{f.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{f.description}</p>
                </div>
              </div>
            ))}
          </section>
        );

      case "featured_categories":
        if (!categories.length) return null;
        return (
          <section key={sec._id} className="w-full min-w-0 space-y-4 sm:space-y-6">
            <div className="text-center space-y-1.5">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {sec.title || "Shop by Categories"}
              </h2>
              <div className="w-12 h-1 rounded-full mx-auto" style={{ backgroundColor: primaryColor }} />
            </div>
            {/* Swipeable horizontal row on mobile, clean grid on tablet/desktop */}
            <div className="w-full flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-2.5 pb-1 sm:grid sm:grid-cols-4 lg:grid-cols-7 sm:gap-5">
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  href={`/shop?category=${encodeURIComponent(cat.name)}`}
                  className="group flex flex-col items-center text-center w-[104px] shrink-0 snap-start sm:w-auto"
                >
                  <div className="w-full aspect-square rounded-2xl bg-white border border-slate-200/75 shadow-[0_2px_12px_rgba(15,23,42,0.04)] group-hover:shadow-md group-hover:border-indigo-200 group-hover:-translate-y-0.5 transition-all duration-200 p-2 sm:p-3 flex items-center justify-center overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getCategoryImage(cat)}
                      alt={cat.name}
                      className="w-full h-full object-cover rounded-xl group-hover:scale-105 transition-transform duration-200"
                    />
                  </div>
                  <span className="mt-2 text-xs sm:text-[13px] font-semibold text-slate-700 group-hover:text-indigo-600 transition-colors line-clamp-1">
                    {cat.name}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        );

      case "top_selling":
        if (!topSelling.length) return null;
        return (
          <section key={sec._id} className="space-y-5">
            <div className="text-center space-y-1.5">
              <h2 className="text-xl font-bold text-slate-900">
                {sec.title || "Top Selling Items"}
              </h2>
              <div className="w-12 h-1 rounded-full mx-auto" style={{ backgroundColor: primaryColor }} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {topSelling.map((p) => (
                <ProductCard
                  key={p._id}
                  product={p}
                  horizontal
                  shopSettings={shopSettings}
                  primaryColor={primaryColor}
                />
              ))}
            </div>
          </section>
        );

      case "brand_slider":
        if (!brands.length) return null;
        return (
          <section key={sec._id} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">{sec.title || "Shop By Brand"}</h2>
              <Link
                href="/shop"
                className="px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
              >
                See All
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {brands.map((b) => (
                <Link
                  key={b._id}
                  href={`/shop?brand=${encodeURIComponent(b.name)}`}
                  className="eb-card eb-card-hover p-4 flex items-center justify-center gap-3 h-20"
                >
                  {b.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.logo} alt={b.name} className="max-h-10 object-contain" />
                  ) : (
                    <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                      <Award className="w-4 h-4" style={{ color: primaryColor }} />
                      {b.name}
                    </div>
                  )}
                </Link>
              ))}
            </div>
          </section>
        );

      case "category_rows_1":
        return <React.Fragment key={sec._id}>{renderCategoryRows("Before Wide Banner")}</React.Fragment>;

      case "wide_banner":
        if (!wideBanner) return null;
        return (
          <section key={sec._id}>
            <Link
              href={wideBanner.link || "/shop"}
              className="relative rounded-2xl overflow-hidden bg-[#0E1525] h-44 sm:h-52 flex items-center px-6 sm:px-12"
            >
              {wideBanner.desktopImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={wideBanner.desktopImage}
                  alt={wideBanner.title}
                  className="absolute inset-0 w-full h-full object-cover opacity-45"
                />
              )}
              <div className="relative z-10 text-white space-y-2 max-w-xl">
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/30 border border-indigo-300/30 text-[11px] font-semibold">
                  Easy Bazar Offer
                </span>
                <h3 className="text-xl sm:text-2xl font-bold">{wideBanner.title}</h3>
              </div>
            </Link>
          </section>
        );

      case "combo_products":
        if (!combos.length || comboCarousel.placement === "Hidden") return null;
        return (
          <section key={sec._id} className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              {comboCarousel.title || sec.title || "Combo Offers"}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {combos.map((c) => (
                <div
                  key={c._id}
                  className="eb-card p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10.5px] font-bold">
                      {c.comboLabelBadge || "COMBO DEAL"}
                    </span>
                    <h3 className="text-base font-bold text-slate-900">{c.name}</h3>
                    <p className="text-xs text-slate-500">{c.shortDescription}</p>
                    <div className="flex items-baseline gap-2 pt-1">
                      <span className="text-lg font-bold" style={{ color: primaryColor }}>
                        {formatBDT(c.comboPrice)}
                      </span>
                      <span className="text-xs line-through text-slate-400">
                        {formatBDT(c.regularTotal)}
                      </span>
                      <span className="text-xs font-semibold text-emerald-700">
                        Save {formatBDT(c.savings)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    style={{ backgroundColor: primaryColor }}
                    onClick={() =>
                      addItem({
                        productId: c._id,
                        slug: c.slug,
                        name: c.name,
                        variant: "Combo Pack",
                        image: c.thumbnail || "",
                        unitPrice: c.comboPrice,
                      })
                    }
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-white text-xs font-semibold shrink-0 hover:opacity-90 cursor-pointer"
                  >
                    Add Combo to Cart
                  </button>
                </div>
              ))}
            </div>
          </section>
        );

      case "category_rows_2":
        return <React.Fragment key={sec._id}>{renderCategoryRows("After Wide Banner")}</React.Fragment>;

      case "just_for_you":
        if (!justForYou.length) return null;
        return (
          <section key={sec._id} className="w-full space-y-4">
            <h2 className="text-lg font-bold text-slate-900">{sec.title || "Just For You"}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
              {justForYou.map((p) => (
                <ProductCard
                  key={p._id}
                  product={p}
                  shopSettings={shopSettings}
                  primaryColor={primaryColor}
                />
              ))}
            </div>
          </section>
        );

      case "customer_reviews":
        if (!reviews.length) return null;
        return (
          <section key={sec._id} className="space-y-5">
            <div className="text-center space-y-1.5">
              <h2 className="text-xl font-bold text-slate-900">
                {sec.title || "Customer Reviews"}
              </h2>
              <div className="w-12 h-1 rounded-full mx-auto" style={{ backgroundColor: primaryColor }} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((r) => (
                <div key={r._id} className="eb-card p-5 space-y-3">
                  <p className="text-sm text-slate-700 leading-relaxed">&ldquo;{r.reviewText}&rdquo;</p>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <div
                        style={{ backgroundColor: primaryColor }}
                        className="w-9 h-9 rounded-full text-white font-bold text-xs flex items-center justify-center"
                      >
                        {r.customerName?.[0]?.toUpperCase() || "C"}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">{r.customerName}</div>
                        <div className="text-[11px] text-slate-400">{r.subtitle}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {Array.from({ length: r.rating || 5 }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <StoreShell bootstrapData={data}>
      <div className="w-full min-w-0 max-w-[1320px] mx-auto px-3 sm:px-4 pt-3.5 sm:pt-5 space-y-6 sm:space-y-12">
        {sections.length > 0 ? (
          sections.map((sec) => renderSection(sec))
        ) : (
          <div className="space-y-6 animate-pulse">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 h-[210px] sm:h-[340px] rounded-2xl bg-slate-200/80" />
              <div className="hidden lg:block lg:col-span-4 h-[340px] rounded-2xl bg-slate-200/70" />
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="aspect-square rounded-2xl bg-slate-200/70" />
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-64 rounded-2xl bg-slate-200/70" />
              ))}
            </div>
          </div>
        )}
      </div>
    </StoreShell>
  );
}
