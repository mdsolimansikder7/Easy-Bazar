"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronRight, Filter, LayoutGrid, List, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getCachedBootstrapSync, getStoreBootstrap } from "@/lib/storeCache";
import { StoreShell } from "@/components/store/StoreShell";
import { ProductCard } from "@/components/store/ProductCard";
import { Checkbox, Button } from "@/components/kit";
import { cn } from "@/lib/utils";

function ShopContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "";
  const initialCat = searchParams.get("category") || "";
  const initialBrand = searchParams.get("brand") || "";
  const initialOffer = searchParams.get("offer") === "true";

  const [bootstrap, setBootstrap] = useState<any>(() => getCachedBootstrapSync());
  const [products, setProducts] = useState<any[]>(() => getCachedBootstrapSync()?.products || []);
  const [q, setQ] = useState(initialQ);
  const [category, setCategory] = useState(initialCat);
  const [brand, setBrand] = useState(initialBrand);
  const [offerOnly, setOfferOnly] = useState(initialOffer);
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState("default");
  const [perPage, setPerPage] = useState(16);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setQ(searchParams.get("q") || "");
    setCategory(searchParams.get("category") || "");
    setBrand(searchParams.get("brand") || "");
    setOfferOnly(searchParams.get("offer") === "true");
  }, [searchParams]);

  useEffect(() => {
    getStoreBootstrap().then(setBootstrap).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (brand) params.set("brand", brand);
    if (inStock) params.set("inStock", "true");
    if (offerOnly) params.set("offer", "true");
    if (sort) params.set("sort", sort);
    apiFetch(`/api/store/products?${params.toString()}`).then((d) =>
      setProducts(d.products || [])
    );
  }, [q, category, brand, inStock, offerOnly, sort]);

  const allProducts: any[] = bootstrap?.products || [];
  const categories: any[] = bootstrap?.categories || [];
  const topCategories = categories.filter((c) => !c.parentId);
  const brands: any[] = bootstrap?.brands || [];
  const combosCount = (bootstrap?.combos || []).length;
  const offerCount = allProducts.filter(
    (p) => p.flashSale || (p.salePrice && p.salePrice < p.regularPrice)
  ).length;

  const countForCat = (catName: string) =>
    allProducts.filter((p) => (p.categories || []).includes(catName)).length;
  const countForBrand = (brandName: string) =>
    allProducts.filter((p) => p.brand === brandName).length;

  const clearAll = () => {
    setQ("");
    setCategory("");
    setBrand("");
    setOfferOnly(false);
    setInStock(false);
    setSort("default");
  };

  const pageTitle = q
    ? `Search: "${q}"`
    : offerOnly
    ? "Offer Zone"
    : category || brand || "All Products";

  const visibleProducts = products.slice(0, perPage);

  return (
    <StoreShell bootstrapData={bootstrap}>
      <div className="w-full min-w-0 max-w-[1320px] mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-4 sm:space-y-5">
        {/* Full-Width Collection / Offer Zone Header Bar */}
        <div className="eb-card px-4 sm:px-5 py-3.5 sm:py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900">{pageTitle}</h1>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
              Showing {visibleProducts.length ? 1 : 0}–{visibleProducts.length} of {products.length} results
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="lg:hidden h-9 px-3 rounded-xl border border-indigo-200 bg-indigo-50/70 text-indigo-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Filter className="w-3.5 h-3.5" />
              Filters
            </button>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort products"
              className="flex-1 sm:flex-none h-9 rounded-xl border border-slate-200 px-2.5 sm:px-3 py-0 leading-normal text-xs bg-white focus:outline-none focus:border-indigo-500"
            >
              <option value="default">Sort: Default</option>
              <option value="popular">Sort: Best Selling</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
            <select
              value={perPage}
              onChange={(e) => setPerPage(Number(e.target.value))}
              aria-label="Products per page"
              className="hidden sm:block h-9 rounded-xl border border-slate-200 px-3 py-0 leading-normal text-xs bg-white focus:outline-none focus:border-indigo-500"
            >
              <option value={16}>Show: 16</option>
              <option value={24}>Show: 24</option>
              <option value={36}>Show: 36</option>
            </select>
            <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-white">
              <button
                type="button"
                onClick={() => setView("grid")}
                aria-label="Grid view"
                className={cn(
                  "p-1.5 rounded-lg cursor-pointer transition-colors",
                  view === "grid" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-slate-700"
                )}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setView("list")}
                aria-label="List view"
                className={cn(
                  "p-1.5 rounded-lg cursor-pointer transition-colors",
                  view === "list" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-slate-700"
                )}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Filter Sidebar + Product Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* Mobile Backdrop for Filter Drawer */}
          {mobileFiltersOpen && (
            <div
              className="fixed inset-0 z-[65] bg-slate-900/50 backdrop-blur-[2px] lg:hidden"
              onClick={() => setMobileFiltersOpen(false)}
            />
          )}

          {/* Left Filter Sidebar (Slide-over drawer on mobile, sticky card on desktop) */}
          <aside
            className={cn(
              "lg:col-span-3 lg:sticky lg:top-28",
              mobileFiltersOpen
                ? "fixed inset-y-0 left-0 z-[70] w-[82%] max-w-[310px] bg-white shadow-2xl p-4 overflow-y-auto space-y-5 lg:static lg:w-auto lg:max-w-none lg:z-auto lg:shadow-none lg:eb-card"
                : "hidden lg:block eb-card p-4 space-y-5"
            )}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-indigo-600" /> Filters
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={clearAll}
                  className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                >
                  Clear all
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="lg:hidden w-7 h-7 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Categories */}
            <div className="space-y-1.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 px-2 pb-1">
                Categories
              </div>
              <div className="space-y-0.5 max-h-72 overflow-y-auto pr-1">
                <button
                  type="button"
                  onClick={() => {
                    setCategory("");
                    setOfferOnly(false);
                  }}
                  className={cn(
                    "w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors",
                    !category && !offerOnly
                      ? "bg-indigo-50 text-indigo-700 font-semibold"
                      : "text-slate-700 hover:bg-slate-50"
                  )}
                >
                  <span>All Categories</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-semibold">
                    {allProducts.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCategory("");
                    setOfferOnly(true);
                  }}
                  className={cn(
                    "w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors",
                    offerOnly
                      ? "bg-indigo-50 text-indigo-700 font-semibold"
                      : "text-slate-700 hover:bg-slate-50"
                  )}
                >
                  <span>Offer Zone</span>
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded-full text-[10px] font-semibold",
                      offerOnly ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500"
                    )}
                  >
                    {offerCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOfferOnly(false);
                    setCategory("");
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <span>Combo Offer</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-semibold">
                    {combosCount}
                  </span>
                </button>

                {topCategories.map((c: any) => {
                  const active = category === c.name && !offerOnly;
                  const count = countForCat(c.name);
                  const hasKids = categories.some((x) => x.parentId === c._id);
                  return (
                    <button
                      key={c._id}
                      type="button"
                      onClick={() => {
                        setOfferOnly(false);
                        setCategory(c.name);
                      }}
                      className={cn(
                        "w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors",
                        active
                          ? "bg-indigo-50 text-indigo-700 font-semibold"
                          : "text-slate-700 hover:bg-slate-50"
                      )}
                    >
                      <span className="truncate">{c.name}</span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <span
                          className={cn(
                            "px-1.5 py-0.5 rounded-full text-[10px] font-semibold",
                            active ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500"
                          )}
                        >
                          {count}
                        </span>
                        {hasKids && <ChevronRight className="w-3 h-3 text-slate-400" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Brands */}
            <div className="space-y-1.5 pt-3 border-t border-slate-100">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 px-2 pb-1">
                Brands
              </div>
              <div className="space-y-0.5 max-h-44 overflow-y-auto pr-1">
                <button
                  type="button"
                  onClick={() => setBrand("")}
                  className={cn(
                    "w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer",
                    !brand ? "bg-indigo-50 text-indigo-700 font-semibold" : "text-slate-700 hover:bg-slate-50"
                  )}
                >
                  <span>All Brands</span>
                </button>
                {brands.map((b: any) => (
                  <button
                    key={b._id}
                    type="button"
                    onClick={() => setBrand(b.name)}
                    className={cn(
                      "w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer",
                      brand === b.name
                        ? "bg-indigo-50 text-indigo-700 font-semibold"
                        : "text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    <span className="truncate">{b.name}</span>
                    <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-semibold">
                      {countForBrand(b.name)}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Availability */}
            <div className="pt-3 border-t border-slate-100 px-2 space-y-3">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <Checkbox checked={inStock} onCheckedChange={(v) => setInStock(!!v)} />
                In Stock Only
              </label>
              <Button
                type="button"
                size="sm"
                className="w-full lg:hidden"
                onClick={() => setMobileFiltersOpen(false)}
              >
                Show {products.length} Results
              </Button>
            </div>
          </aside>

          {/* Right Product Grid */}
          <div className="lg:col-span-9">
            {visibleProducts.length === 0 ? (
              <div className="eb-card p-12 text-center space-y-3">
                <div className="text-sm font-semibold text-slate-700">No products found</div>
                <Button size="sm" variant="outline" onClick={clearAll}>
                  Reset Filters
                </Button>
              </div>
            ) : (
              <div
                className={cn(
                  view === "grid"
                    ? "grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4"
                    : "grid grid-cols-1 gap-3 sm:gap-4"
                )}
              >
                {visibleProducts.map((p) => (
                  <ProductCard
                    key={p._id}
                    product={p}
                    horizontal={view === "list"}
                    shopSettings={bootstrap?.settings?.shop}
                    primaryColor={bootstrap?.settings?.general?.primaryColor}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </StoreShell>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Loading shop...</div>}>
      <ShopContent />
    </Suspense>
  );
}
