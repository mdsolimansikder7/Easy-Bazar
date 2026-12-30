"use client";

import React, { useEffect, useRef, useState } from "react";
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

export function HomeClient({ initialData }: { initialData?: any }) {
  const [data, setData] = useState<any>(() => initialData || getCachedBootstrapSync());
  const [slideIdx, setSlideIdx] = useState(0);
  const catScrollRef = useRef<HTMLDivElement>(null);
  const { addItem } = useCart();

  const scrollCategories = (dir: -1 | 1) => {
    if (!catScrollRef.current) return;
    catScrollRef.current.scrollBy({ left: dir * 240, behavior: "smooth" });
  };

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
      <div className="space-y-7 sm:space-y-10">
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
            <section key={row._id} className="w-full min-w-0 space-y-3.5 sm:space-y-4">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">{row.title}</h2>
                  <div className="w-10 h-0.5 rounded-full mt-1" style={{ backgroundColor: primaryColor }} />
                </div>
                <Link
                  href={`/shop?category=${encodeURIComponent(row.categoryName)}`}
                  className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold uppercase tracking-wide text-indigo-600 hover:text-indigo-700 shrink-0"
                >
                  View All <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="w-full flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-2.5 pb-1 sm:grid sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
                {list.map((p) => (
                  <div key={p._id} className="w-[47.5%] shrink-0 snap-start sm:w-auto">
                    <ProductCard
                      product={p}
                      shopSettings={shopSettings}
                      primaryColor={primaryColor}
                    />
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    );
  };

  const renderSection = (sec: any) => {
    if (!sec.enabled) return null;

    switch (sec.key) {
      case "hero":
        if (!sliderOpts.enabled) return null;
        return (
          <section key={sec._id} className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
            <div className="lg:col-span-8 relative rounded-xl sm:rounded-2xl overflow-hidden bg-[#0E1525] min-h-[190px] sm:min-h-[340px] flex items-center">
              {heroSlides.length > 0 ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={heroSlides[slideIdx]?.desktopImage}
                    alt={heroSlides[slideIdx]?.title || "Easy Bazar Organic Food Banner"}
                    fetchPriority="high"
                    decoding="sync"
                    className="hidden sm:block absolute inset-0 w-full h-full object-cover opacity-55"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={heroSlides[slideIdx]?.mobileImage || heroSlides[slideIdx]?.desktopImage}
                    alt={heroSlides[slideIdx]?.title || "Easy Bazar Organic Food Banner"}
                    fetchPriority="high"
                    decoding="sync"
                    className="sm:hidden absolute inset-0 w-full h-full object-cover opacity-55"
                  />
                  <div className="relative z-10 p-4 pb-8 sm:p-10 max-w-lg space-y-2 sm:space-y-3 text-white">
                    <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full bg-indigo-500/25 border border-indigo-300/30 text-[10px] sm:text-[11px] font-semibold text-indigo-100">
                      <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> {data?.settings?.general?.siteName || "Easy Bazar"}
                    </span>
                    <h1 className="text-lg sm:text-4xl font-bold tracking-tight leading-tight">
                      {heroSlides[slideIdx]?.title}
                    </h1>
                    <p className="text-[11px] sm:text-sm text-slate-200 line-clamp-2 sm:line-clamp-none">
                      {data?.settings?.general?.tagline ||
                        "১০০% খাঁটি প্রাকৃতিক মধু, গাওয়া ঘি, সরিষার তেল ও নিরাপদ দৈনন্দিন পণ্য — সারাদেশে দ্রুত হোম ডেলিভারি।"}
                    </p>
                    <div className="pt-0.5 sm:pt-1">
                      <Link
                        href={heroSlides[slideIdx]?.link || "/shop"}
                        style={{ backgroundColor: primaryColor }}
                        className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-1.5 sm:py-2.5 rounded-xl text-white text-[11.5px] sm:text-xs font-semibold shadow-md hover:opacity-90 transition-opacity"
                      >
                        Shop Now <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </Link>
                    </div>
                  </div>
                  {sliderOpts.showArrows && heroSlides.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Previous slide"
                        onClick={() =>
                          setSlideIdx((slideIdx - 1 + heroSlides.length) % heroSlides.length)
                        }
                        className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/85 text-slate-800 items-center justify-center cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next slide"
                        onClick={() => setSlideIdx((slideIdx + 1) % heroSlides.length)}
                        className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/85 text-slate-800 items-center justify-center cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  {sliderOpts.showDots && heroSlides.length > 1 && (
                    <div className="absolute bottom-3 left-4 sm:left-1/2 sm:-translate-x-1/2 z-10 flex gap-1.5">
                      {heroSlides.map((_: any, i: number) => (
                        <button
                          key={i}
                          type="button"
                          aria-label={`Go to slide ${i + 1}`}
                          onClick={() => setSlideIdx(i)}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                            i === slideIdx ? "w-5 sm:w-6 bg-white" : "w-1.5 bg-white/50"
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

            {/* Side Banner hidden on mobile for clean compact hero */}
            <div className="hidden lg:flex lg:col-span-4 rounded-2xl overflow-hidden bg-indigo-950 relative min-h-[220px] flex-col justify-end p-6 text-white">
              {sideBanners[0]?.desktopImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={sideBanners[0].desktopImage}
                  alt={sideBanners[0].title || "Special Offer Banner"}
                  loading="lazy"
                  decoding="async"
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
          <section key={sec._id} className="w-full flex overflow-x-auto no-scrollbar sm:flex-wrap items-center sm:justify-center gap-2 sm:gap-2.5 pb-0.5">
            {badges.map((b) => (
              <div
                key={b._id}
                className="shrink-0 inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-white border border-slate-200/80 shadow-2xs text-[11px] sm:text-xs font-medium text-slate-700 whitespace-nowrap"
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
          <section key={sec._id} className="w-full flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-2.5 pb-0.5 md:grid md:grid-cols-3 md:gap-4">
            {features.map((f, idx) => (
              <div key={f._id} className="eb-card w-[76%] shrink-0 snap-start md:w-auto p-3.5 sm:p-5 flex items-start gap-3">
                <div
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0"
                  style={{ color: primaryColor }}
                >
                  {idx === 0 ? (
                    <Truck className="w-4 h-4 sm:w-5 sm:h-5" />
                  ) : idx === 1 ? (
                    <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900">{f.title}</h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 line-clamp-2">{f.description}</p>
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
              <h2 className="text-base sm:text-xl font-bold text-slate-900">
                {sec.title || "Featured Categories"}
              </h2>
              <div className="w-10 sm:w-12 h-1 rounded-full mx-auto" style={{ backgroundColor: primaryColor }} />
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => scrollCategories(-1)}
                aria-label="Scroll categories left"
                className="sm:hidden absolute left-1 top-[38%] -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white/95 border border-slate-200 shadow-md text-slate-700 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div
                ref={catScrollRef}
                className="w-full flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-2.5 pb-1 sm:grid sm:grid-cols-4 lg:grid-cols-7 sm:gap-5"
              >
                {categories.map((cat) => (
                  <Link
                    key={cat._id}
                    href={`/shop?category=${encodeURIComponent(cat.name)}`}
                    className="group flex flex-col items-center text-center w-[31%] min-w-[104px] shrink-0 snap-start sm:w-auto sm:min-w-0"
                  >
                    <div className="w-full aspect-square rounded-2xl bg-white border border-slate-200/75 shadow-[0_2px_12px_rgba(15,23,42,0.04)] group-hover:shadow-md group-hover:border-indigo-200 group-hover:-translate-y-0.5 transition-all duration-200 p-2 sm:p-3 flex items-center justify-center overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getCategoryImage(cat)}
                        alt={cat.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover rounded-xl group-hover:scale-105 transition-transform duration-200"
                      />
                    </div>
                    <span className="mt-2 text-[11.5px] sm:text-[13px] font-semibold text-slate-700 group-hover:text-indigo-600 transition-colors line-clamp-1">
                      {cat.name}
                    </span>
                  </Link>
                ))}
              </div>
              <button
                type="button"
                onClick={() => scrollCategories(1)}
                aria-label="Scroll categories right"
                className="sm:hidden absolute right-1 top-[38%] -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white/95 border border-slate-200 shadow-md text-slate-700 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        );

      case "top_selling":
        if (!topSelling.length) return null;
        return (
          <section key={sec._id} className="space-y-4 sm:space-y-5">
            <div className="text-center space-y-1.5">
              <h2 className="text-base sm:text-xl font-bold text-slate-900">
                {sec.title || "Top Selling Products"}
              </h2>
              <div className="w-10 sm:w-12 h-1 rounded-full mx-auto" style={{ backgroundColor: primaryColor }} />
            </div>
            <div className="grid grid-cols-2 gap-2.5 md:hidden">
              {topSelling.map((p) => (
                <ProductCard
                  key={p._id}
                  product={p}
                  shopSettings={shopSettings}
                  primaryColor={primaryColor}
                />
              ))}
            </div>
            <div className="hidden md:grid md:grid-cols-2 gap-4">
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
          <section key={sec._id} className="w-full min-w-0 space-y-3.5 sm:space-y-4">
            <div className="flex items-end justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  {!sec.title || sec.title === "Brand Slider" ? "Our Brands" : sec.title}
                </h2>
                <div className="w-10 h-0.5 rounded-full mt-1" style={{ backgroundColor: primaryColor }} />
              </div>
              <Link
                href="/shop"
                className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold uppercase tracking-wide text-indigo-600 hover:text-indigo-700 shrink-0"
              >
                See All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="w-full flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-2.5 pb-1 sm:grid sm:grid-cols-4 sm:gap-3.5">
              {brands.map((b) => (
                <Link
                  key={b._id}
                  href={`/shop?brand=${encodeURIComponent(b.name)}`}
                  className="eb-card eb-card-hover w-[47%] shrink-0 snap-start sm:w-auto p-3.5 sm:p-4 flex items-center justify-center gap-2.5 h-20"
                >
                  {b.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.logo} alt={b.name} loading="lazy" decoding="async" className="max-h-10 object-contain" />
                  ) : (
                    <div className="flex items-center gap-2 text-slate-800 font-bold text-xs sm:text-sm">
                      <Award className="w-4 h-4 shrink-0" style={{ color: primaryColor }} />
                      <span className="truncate">{b.name}</span>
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
                  alt={wideBanner.title || "Easy Bazar Offer"}
                  loading="lazy"
                  decoding="async"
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
          <section
            key={sec._id}
            className="w-full min-w-0 rounded-2xl bg-indigo-50/70 border border-indigo-100/90 p-3.5 sm:p-6 space-y-3.5 sm:space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  style={{ backgroundColor: primaryColor }}
                  className="w-7 h-7 rounded-lg text-white flex items-center justify-center shrink-0"
                >
                  <Sparkles className="w-4 h-4" />
                </span>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  {comboCarousel.title || sec.title || "Exclusive Combo Deals"}
                </h2>
              </div>
              <Link
                href="/shop?offer=true"
                className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-indigo-700 hover:underline shrink-0"
              >
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="w-full flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-2.5 pb-1 sm:grid sm:grid-cols-2 sm:gap-4">
              {combos.map((c) => {
                const pct =
                  c.regularTotal > c.comboPrice
                    ? Math.round(((c.regularTotal - c.comboPrice) / c.regularTotal) * 100)
                    : 0;
                return (
                  <div
                    key={c._id}
                    className="bg-white rounded-2xl border border-indigo-100 shadow-2xs w-[68%] shrink-0 snap-start sm:w-auto p-3.5 sm:p-5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-1.5">
                        {pct > 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                            Save {pct}%
                          </span>
                        ) : (
                          <span />
                        )}
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                          {c.comboLabelBadge || "Combo Offer"}
                        </span>
                      </div>
                      {c.thumbnail && (
                        <div className="w-full aspect-[16/10] sm:aspect-[16/9] rounded-xl bg-slate-50 overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={c.thumbnail}
                            alt={c.name}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <h3 className="text-xs sm:text-base font-bold text-slate-900 line-clamp-2">
                        {c.name}
                      </h3>
                      {c.shortDescription && (
                        <p className="text-[11px] sm:text-xs text-slate-500 line-clamp-2">
                          {c.shortDescription}
                        </p>
                      )}
                      <div className="flex flex-wrap items-baseline gap-1.5 pt-0.5">
                        <span className="text-sm sm:text-lg font-bold" style={{ color: primaryColor }}>
                          {formatBDT(c.comboPrice)}
                        </span>
                        <span className="text-[11px] sm:text-xs line-through text-slate-400">
                          {formatBDT(c.regularTotal)}
                        </span>
                        {c.savings > 0 && (
                          <span className="text-[10px] sm:text-xs font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                            Save {formatBDT(c.savings)}
                          </span>
                        )}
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
                      className="w-full h-8 sm:h-10 rounded-xl text-white text-[11px] sm:text-xs font-semibold hover:opacity-90 cursor-pointer"
                    >
                      Add Combo to Cart
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        );

      case "category_rows_2":
        return <React.Fragment key={sec._id}>{renderCategoryRows("After Wide Banner")}</React.Fragment>;

      case "just_for_you":
        if (!justForYou.length) return null;
        return (
          <section key={sec._id} className="w-full space-y-3.5 sm:space-y-4">
            <div className="flex items-end justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  {sec.title || "Just For You"}
                </h2>
                <div className="w-10 h-0.5 rounded-full mt-1" style={{ backgroundColor: primaryColor }} />
              </div>
              <Link
                href="/shop"
                className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold uppercase tracking-wide text-indigo-600 hover:text-indigo-700 shrink-0"
              >
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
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
          <section key={sec._id} className="w-full min-w-0 space-y-4 sm:space-y-5">
            <div className="text-center space-y-1.5">
              <h2 className="text-base sm:text-xl font-bold text-slate-900">
                {sec.title || "Customer Reviews"}
              </h2>
              <div className="w-10 sm:w-12 h-1 rounded-full mx-auto" style={{ backgroundColor: primaryColor }} />
            </div>
            <div className="w-full flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3 pb-1 md:grid md:grid-cols-2 md:gap-4">
              {reviews.map((r) => (
                <div key={r._id} className="eb-card w-[88%] shrink-0 snap-center md:w-auto p-4 sm:p-5 space-y-3">
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: r.rating || 5 }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">&ldquo;{r.reviewText}&rdquo;</p>
                  <div className="flex items-center gap-2.5 pt-2 border-t border-slate-100">
                    <div
                      style={{ backgroundColor: primaryColor }}
                      className="w-8 h-8 sm:w-9 sm:h-9 rounded-full text-white font-bold text-xs flex items-center justify-center shrink-0"
                    >
                      {r.customerName?.[0]?.toUpperCase() || "C"}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{r.customerName}</div>
                      <div className="text-[11px] text-slate-400 truncate">{r.subtitle}</div>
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
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 rounded-2xl bg-[#0E1525] text-white p-6 sm:p-10 min-h-[190px] sm:min-h-[340px] flex flex-col justify-center space-y-3">
                <span className="inline-flex items-center gap-1.5 w-fit px-3 py-1 rounded-full bg-indigo-500/25 border border-indigo-300/30 text-xs font-semibold text-indigo-100">
                  <Sparkles className="w-3.5 h-3.5" /> Easy Bazar
                </span>
                <h1 className="text-xl sm:text-4xl font-bold tracking-tight leading-tight">
                  Pure Organic Food &amp; Trusted Daily Essentials Delivered Fresh
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
                  Discover 100% authentic Sundarbans raw natural honey, premium deshi cow ghee, cold-pressed mustard oil, Ajwa dates, and farm-fresh spices delivered straight to your doorstep across Bangladesh.
                </p>
                <div className="pt-1">
                  <Link
                    href="/shop"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold shadow-md"
                  >
                    Explore All Products <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
              <div className="hidden lg:block lg:col-span-4 h-[340px] rounded-2xl bg-slate-200/70 animate-pulse" />
            </div>
          </div>
        )}

        {/* SSR-Rendered SEO & Brand Trust Section */}
        <section className="eb-card p-5 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <h2 className="text-base sm:text-xl font-bold text-slate-900">
              Why Choose Easy Bazar for Pure Organic Food in Bangladesh?
            </h2>
            <div className="w-10 h-1 rounded-full" style={{ backgroundColor: primaryColor }} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900">
                100% Authentic &amp; Lab-Tested Sourcing
              </h3>
              <p>
                At Easy Bazar, every jar of Sundarbans raw natural honey, wooden-pressed mustard oil, and premium deshi cow ghee is sourced directly from trusted local farmers and verified suppliers. We maintain strict batch-level quality checks so your family enjoys chemical-free, preservative-free organic food every single day.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900">
                Fast Nationwide Home Delivery
              </h3>
              <p>
                Whether you are ordering from Dhaka city or anywhere across Bangladesh, our dedicated delivery partners ensure safe, hygienic packaging and prompt doorstep delivery within 24 to 72 hours. Track your shipment live anytime from your customer dashboard or order tracking page.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900">
                Flexible &amp; Secure Payment Options
              </h3>
              <p>
                Shop with complete peace of mind using Cash on Delivery, bKash, Nagad, Rocket, or Visa and MasterCard through our encrypted SSLCommerz and aamarPay checkout gateways. Every confirmed order comes with an instant digital receipt and hassle-free seven-day replacement support.
              </p>
            </div>
          </div>
        </section>
      </div>
    </StoreShell>
  );
}
