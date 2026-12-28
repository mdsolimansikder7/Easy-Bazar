"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Heart,
  Home,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  MoreHorizontal,
  Package,
  Phone,
  Plus,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  User,
  X,
} from "lucide-react";
import { apiFetch, formatBDT } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { Button, Input } from "@/components/kit";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function StoreShell({
  children,
  bootstrapData,
}: {
  children: React.ReactNode;
  bootstrapData?: any;
}) {
  const router = useRouter();
  const {
    items,
    wishlist,
    drawerOpen,
    setDrawerOpen,
    addItem,
    updateQty,
    removeItem,
    totalItems,
    subtotal,
  } = useCart();

  const [store, setStore] = useState<any>(bootstrapData || null);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileDrawer, setMobileDrawer] = useState(false);
  const [customer, setCustomer] = useState<{
    name: string;
    phone: string;
    avatar?: string;
  } | null>(null);

  useEffect(() => {
    const syncCustomer = () => {
      try {
        const raw = localStorage.getItem("eb_customer");
        setCustomer(raw ? JSON.parse(raw) : null);
      } catch {
        setCustomer(null);
      }
    };
    syncCustomer();
    window.addEventListener("eb-customer-updated", syncCustomer);
    window.addEventListener("storage", syncCustomer);
    return () => {
      window.removeEventListener("eb-customer-updated", syncCustomer);
      window.removeEventListener("storage", syncCustomer);
    };
  }, []);

  // Floating Live Chat state
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMsg, setChatMsg] = useState("");
  const [chatMessages, setChatMessages] = useState<any[]>([
    {
      sender: "ai",
      text: "হ্যালো, Easy Bazar-এ স্বাগতম! আপনাকে কিভাবে সহযোগিতা করতে পারি?",
    },
  ]);

  // Promotional Popup state
  const [showPopup, setShowPopup] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  useEffect(() => {
    if (bootstrapData) {
      setStore(bootstrapData);
      return;
    }
    apiFetch("/api/store/bootstrap")
      .then(setStore)
      .catch(() => {});
  }, [bootstrapData]);

  // Trigger popup ad once per session
  useEffect(() => {
    const popup = store?.popup;
    if (!popup) return;
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem("eb_popup_dismissed") || localStorage.getItem("eb_popup_never")) {
      return;
    }
    const timer = setTimeout(() => setShowPopup(true), (popup.showAfterSeconds || 4) * 1000);
    return () => clearTimeout(timer);
  }, [store?.popup]);

  const dismissPopup = () => {
    setShowPopup(false);
    sessionStorage.setItem("eb_popup_dismissed", "1");
    if (dontShowAgain) localStorage.setItem("eb_popup_never", "1");
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/shop?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/shop");
    }
  };

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMsg.trim()) return;
    const text = chatMsg.trim();
    setChatMessages((prev) => [...prev, { sender: "customer", text }]);
    setChatMsg("");
    try {
      const res = await apiFetch<{ reply?: string }>("/api/store/chat", {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      if (res.reply) {
        setChatMessages((prev) => [...prev, { sender: "ai", text: res.reply }]);
      }
    } catch {
      toast.error("Could not send message right now");
    }
  };

  const categories: any[] = store?.categories || [];
  const headerCategories = categories.filter((c) => !c.parentId && c.showInHeader);
  const subMap: Record<string, any[]> = {};
  categories.forEach((c) => {
    if (c.parentId) {
      if (!subMap[c.parentId]) subMap[c.parentId] = [];
      subMap[c.parentId].push(c);
    }
  });

  const siteName = store?.settings?.general?.siteName || "Easy Bazar";
  const primaryColor = store?.settings?.general?.primaryColor || "#4F46E5";
  const headerColor = store?.settings?.general?.headerColor || "#0E1525";
  const headerLogo = store?.settings?.logo?.headerLogo || "";
  const footerLogo = store?.settings?.logo?.footerLogo || headerLogo;
  const headerLogoWidth = Number(store?.settings?.logo?.headerLogoWidth || 140);
  const headerCfg = store?.settings?.header || {};
  const navGap = Number(headerCfg.itemGap ?? 12);
  const navFontSize = Number(headerCfg.fontSize ?? 13);
  const navAlign =
    headerCfg.alignment === "Centered"
      ? "justify-center"
      : headerCfg.alignment === "Right"
      ? "justify-end"
      : headerCfg.alignment === "Justified"
      ? "justify-between"
      : "justify-start";

  const storeInfo = store?.settings?.storeInfo || {};
  const footer = store?.settings?.footer || {};
  const cmsPages: any[] = store?.pages || [];
  const infoPages = cmsPages.filter((p) => (p.footerColumn || "").includes("1") || !p.footerColumn);
  const policyPages = cmsPages.filter((p) => (p.footerColumn || "").includes("4"));
  const upsellProducts = (store?.products || []).slice(0, 4);

  useEffect(() => {
    if (store?.settings?.seo?.metaTitle) {
      document.title = store.settings.seo.metaTitle;
    } else if (siteName) {
      document.title = `${siteName} — Online Store`;
    }
  }, [store?.settings?.seo?.metaTitle, siteName]);

  // Dynamic Maintenance Mode from Admin -> Settings -> Maintenance
  if (store?.settings?.maintenance?.enabled) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FB] px-4">
        <div className="eb-card max-w-md w-full p-8 text-center space-y-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/favicon.svg"
            alt={siteName}
            className="w-12 h-12 rounded-2xl mx-auto shadow-sm"
          />
          <h1 className="text-xl font-bold text-slate-900">
            {store.settings.maintenance.headline || "We'll be back soon!"}
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            {store.settings.maintenance.notice ||
              "Easy Bazar is currently undergoing scheduled maintenance."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FB] text-slate-900 pb-16 lg:pb-0">
      {/* ==================== DESKTOP & MOBILE HEADER ==================== */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-2xs">
        <div className="max-w-[1320px] mx-auto px-4 h-16 flex items-center justify-between gap-4">
          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileDrawer(true)}
            className="lg:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            {headerLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={headerLogo}
                alt={siteName}
                style={{ maxWidth: `${headerLogoWidth}px` }}
                className="h-10 object-contain"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/logo.svg"
                alt={siteName}
                className="h-10 w-auto object-contain"
              />
            )}
          </Link>

          {/* Desktop Search Bar */}
          <form onSubmit={handleSearch} className="hidden lg:flex flex-1 max-w-xl relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search in ${siteName}... (মধু, ঘি, সরিষার তেল)`}
              className="w-full h-10 pl-4 pr-11 rounded-full bg-slate-100/90 border border-slate-200/80 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-all"
            />
            <button
              type="submit"
              aria-label="Search products"
              style={{ backgroundColor: primaryColor }}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full text-white flex items-center justify-center cursor-pointer hover:opacity-90"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Right Action Links */}
          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/track/order"
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-600 hover:text-indigo-700 hover:bg-indigo-50/70 transition-colors"
            >
              <MapPin className="w-4 h-4 text-indigo-600" />
              <span>Track Order</span>
            </Link>

            <Link
              href="/wishlist"
              className="hidden sm:inline-flex relative items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-600 hover:text-indigo-700 hover:bg-indigo-50/70 transition-colors"
            >
              <Heart className="w-4 h-4 text-slate-500" />
              <span className="hidden xl:inline">Wishlist</span>
              {wishlist.length > 0 && (
                <span className="min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center">
                {totalItems}
              </span>
            </button>

            {/* Sign In (logged out) OR Customer Dashboard Profile Picture (logged in) */}
            {customer ? (
              <Link
                href="/account"
                className="inline-flex items-center gap-2 pl-1 pr-3 py-1 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 hover:text-indigo-700 transition-colors"
                title={`${customer.name} — Customer Dashboard`}
              >
                <span className="w-7 h-7 rounded-full overflow-hidden bg-indigo-600 text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                  {customer.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={customer.avatar}
                      alt={customer.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    (customer.name || "U")
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()
                  )}
                </span>
                <span className="hidden sm:inline max-w-[90px] truncate">
                  {customer.name.split(" ")[0]}
                </span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 hover:text-indigo-700 transition-colors"
              >
                <User className="w-3.5 h-3.5 text-slate-500" />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </div>

        {/* Desktop Category Navigation Bar (Dynamic Brand Color, Gap, Font Size, Alignment) */}
        <nav
          style={{ backgroundColor: headerColor }}
          className="hidden lg:block text-slate-200 border-t border-white/10"
        >
          <div
            style={{ gap: `${navGap}px`, fontSize: `${navFontSize}px` }}
            className={cn(
              "max-w-[1320px] mx-auto px-4 flex items-center overflow-x-auto",
              navAlign
            )}
          >
            <Link
              href="/shop?offer=true"
              className="py-2.5 font-semibold text-amber-300 hover:text-white whitespace-nowrap transition-colors"
            >
              Offer Zone
            </Link>
            <Link
              href="/shop"
              className="py-2.5 font-medium text-indigo-300 hover:text-white whitespace-nowrap transition-colors"
            >
              All Products
            </Link>
            {headerCategories.map((cat) => {
              const subs = subMap[cat._id] || [];
              return (
                <div key={cat._id} className="relative group">
                  <Link
                    href={`/shop?category=${encodeURIComponent(cat.name)}`}
                    className="inline-flex items-center gap-1 py-2.5 font-medium text-slate-200 hover:text-white whitespace-nowrap transition-colors"
                  >
                    {cat.name}
                    {subs.length > 0 && <ChevronDown className="w-3 h-3 text-slate-400" />}
                  </Link>
                  {subs.length > 0 && (
                    <div className="hidden group-hover:block absolute left-0 top-full w-48 rounded-b-xl bg-white border border-slate-200 shadow-xl p-1.5 z-50">
                      {subs.map((sub) => (
                        <Link
                          key={sub._id}
                          href={`/shop?category=${encodeURIComponent(sub.name)}`}
                          className="block px-3 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </nav>
      </header>

      {/* ==================== MAIN PAGE CONTENT ==================== */}
      <main className="flex-1">{children}</main>

      {/* ==================== 4-COLUMN DYNAMIC STORE FOOTER ==================== */}
      <footer style={{ backgroundColor: headerColor }} className="text-slate-300 mt-14 border-t border-white/10">
        <div className="max-w-[1320px] mx-auto px-4 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand & Contact */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              {footerLogo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={footerLogo} alt={siteName} className="h-9 object-contain" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src="/logo-dark.svg" alt={siteName} className="h-10 w-auto object-contain" />
              )}
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              {footer.aboutText ||
                "Easy Bazar delivers farm-fresh, 100% pure organic food and trusted daily essentials straight to your home across Bangladesh."}
            </p>
            <div className="space-y-1.5 text-xs text-slate-400 pt-1">
              <div>{storeInfo.address || footer.address || "Dhanmondi, Dhaka, Bangladesh"}</div>
              <div>
                Helpline:{" "}
                <a
                  href={`tel:${storeInfo.phone || footer.phone || "+8801711000000"}`}
                  className="text-indigo-400 hover:underline font-medium"
                >
                  {storeInfo.phone || footer.phone || "+880 1711-000000"}
                </a>
              </div>
              <div>Email: {storeInfo.email || footer.email || "support@easybazar.com"}</div>
            </div>
          </div>

          {/* Dynamic Information & Policy Pages from Admin -> Pages */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-white">Information</div>
            <ul className="space-y-2 text-xs text-slate-400">
              {(infoPages.length > 0 ? infoPages : [{ title: "About Us", slug: "about-us" }]).map((p: any) => (
                <li key={p.slug}>
                  <Link href={`/page/${p.slug}`} className="hover:text-white">
                    {p.title}
                  </Link>
                </li>
              ))}
              <li><Link href="/faqs" className="hover:text-white">FAQs</Link></li>
              {policyPages.map((p: any) => (
                <li key={p.slug}>
                  <Link href={`/page/${p.slug}`} className="hover:text-white">
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Shop By */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-white">Shop By</div>
            <ul className="space-y-2 text-xs text-slate-400">
              {headerCategories.slice(0, 6).map((c) => (
                <li key={c._id}>
                  <Link
                    href={`/shop?category=${encodeURIComponent(c.name)}`}
                    className="hover:text-white"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-white">Support</div>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link href="/track/order" className="hover:text-white">Track Order</Link></li>
              <li><Link href="/checkout" className="hover:text-white">Checkout</Link></li>
              <li><Link href="/wishlist" className="hover:text-white">My Wishlist</Link></li>
              <li><Link href="/shop" className="hover:text-white">Browse All Products</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/[0.08]">
          <div className="max-w-[1320px] mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>{footer.copyright || `© 2026 ${siteName}. All rights reserved.`}</span>
            <span className="flex items-center gap-2 text-[11px]">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Cash on Delivery • bKash • Nagad • SSLCommerz
            </span>
          </div>
        </div>
      </footer>

      {/* ==================== STICKY RIGHT-EDGE MINI CART TAB ==================== */}
      <button
        type="button"
        onClick={() => setDrawerOpen(true)}
        className="hidden md:flex fixed right-0 top-1/2 -translate-y-1/2 z-30 flex-col items-center bg-indigo-600 hover:bg-indigo-700 text-white rounded-l-2xl shadow-lg shadow-indigo-600/25 overflow-hidden transition-colors cursor-pointer"
      >
        <div className="px-3 py-2 flex flex-col items-center gap-0.5">
          <ShoppingBag className="w-4 h-4" />
          <span className="text-[11px] font-bold whitespace-nowrap">{totalItems} Items</span>
        </div>
        <div className="w-full px-3 py-1.5 bg-[#0E1525] text-[11px] font-bold text-indigo-200 whitespace-nowrap">
          {formatBDT(subtotal)}
        </div>
      </button>

      {/* ==================== FLOATING LIVE CHAT WIDGET ==================== */}
      <div className="fixed bottom-20 lg:bottom-5 right-4 z-40">
        {chatOpen ? (
          <div className="w-80 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
            <div className="px-4 py-3 bg-[#0E1525] text-white flex items-center justify-between">
              <div>
                <div className="text-sm font-bold">{siteName} Live Support</div>
                <div className="text-[11px] text-emerald-400">● Typically replies in 1 min</div>
              </div>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="h-64 overflow-y-auto p-3.5 space-y-2.5 bg-slate-50">
              {chatMessages.map((m, i) => (
                <div
                  key={i}
                  className={cn(
                    "max-w-[82%] px-3 py-2 rounded-xl text-xs leading-relaxed",
                    m.sender === "customer"
                      ? "ml-auto bg-indigo-600 text-white"
                      : "bg-white border border-slate-200 text-slate-800"
                  )}
                >
                  {m.text}
                </div>
              ))}
            </div>
            <form onSubmit={sendChat} className="p-2.5 border-t border-slate-100 flex gap-2 bg-white">
              <Input
                value={chatMsg}
                onChange={(e) => setChatMsg(e.target.value)}
                placeholder="মেসেজ লিখুন..."
                className="h-9 text-xs"
              />
              <Button type="submit" size="icon" className="h-9 w-9 shrink-0">
                <Send className="w-3.5 h-3.5" />
              </Button>
            </form>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            className="w-12 h-12 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/30 flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
            title="Chat with us"
          >
            <MessageCircle className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* ==================== SLIDE-OVER CART DRAWER ==================== */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="font-bold text-sm tracking-wide uppercase text-slate-900">
                Shopping Cart ({totalItems})
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {items.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
                  <div className="text-sm font-semibold text-slate-700">Your cart is empty</div>
                  <Button
                    size="sm"
                    onClick={() => {
                      setDrawerOpen(false);
                      router.push("/shop");
                    }}
                  >
                    Browse Products
                  </Button>
                </div>
              ) : (
                items.map((it) => (
                  <div
                    key={it.productId + (it.variant || "")}
                    className="p-3 rounded-xl border border-slate-200/80 flex gap-3 items-center"
                  >
                    <div className="w-14 h-14 rounded-lg bg-slate-50 border border-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                      {it.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={it.image} alt={it.name} className="w-full h-full object-cover" />
                      ) : (
                        <Package className="w-5 h-5 text-slate-300" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${it.slug}`}
                          onClick={() => setDrawerOpen(false)}
                          className="text-xs font-semibold text-slate-900 hover:text-indigo-600 line-clamp-1"
                        >
                          {it.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(it.productId, it.variant)}
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {it.variant && (
                        <div className="text-[11px] text-slate-400">{it.variant}</div>
                      )}
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => updateQty(it.productId, it.variant, -1)}
                            className="w-6 h-6 rounded-md border border-slate-200 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold">{it.qty}</span>
                          <button
                            type="button"
                            onClick={() => updateQty(it.productId, it.variant, 1)}
                            className="w-6 h-6 rounded-md border border-slate-200 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-xs font-bold text-indigo-700">
                          {formatBDT(it.unitPrice * it.qty)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}

              {/* You May Also Like */}
              {upsellProducts.length > 0 && (
                <div className="pt-4 border-t border-slate-100 space-y-2.5">
                  <div className="text-xs font-bold text-slate-800">You May Also Like</div>
                  <div className="grid grid-cols-2 gap-2">
                    {upsellProducts.slice(0, 2).map((p: any) => (
                      <div
                        key={p._id}
                        className="p-2 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-1.5"
                      >
                        <div className="text-[11px] font-semibold text-slate-800 line-clamp-1">
                          {p.name}
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-indigo-600">
                            {formatBDT(p.salePrice || p.regularPrice)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              addItem({
                                productId: p._id,
                                slug: p.slug,
                                name: p.name,
                                image: p.images?.[0] || "",
                                unitPrice: p.salePrice || p.regularPrice,
                              })
                            }
                            className="px-2 py-0.5 rounded-lg bg-indigo-600 text-white text-[10px] font-semibold cursor-pointer"
                          >
                            + Add
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Checkout Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50/80 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-600">Subtotal</span>
                <span className="text-lg font-bold text-indigo-700">{formatBDT(subtotal)}</span>
              </div>
              <Button
                size="lg"
                className="w-full"
                disabled={items.length === 0}
                onClick={() => {
                  setDrawerOpen(false);
                  router.push("/checkout");
                }}
              >
                PROCEED TO CHECKOUT
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MOBILE SLIDE-OUT DRAWER ==================== */}
      {mobileDrawer && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            onClick={() => setMobileDrawer(false)}
          />
          <div className="relative z-10 w-72 bg-white h-full shadow-2xl flex flex-col">
            <div className="p-4 bg-[#0E1525] text-white flex items-center justify-between">
              <span className="font-bold text-sm">{siteName}</span>
              <button type="button" onClick={() => setMobileDrawer(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1 text-xs">
              <Link
                href="/shop"
                onClick={() => setMobileDrawer(false)}
                className="block px-3 py-2 rounded-lg font-semibold text-indigo-700 bg-indigo-50"
              >
                All Products
              </Link>
              {headerCategories.map((c) => (
                <Link
                  key={c._id}
                  href={`/shop?category=${encodeURIComponent(c.name)}`}
                  onClick={() => setMobileDrawer(false)}
                  className="block px-3 py-2 rounded-lg font-medium text-slate-700 hover:bg-slate-100"
                >
                  {c.name}
                </Link>
              ))}
              <div className="pt-3 mt-3 border-t border-slate-100 space-y-1">
                <Link href="/track/order" onClick={() => setMobileDrawer(false)} className="block px-3 py-2 text-slate-600">
                  Track Order
                </Link>
                <Link href="/faqs" onClick={() => setMobileDrawer(false)} className="block px-3 py-2 text-slate-600">
                  FAQs
                </Link>
                <Link
                  href={customer ? "/account" : "/login"}
                  onClick={() => setMobileDrawer(false)}
                  className="block px-3 py-2 text-indigo-600 font-semibold"
                >
                  {customer ? "Customer Dashboard" : "Sign In / Register"}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== PROMOTIONAL POPUP AD ==================== */}
      {showPopup && store?.popup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={dismissPopup}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white overflow-hidden shadow-2xl border border-slate-200">
            <button
              type="button"
              onClick={dismissPopup}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 text-slate-700 flex items-center justify-center shadow cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            {store.popup.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={store.popup.image}
                alt={store.popup.title}
                className="w-full max-h-56 object-cover"
              />
            )}
            <div className="p-5 text-center space-y-3">
              <h3 className="text-lg font-bold text-slate-900">{store.popup.title}</h3>
              {store.popup.text && <p className="text-xs text-slate-600">{store.popup.text}</p>}
              <Button
                className="w-full"
                onClick={() => {
                  dismissPopup();
                  router.push(store.popup.link || "/shop");
                }}
              >
                {store.popup.buttonText || "Shop Now"}
              </Button>
              <label className="inline-flex items-center gap-2 text-[11px] text-slate-500 cursor-pointer">
                <input
                  type="checkbox"
                  checked={dontShowAgain}
                  onChange={(e) => setDontShowAgain(e.target.checked)}
                />
                Don&apos;t show again
              </label>
            </div>
          </div>
        </div>
      )}

      {/* ==================== FIXED MOBILE BOTTOM NAV ==================== */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 h-15 bg-[#0E1525] text-slate-300 z-40 grid grid-cols-5 border-t border-slate-800">
        <button
          type="button"
          onClick={() => setMobileDrawer(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px]"
        >
          <Menu className="w-4 h-4" /> MENU
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px]"
        >
          <ShoppingCart className="w-4 h-4" /> CART ({totalItems})
        </button>
        <Link
          href="/"
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] text-white font-bold"
        >
          <span className="w-9 h-9 -mt-4 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-md ring-4 ring-[#F5F7FB]">
            <Home className="w-4 h-4" />
          </span>
        </Link>
        <Link href="/shop" className="flex flex-col items-center justify-center gap-0.5 text-[10px]">
          <Search className="w-4 h-4" /> SHOP
        </Link>
        <Link href="/track/order" className="flex flex-col items-center justify-center gap-0.5 text-[10px]">
          <User className="w-4 h-4" /> TRACK
        </Link>
      </nav>
    </div>
  );
}
