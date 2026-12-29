"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  Clock,
  Heart,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Star,
  Trash2,
  Truck,
  User,
  Wallet,
  X,
} from "lucide-react";
import { StoreShell } from "@/components/store/StoreShell";
import { Badge, Button, Dialog, DialogContent, DialogHeader, DialogTitle, Input, Label, Textarea } from "@/components/kit";
import { apiFetch, API_BASE, formatBDT, formatDate } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface CustomerProfile {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  district?: string;
  avatar?: string;
}

type TabKey = "overview" | "orders" | "reviews" | "wishlist" | "profile";

const STATUS_STYLE: Record<string, string> = {
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  Confirmed: "bg-sky-50 text-sky-700 border-sky-200",
  Processing: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Shipped: "bg-violet-50 text-violet-700 border-violet-200",
  Delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Cancelled: "bg-rose-50 text-rose-700 border-rose-200",
  Returned: "bg-slate-100 text-slate-600 border-slate-200",
  "On Hold": "bg-amber-50 text-amber-700 border-amber-200",
};

export default function CustomerDashboardPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const { wishlist, toggleWishlist, addItem, setDrawerOpen } = useCart();

  const [tab, setTab] = useState<TabKey>("overview");
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [ready, setReady] = useState(false);

  // Dashboard data from backend
  const [orders, setOrders] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    deliveredOrders: 0,
    totalSpent: 0,
  });
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [statusFilter, setStatusFilter] = useState("All");
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [reviewedKeys, setReviewedKeys] = useState<string[]>([]);
  const [myReviews, setMyReviews] = useState<any[]>([]);

  // Delivered Order Review Modal state
  const [reviewTarget, setReviewTarget] = useState<{
    orderNumber: string;
    productName: string;
    image?: string;
  } | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviewPhotos, setReviewPhotos] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const reviewPhotoRef = useRef<HTMLInputElement>(null);

  // Profile form state
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [district, setDistrict] = useState("Dhaka");
  const [avatar, setAvatar] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const persistCustomer = (profile: CustomerProfile | null) => {
    if (profile) {
      localStorage.setItem("eb_customer", JSON.stringify(profile));
    } else {
      localStorage.removeItem("eb_customer");
    }
    setCustomer(profile);
    window.dispatchEvent(new Event("eb-customer-updated"));
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem("eb_customer");
      if (raw) {
        const parsed: CustomerProfile = JSON.parse(raw);
        setCustomer(parsed);
        setName(parsed.name || "");
        setPhone(parsed.phone || "");
        setEmail(parsed.email || "");
        setAddress(parsed.address || "");
        setDistrict(parsed.district || "Dhaka");
        setAvatar(parsed.avatar || "");
      }
    } catch {
      // ignore
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!customer) return;
    setLoadingOrders(true);
    const params = new URLSearchParams();
    if (customer.phone) params.set("phone", customer.phone);
    if (customer.email) params.set("email", customer.email);

    apiFetch<any>(`/api/store/customer/dashboard?${params.toString()}`)
      .then((res) => {
        setOrders(res.orders || []);
        if (res.stats) setStats(res.stats);
        if (Array.isArray(res.reviewedKeys)) setReviewedKeys(res.reviewedKeys);
        if (Array.isArray(res.reviews)) setMyReviews(res.reviews);
        if (res.customer) {
          setAddress((prev) => prev || res.customer.address || "");
          setDistrict((prev) => prev || res.customer.district || "Dhaka");
        }
      })
      .catch(() => {})
      .finally(() => setLoadingOrders(false));

    apiFetch<any>("/api/store/bootstrap")
      .then((b) => setAllProducts(b.products || []))
      .catch(() => {});
  }, [customer?.phone, customer?.email]);

  const handlePhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !customer) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Please choose an image under 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      setAvatar(dataUrl);
      persistCustomer({ ...customer, avatar: dataUrl });
      toast.success("Profile picture updated!");
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Name is required");
      return;
    }
    setSavingProfile(true);
    const updated: CustomerProfile = {
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      district: district.trim() || "Dhaka",
      avatar: avatar.trim(),
    };
    try {
      await apiFetch("/api/store/customer/profile", {
        method: "PUT",
        body: JSON.stringify(updated),
      });
      persistCustomer(updated);
      toast.success("Profile & delivery address saved!");
    } catch (err: any) {
      persistCustomer(updated);
      toast.success("Profile saved locally!");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleReorder = (order: any) => {
    (order.items || []).forEach((it: any) => {
      addItem(
        {
          productId: it.productId || it.name,
          slug: it.slug || "",
          name: it.name,
          image: it.image || "",
          unitPrice: Number(it.unitPrice || 0),
          variant: it.variant || "",
        },
        Number(it.qty || 1)
      );
    });
    setDrawerOpen(true);
    toast.success(`Added items from ${order.orderNumber} to cart!`);
  };

  const openReviewModal = (orderNumber: string, item: any) => {
    setReviewTarget({
      orderNumber,
      productName: item.name,
      image: item.image || "",
    });
    setReviewRating(5);
    setReviewText("");
    setReviewPhotos([]);
  };

  const handleReviewPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (reviewPhotos.length + files.length > 4) {
      toast.error("Maximum 4 photos allowed per review");
      return;
    }
    setUploadingPhoto(true);
    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch(`${API_BASE}/api/store/reviews/upload`, {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok || !data?.url) {
          throw new Error(data?.error || "Photo upload failed");
        }
        setReviewPhotos((prev) => [...prev, data.url]);
      }
      toast.success("Photo uploaded!");
    } catch (err: any) {
      toast.error(err?.message || "Could not upload photo");
    } finally {
      setUploadingPhoto(false);
      if (reviewPhotoRef.current) reviewPhotoRef.current.value = "";
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget || !reviewText.trim()) return;
    setSubmittingReview(true);
    try {
      const res = await apiFetch<{ message?: string; review?: any }>("/api/store/reviews", {
        method: "POST",
        body: JSON.stringify({
          productName: reviewTarget.productName,
          orderNumber: reviewTarget.orderNumber,
          reviewerName: customer?.name || "Verified Buyer",
          reviewerPhone: customer?.phone || "",
          rating: reviewRating,
          reviewText: reviewText.trim(),
          images: reviewPhotos,
        }),
      });
      const key = `${reviewTarget.orderNumber}::${reviewTarget.productName}`;
      setReviewedKeys((prev) => [...prev, key]);
      if (res.review) {
        setMyReviews((prev) => [res.review, ...prev]);
      }
      setReviewTarget(null);
      toast.success(res.message || "ধন্যবাদ! আপনার রিভিউ জমা হয়েছে।");
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit review");
    } finally {
      setSubmittingReview(false);
    }
  };

  const resolveProductHref = (itemOrName: any): string | null => {
    if (typeof itemOrName === "object" && itemOrName?.slug) {
      return `/products/${itemOrName.slug}`;
    }
    const id = typeof itemOrName === "object" ? itemOrName?.productId : "";
    const targetName =
      typeof itemOrName === "string" ? itemOrName : itemOrName?.name || "";
    const found = allProducts.find(
      (p) =>
        (id && p._id === id) ||
        (targetName && p.name?.toLowerCase() === targetName.toLowerCase())
    );
    return found?.slug ? `/products/${found.slug}` : null;
  };

  const pendingReviewItems = orders
    .filter((o) => o.status === "Delivered")
    .flatMap((o) =>
      (o.items || []).map((it: any) => ({
        orderNumber: o.orderNumber,
        item: it,
        key: `${o.orderNumber}::${it.name}`,
      }))
    )
    .filter((x) => !reviewedKeys.includes(x.key));

  const handleSignOut = () => {
    persistCustomer(null);
    toast.info("Signed out successfully");
    router.push("/");
  };

  const wishlistProducts = allProducts.filter((p) => wishlist.includes(p._id));
  const filteredOrders =
    statusFilter === "All"
      ? orders
      : orders.filter((o) => o.status === statusFilter);

  const initials = (customer?.name || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <StoreShell>
      <div className="w-full min-w-0 max-w-[1320px] mx-auto px-3 sm:px-4 py-5 sm:py-8">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handlePhotoFile}
        />

        {!ready ? (
          <div className="eb-card p-12 text-center text-sm text-slate-500">
            Loading your dashboard...
          </div>
        ) : !customer ? (
          <div className="eb-card max-w-md mx-auto p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <User className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Sign in to Customer Dashboard</h1>
            <p className="text-xs text-slate-500">
              আপনার অর্ডার, উইশলিস্ট এবং প্রোফাইল দেখতে অনুগ্রহ করে সাইন ইন করুন।
            </p>
            <Button size="lg" className="w-full" asChild>
              <Link href="/login">Sign In / Create Account</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-6 items-start">
            {/* ==================== MOBILE COMPACT PROFILE + PILL TABS (< lg) ==================== */}
            <div className="lg:hidden space-y-3">
              {/* Compact Horizontal Profile Card */}
              <div className="eb-card p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative w-12 h-12 shrink-0">
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-indigo-600 text-white flex items-center justify-center text-base font-bold ring-2 ring-indigo-50">
                      {customer.avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={customer.avatar}
                          alt={customer.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        initials
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      aria-label="Change profile picture"
                      className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-white border border-slate-200 shadow text-indigo-600 flex items-center justify-center cursor-pointer"
                    >
                      <Camera className="w-2.5 h-2.5" />
                    </button>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2 className="text-sm font-bold text-slate-900 truncate">{customer.name}</h2>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">
                      {customer.email || customer.phone || "Verified Customer"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-600 text-[11px] font-semibold cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign Out
                </button>
              </div>

              {/* Horizontal Scrollable Pill Tabs */}
              <nav className="flex overflow-x-auto no-scrollbar gap-1.5 pb-0.5">
                {[
                  { key: "overview", label: "Overview", icon: LayoutDashboard },
                  { key: "orders", label: `Orders (${stats.totalOrders})`, icon: Package },
                  { key: "reviews", label: `Reviews (${myReviews.length})`, icon: Star },
                  { key: "wishlist", label: `Wishlist (${wishlist.length})`, icon: Heart },
                  { key: "profile", label: "Profile", icon: User },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setTab(item.key as TabKey)}
                      className={cn(
                        "shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap",
                        active
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                          : "bg-white text-slate-600 border-slate-200/80 hover:bg-slate-50"
                      )}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* ==================== DESKTOP LEFT SIDEBAR (lg+) ==================== */}
            <aside className="hidden lg:block lg:col-span-3 min-w-0 space-y-4">
              <div className="eb-card p-5 text-center space-y-3">
                <div className="relative w-20 h-20 mx-auto">
                  <div className="w-20 h-20 rounded-full overflow-hidden bg-indigo-600 text-white flex items-center justify-center text-xl font-bold ring-4 ring-indigo-50">
                    {customer.avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={customer.avatar}
                        alt={customer.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      initials
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-white border border-slate-200 shadow text-indigo-600 hover:bg-indigo-50 flex items-center justify-center cursor-pointer"
                    title="Change profile picture"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-0.5">
                  <h2 className="text-base font-bold text-slate-900">{customer.name}</h2>
                  {customer.phone && <p className="text-xs text-slate-500">{customer.phone}</p>}
                  {customer.email && (
                    <p className="text-xs text-slate-400 truncate">{customer.email}</p>
                  )}
                </div>

                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                  <CheckCircle2 className="w-3 h-3" /> Verified Customer
                </div>
              </div>

              <nav className="eb-card p-2 space-y-1">
                {[
                  { key: "overview", label: "Dashboard Overview", icon: LayoutDashboard },
                  { key: "orders", label: `My Orders (${stats.totalOrders})`, icon: Package },
                  { key: "reviews", label: `My Reviews (${myReviews.length})`, icon: Star },
                  { key: "wishlist", label: `Wishlist (${wishlist.length})`, icon: Heart },
                  { key: "profile", label: "Profile & Address", icon: User },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setTab(item.key as TabKey)}
                      className={cn(
                        "w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer",
                        active
                          ? "bg-indigo-600 text-white shadow-xs"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      )}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}

                <div className="pt-2 mt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </nav>
            </aside>

            {/* ==================== RIGHT MAIN CONTENT ==================== */}
            <section className="lg:col-span-9 min-w-0 space-y-4 sm:space-y-6">
              {/* ---------- OVERVIEW TAB ---------- */}
              {tab === "overview" && (
                <>
                  {/* Welcome Banner */}
                  <div className="rounded-2xl bg-gradient-to-r from-[#0E1525] via-[#1B2542] to-indigo-700 text-white p-4 sm:p-6 flex flex-wrap items-center justify-between gap-3 sm:gap-4 shadow-sm">
                    <div className="space-y-1">
                      <p className="text-[11px] sm:text-xs font-medium text-indigo-200">
                        স্বাগতম, Easy Bazar Customer Dashboard
                      </p>
                      <h1 className="text-lg sm:text-2xl font-bold tracking-tight">
                        Hello, {customer.name.split(" ")[0]}!
                      </h1>
                      <p className="text-[11.5px] sm:text-xs text-slate-300">
                        এখান থেকে আপনার সব অর্ডার, ডেলিভারি স্ট্যাটাস, উইশলিস্ট এবং ঠিকানা ম্যানেজ করতে পারবেন।
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="secondary" size="sm" asChild>
                        <Link href="/shop">
                          <ShoppingBag className="w-3.5 h-3.5" /> Shop Now
                        </Link>
                      </Button>
                      <Button
                        size="sm"
                        className="bg-white/15 hover:bg-white/25 text-white border border-white/20"
                        asChild
                      >
                        <Link href="/track/order">
                          <Truck className="w-3.5 h-3.5" /> Track Order
                        </Link>
                      </Button>
                    </div>
                  </div>

                  {/* 4 KPI Stat Cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                    {[
                      {
                        label: "Total Orders",
                        value: stats.totalOrders,
                        icon: Package,
                        color: "bg-indigo-50 text-indigo-600",
                      },
                      {
                        label: "Active Orders",
                        value: stats.pendingOrders,
                        icon: Clock,
                        color: "bg-amber-50 text-amber-600",
                      },
                      {
                        label: "Delivered",
                        value: stats.deliveredOrders,
                        icon: CheckCircle2,
                        color: "bg-emerald-50 text-emerald-600",
                      },
                      {
                        label: "Total Spent",
                        value: formatBDT(stats.totalSpent),
                        icon: Wallet,
                        color: "bg-violet-50 text-violet-600",
                      },
                    ].map((s) => {
                      const Icon = s.icon;
                      return (
                        <div key={s.label} className="eb-card p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3.5">
                          <div
                            className={cn(
                              "w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0",
                              s.color
                            )}
                          >
                            <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[10.5px] sm:text-[11px] font-medium text-slate-500 truncate">{s.label}</div>
                            <div className="text-base sm:text-lg font-bold text-slate-900 truncate">{s.value}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Delivered Orders Pending Review Card */}
                  {pendingReviewItems.length > 0 && (
                    <div className="eb-card p-5 border-amber-200/80 bg-gradient-to-br from-amber-50/60 via-white to-indigo-50/40 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                            <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-slate-900">
                              ডেলিভারি পাওয়া পণ্যে রিভিউ দিন!
                            </h3>
                            <p className="text-[11px] text-slate-500">
                              আপনার অর্ডার ডেলিভারি হয়েছে — ছবি ও মতামত শেয়ার করুন।
                            </p>
                          </div>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                          {pendingReviewItems.length} item(s) waiting
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {pendingReviewItems.slice(0, 4).map(({ orderNumber, item, key }) => (
                          <div
                            key={key}
                            className="p-3 rounded-xl bg-white border border-slate-200/80 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-11 h-11 rounded-lg bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                                {item.image ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <Package className="w-4 h-4 text-slate-400" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 truncate">
                                  {item.name}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  Order #{orderNumber}
                                </div>
                              </div>
                            </div>
                            <Button
                              size="sm"
                              onClick={() => openReviewModal(orderNumber, item)}
                              className="shrink-0"
                            >
                              <Star className="w-3.5 h-3.5" /> Write Review
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recent Orders */}
                  <div className="eb-card overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">Recent Orders</h3>
                        <p className="text-[11px] text-slate-500">
                          আপনার সর্বশেষ অর্ডারগুলোর তালিকা
                        </p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => setTab("orders")}>
                        View All
                      </Button>
                    </div>

                    {loadingOrders ? (
                      <div className="p-8 text-center text-xs text-slate-500">
                        Loading your orders...
                      </div>
                    ) : orders.length === 0 ? (
                      <div className="p-10 text-center space-y-3">
                        <Package className="w-10 h-10 text-slate-300 mx-auto" />
                        <div className="text-sm font-semibold text-slate-700">No orders yet</div>
                        <p className="text-xs text-slate-500">
                          আপনার মোবাইল নম্বর ({customer.phone || "Not set"}) দিয়ে এখনো কোনো অর্ডার পাওয়া যায়নি।
                        </p>
                        <Button size="sm" asChild>
                          <Link href="/shop">Start Shopping</Link>
                        </Button>
                      </div>
                    ) : (
                      <>
                        {/* Mobile Compact Order Cards */}
                        <div className="sm:hidden divide-y divide-slate-100">
                          {orders.slice(0, 5).map((o) => (
                            <div key={o._id} className="p-3.5 space-y-2 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-indigo-700">{o.orderNumber}</span>
                                <Badge
                                  variant="outline"
                                  className={STATUS_STYLE[o.status] || "bg-slate-100 text-slate-600"}
                                >
                                  {o.status}
                                </Badge>
                              </div>
                              <div className="flex items-center justify-between text-[11px] text-slate-500">
                                <span>
                                  {formatDate(o.createdAt)} •{" "}
                                  {(o.items || []).reduce((s: number, it: any) => s + (it.qty || 1), 0)} item(s)
                                </span>
                                <span className="font-bold text-slate-900 text-xs">
                                  {formatBDT(o.total)}
                                </span>
                              </div>
                              <div className="flex justify-end">
                                <Link
                                  href={`/track/order?id=${encodeURIComponent(o.orderNumber)}`}
                                  className="text-indigo-600 font-semibold hover:underline"
                                >
                                  Track Order →
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Desktop Table */}
                        <div className="hidden sm:block overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50/80 text-slate-500 uppercase text-[10px] tracking-wider">
                              <tr>
                                <th className="px-5 py-3">Order ID</th>
                                <th className="px-5 py-3">Date</th>
                                <th className="px-5 py-3">Items</th>
                                <th className="px-5 py-3">Total</th>
                                <th className="px-5 py-3">Status</th>
                                <th className="px-5 py-3 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {orders.slice(0, 5).map((o) => (
                                <tr key={o._id} className="hover:bg-slate-50/60">
                                  <td className="px-5 py-3.5 font-bold text-indigo-700">
                                    {o.orderNumber}
                                  </td>
                                  <td className="px-5 py-3.5 text-slate-500">
                                    {formatDate(o.createdAt)}
                                  </td>
                                  <td className="px-5 py-3.5 text-slate-700">
                                    {(o.items || []).reduce((s: number, it: any) => s + (it.qty || 1), 0)} item(s)
                                  </td>
                                  <td className="px-5 py-3.5 font-bold text-slate-900">
                                    {formatBDT(o.total)}
                                  </td>
                                  <td className="px-5 py-3.5">
                                    <Badge
                                      variant="outline"
                                      className={STATUS_STYLE[o.status] || "bg-slate-100 text-slate-600"}
                                    >
                                      {o.status}
                                    </Badge>
                                  </td>
                                  <td className="px-5 py-3.5 text-right">
                                    <Link
                                      href={`/track/order?id=${encodeURIComponent(o.orderNumber)}`}
                                      className="text-indigo-600 font-semibold hover:underline"
                                    >
                                      Track →
                                    </Link>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>
                </>
              )}

              {/* ---------- MY ORDERS TAB ---------- */}
              {tab === "orders" && (
                <div className="space-y-4">
                  <div className="eb-card p-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">My Orders</h2>
                      <p className="text-xs text-slate-500">
                        Total {orders.length} order(s) linked to your account
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {["All", "Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"].map(
                        (st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setStatusFilter(st)}
                            className={cn(
                              "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                              statusFilter === st
                                ? "bg-indigo-600 text-white"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            )}
                          >
                            {st}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {filteredOrders.length === 0 ? (
                    <div className="eb-card p-10 text-center space-y-3">
                      <Package className="w-10 h-10 text-slate-300 mx-auto" />
                      <div className="text-sm font-semibold text-slate-700">
                        No {statusFilter === "All" ? "" : statusFilter.toLowerCase()} orders found
                      </div>
                      <Button size="sm" asChild>
                        <Link href="/shop">Browse Products</Link>
                      </Button>
                    </div>
                  ) : (
                    filteredOrders.map((o) => (
                      <div key={o._id} className="eb-card p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-bold text-indigo-700">
                              {o.orderNumber}
                            </span>
                            <Badge
                              variant="outline"
                              className={STATUS_STYLE[o.status] || "bg-slate-100 text-slate-600"}
                            >
                              {o.status}
                            </Badge>
                            <span className="text-xs text-slate-400">
                              {formatDate(o.createdAt)}
                            </span>
                          </div>
                          <div className="text-sm font-bold text-slate-900">
                            Total: {formatBDT(o.total)}
                          </div>
                        </div>

                        <div className="space-y-2.5">
                          {(o.items || []).map((it: any, idx: number) => {
                            const href = resolveProductHref(it);
                            const rowInner = (
                              <>
                                <div className="w-11 h-11 rounded-lg bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                                  {it.image ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={it.image}
                                      alt={it.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <Package className="w-4 h-4 text-slate-400" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors truncate">
                                    {it.name}
                                  </div>
                                  <div className="text-[11px] text-slate-500">
                                    Qty: {it.qty} × {formatBDT(it.unitPrice)}
                                    {it.variant ? ` • ${it.variant}` : ""}
                                  </div>
                                </div>
                              </>
                            );
                            return (
                              <div
                                key={idx}
                                className="flex items-center justify-between gap-3 text-xs"
                              >
                                {href ? (
                                  <Link
                                    href={href}
                                    className="group flex items-center gap-3 min-w-0 flex-1"
                                  >
                                    {rowInner}
                                  </Link>
                                ) : (
                                  <div className="flex items-center gap-3 min-w-0 flex-1">
                                    {rowInner}
                                  </div>
                                )}
                                <div className="font-bold text-slate-800 shrink-0">
                                  {formatBDT(it.subtotal || it.qty * it.unitPrice)}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="text-slate-500 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span>
                              {o.deliveryAddress} ({o.deliveryZone}) • {o.paymentMethod}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            {o.status === "Delivered" &&
                              (o.items || []).map((it: any, rIdx: number) => {
                                const rKey = `${o.orderNumber}::${it.name}`;
                                const done = reviewedKeys.includes(rKey);
                                return done ? (
                                  <span
                                    key={rIdx}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Reviewed
                                  </span>
                                ) : (
                                  <Button
                                    key={rIdx}
                                    size="sm"
                                    variant="outline"
                                    className="border-amber-300 bg-amber-50/70 text-amber-800 hover:bg-amber-100"
                                    onClick={() => openReviewModal(o.orderNumber, it)}
                                  >
                                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                                    Write Review
                                  </Button>
                                );
                              })}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleReorder(o)}
                            >
                              <RefreshCw className="w-3.5 h-3.5" /> Reorder
                            </Button>
                            <Button size="sm" asChild>
                              <Link
                                href={`/track/order?id=${encodeURIComponent(o.orderNumber)}`}
                              >
                                <Truck className="w-3.5 h-3.5" /> Track Order
                              </Link>
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* ---------- MY REVIEWS TAB ---------- */}
              {tab === "reviews" && (
                <div className="space-y-4">
                  <div className="eb-card p-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">My Product Reviews</h2>
                      <p className="text-xs text-slate-500">
                        আপনি যে যে প্রোডাক্টে রিভিউ দিয়েছেন তার তালিকা ({myReviews.length})
                      </p>
                    </div>
                    {pendingReviewItems.length > 0 && (
                      <Button size="sm" onClick={() => setTab("orders")}>
                        {pendingReviewItems.length} Pending Review(s) →
                      </Button>
                    )}
                  </div>

                  {myReviews.length === 0 ? (
                    <div className="eb-card p-10 text-center space-y-3">
                      <Star className="w-10 h-10 text-slate-300 mx-auto" />
                      <div className="text-sm font-semibold text-slate-700">
                        You haven&apos;t written any reviews yet
                      </div>
                      <p className="text-xs text-slate-500">
                        অর্ডার Delivered হলে My Orders থেকে রিভিউ দিতে পারবেন।
                      </p>
                      <Button size="sm" onClick={() => setTab("orders")}>
                        View My Orders
                      </Button>
                    </div>
                  ) : (
                    myReviews.map((r: any) => {
                      const href = resolveProductHref(r.productName);
                      return (
                        <div key={r._id} className="eb-card p-5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="space-y-0.5">
                              {href ? (
                                <Link
                                  href={href}
                                  className="text-sm font-bold text-indigo-700 hover:underline"
                                >
                                  {r.productName} →
                                </Link>
                              ) : (
                                <div className="text-sm font-bold text-slate-900">
                                  {r.productName}
                                </div>
                              )}
                              <div className="text-[11px] text-slate-400">
                                {r.orderNumber ? `Order #${r.orderNumber} • ` : ""}
                                {formatDate(r.createdAt)}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="flex items-center gap-0.5 text-amber-400">
                                {Array.from({ length: r.rating || 5 }).map((_, i) => (
                                  <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                                ))}
                              </div>
                              <Badge
                                variant="outline"
                                className={
                                  r.status === "Approved"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : r.status === "Rejected"
                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                    : "bg-amber-50 text-amber-700 border-amber-200"
                                }
                              >
                                {r.status || "Pending"}
                              </Badge>
                            </div>
                          </div>

                          <p className="text-xs text-slate-700 leading-relaxed">{r.reviewText}</p>

                          {Array.isArray(r.images) && r.images.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {r.images.map((url: string, idx: number) => (
                                <a
                                  key={idx}
                                  href={url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 block hover:opacity-90"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={url}
                                    alt="Review photo"
                                    className="w-full h-full object-cover"
                                  />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* ---------- WISHLIST TAB ---------- */}
              {tab === "wishlist" && (
                <div className="eb-card p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">Saved Wishlist</h2>
                      <p className="text-xs text-slate-500">
                        আপনার পছন্দের প্রোডাক্টগুলো এখানে সংরক্ষিত আছে
                      </p>
                    </div>
                    <Button size="sm" variant="outline" asChild>
                      <Link href="/shop">Explore More</Link>
                    </Button>
                  </div>

                  {wishlistProducts.length === 0 ? (
                    <div className="py-10 text-center space-y-3">
                      <Heart className="w-10 h-10 text-slate-300 mx-auto" />
                      <div className="text-sm font-semibold text-slate-700">
                        Your wishlist is empty
                      </div>
                      <Button size="sm" asChild>
                        <Link href="/shop">Browse Products</Link>
                      </Button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {wishlistProducts.map((p) => {
                        const price = p.salePrice > 0 ? p.salePrice : p.regularPrice;
                        return (
                          <div
                            key={p._id}
                            className="rounded-xl border border-slate-200/80 bg-white p-3 flex flex-col gap-3"
                          >
                            <Link
                              href={`/products/${p.slug}`}
                              className="aspect-[4/3] rounded-lg bg-slate-50 overflow-hidden block"
                            >
                              {p.thumbnail ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={p.thumbnail}
                                  alt={p.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-300">
                                  <Package className="w-8 h-8" />
                                </div>
                              )}
                            </Link>
                            <div className="flex-1 space-y-1">
                              <Link
                                href={`/products/${p.slug}`}
                                className="text-xs font-bold text-slate-900 hover:text-indigo-600 line-clamp-2"
                              >
                                {p.name}
                              </Link>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-indigo-700">
                                  {formatBDT(price)}
                                </span>
                                {p.salePrice > 0 && p.regularPrice > p.salePrice && (
                                  <span className="text-xs text-slate-400 line-through">
                                    {formatBDT(p.regularPrice)}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                className="flex-1"
                                onClick={() => {
                                  addItem(
                                    {
                                      productId: p._id,
                                      slug: p.slug,
                                      name: p.name,
                                      image: p.thumbnail || "",
                                      unitPrice: price,
                                    },
                                    1
                                  );
                                  toast.success("Added to cart!");
                                }}
                              >
                                <ShoppingCart className="w-3.5 h-3.5" /> Add
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-rose-600 hover:bg-rose-50"
                                onClick={() => toggleWishlist(p._id)}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ---------- PROFILE & ADDRESS TAB ---------- */}
              {tab === "profile" && (
                <form onSubmit={handleSaveProfile} className="eb-card p-6 space-y-5">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Profile & Delivery Address</h2>
                    <p className="text-xs text-slate-500">
                      আপনার তথ্য আপডেট করুন — চেকআউট ও অর্ডার ট্র্যাকিং আরও সহজ হবে।
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label>Full Name *</Label>
                      <Input
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="আপনার নাম"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Mobile Number *</Label>
                      <Input
                        required
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="01XXXXXXXXX"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Email Address</Label>
                      <Input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>District / City</Label>
                      <Input
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        placeholder="Dhaka"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <Label>Default Delivery Address</Label>
                      <Input
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="House, Road, Area, Thana..."
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <Label>Profile Picture URL (or click camera icon on left)</Label>
                      <Input
                        value={avatar}
                        onChange={(e) => setAvatar(e.target.value)}
                        placeholder="https://i.ibb.co/..."
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                    <Button type="submit" disabled={savingProfile}>
                      {savingProfile ? "Saving..." : "Save Profile Changes"}
                    </Button>
                  </div>
                </form>
              )}
            </section>
          </div>
        )}

        {/* ==================== WRITE REVIEW MODAL (WITH PHOTO UPLOAD) ==================== */}
        <Dialog open={!!reviewTarget} onOpenChange={(o) => !o && setReviewTarget(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Write a Product Review</DialogTitle>
            </DialogHeader>
            {reviewTarget && (
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="w-12 h-12 rounded-lg bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                    {reviewTarget.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={reviewTarget.image}
                        alt={reviewTarget.productName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {reviewTarget.productName}
                    </div>
                    <div className="text-[11px] text-emerald-700 font-medium">
                      Delivered • Order #{reviewTarget.orderNumber}
                    </div>
                  </div>
                </div>

                {/* Star Rating Picker */}
                <div className="space-y-1.5">
                  <Label>Your Rating *</Label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="p-1 cursor-pointer transition-transform hover:scale-110"
                      >
                        <Star
                          className={cn(
                            "w-7 h-7",
                            star <= reviewRating
                              ? "fill-amber-400 text-amber-400"
                              : "text-slate-300"
                          )}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-semibold text-slate-600">
                      {reviewRating === 5
                        ? "অসাধারণ (5/5)"
                        : reviewRating === 4
                        ? "খুব ভালো (4/5)"
                        : reviewRating === 3
                        ? "ভালো (3/5)"
                        : reviewRating === 2
                        ? "মোটামুটি (2/5)"
                        : "খারাপ (1/5)"}
                    </span>
                  </div>
                </div>

                {/* Review Message */}
                <div className="space-y-1.5">
                  <Label>Your Review Message *</Label>
                  <Textarea
                    required
                    rows={3}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="পণ্যটি কেমন লেগেছে তা লিখুন..."
                  />
                </div>

                {/* Photo Upload (ImgBB) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Add Photos (optional, up to 4)</Label>
                    <input
                      ref={reviewPhotoRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={handleReviewPhotoUpload}
                    />
                    <button
                      type="button"
                      disabled={uploadingPhoto || reviewPhotos.length >= 4}
                      onClick={() => reviewPhotoRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      {uploadingPhoto ? "Uploading..." : "Upload Photo"}
                    </button>
                  </div>

                  {reviewPhotos.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {reviewPhotos.map((url, idx) => (
                        <div
                          key={idx}
                          className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 bg-slate-50"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={url} alt="Review" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() =>
                              setReviewPhotos((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-slate-900/75 text-white flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={submittingReview || uploadingPhoto}
                >
                  {submittingReview ? "Submitting..." : "Submit Review"}
                </Button>
              </form>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </StoreShell>
  );
}
