"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BarChart3,
  MessageSquare,
  ShoppingBag,
  ShoppingCart,
  MonitorSmartphone,
  RotateCcw,
  Users,
  ShieldBan,
  TicketPercent,
  Package,
  Boxes,
  FolderTree,
  Award,
  Warehouse,
  Home,
  Images,
  Sparkles,
  PanelBottom,
  Star,
  Menu,
  MessageSquareHeart,
  Megaphone,
  HelpCircle,
  Layers,
  FileText,
  Rocket,
  MessageCircle,
  Settings,
  Plug,
  UserCog,
  ScrollText,
  DatabaseZap,
  UserCircle,
  Bell,
  ChevronDown,
  PanelLeft,
  ExternalLink,
  LogOut,
  Store,
  Search,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, formatBDT, formatDateTime } from "@/lib/api";
import {
  Button,
  Avatar,
  AvatarFallback,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/kit";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
      { label: "Reports", href: "/admin/reports", icon: BarChart3 },
      { label: "Chat", href: "/admin/chat", icon: MessageSquare },
    ],
  },
  {
    title: "Sales",
    items: [
      { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
      { label: "Incomplete Checkouts", href: "/admin/incomplete-checkouts", icon: ShoppingCart },
      { label: "POS", href: "/admin/pos", icon: MonitorSmartphone },
      { label: "Returns", href: "/admin/returns", icon: RotateCcw },
      { label: "Customers", href: "/admin/customers", icon: Users },
      { label: "Blocked Customers", href: "/admin/blocked-customers", icon: ShieldBan },
      { label: "Coupons", href: "/admin/coupons", icon: TicketPercent },
    ],
  },
  {
    title: "Catalog",
    items: [
      { label: "Products", href: "/admin/products", icon: Package },
      { label: "Combo Products", href: "/admin/combo-products", icon: Boxes },
      { label: "Categories", href: "/admin/categories", icon: FolderTree },
      { label: "Brands", href: "/admin/brands", icon: Award },
      { label: "Inventory", href: "/admin/inventory", icon: Warehouse },
    ],
  },
  {
    title: "Content",
    items: [
      { label: "Homepage", href: "/admin/homepage", icon: Home },
      { label: "Hero Slider", href: "/admin/hero-slider", icon: Images },
      { label: "Hero Badges", href: "/admin/hero-badges", icon: Sparkles },
      { label: "Footer & Contact", href: "/admin/footer", icon: PanelBottom },
      { label: "Reviews", href: "/admin/reviews", icon: Star },
      { label: "Menu Manager", href: "/admin/menus", icon: Menu },
      { label: "Product Reviews", href: "/admin/product-reviews", icon: MessageSquareHeart },
      { label: "Popup Ads", href: "/admin/popup-ads", icon: Megaphone },
      { label: "FAQs", href: "/admin/faqs", icon: HelpCircle },
      { label: "Features", href: "/admin/features", icon: Layers },
      { label: "Pages", href: "/admin/pages", icon: FileText },
      { label: "Landing Page", href: "/admin/landing-pages", icon: Rocket },
      { label: "WhatsApp Templates", href: "/admin/whatsapp-templates", icon: MessageCircle },
    ],
  },
  {
    title: "System",
    items: [
      { label: "Settings", href: "/admin/settings", icon: Settings },
      { label: "Integrations", href: "/admin/integrations", icon: Plug },
      { label: "Users & Roles", href: "/admin/users", icon: UserCog },
      { label: "Logs", href: "/admin/logs", icon: ScrollText },
      { label: "Cache", href: "/admin/cache", icon: DatabaseZap },
      { label: "My Profile", href: "/admin/profile", icon: UserCircle },
    ],
  },
];

function getPageTitle(pathname: string): string {
  if (pathname === "/admin/notifications") return "Notifications";
  if (pathname === "/admin/orders/new") return "Create New Order";
  if (pathname.startsWith("/admin/orders/")) return "Order Details";
  for (const g of NAV_GROUPS) {
    for (const item of g.items) {
      if (pathname === item.href || pathname.startsWith(item.href + "/")) {
        return item.label;
      }
    }
  }
  return "Dashboard";
}

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [menuQuery, setMenuQuery] = useState("");
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadChats, setUnreadChats] = useState(0);

  useEffect(() => {
    document.title =
      pathname === "/admin/login"
        ? "Admin Login — Easy Bazar"
        : `Admin Panel — Easy Bazar`;
  }, [pathname]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, pathname, router]);

  const refreshBadges = () => {
    apiFetch("/api/overview/notifications")
      .then((d) => {
        setNotifications((d.items || []).slice(0, 5));
        setUnreadCount(d.unreadCount || 0);
      })
      .catch(() => {});
    apiFetch("/api/overview/chats?tab=unread")
      .then((d) => setUnreadChats((d.conversations || []).length))
      .catch(() => {});
  };

  useEffect(() => {
    if (!user) return;
    refreshBadges();
  }, [user, pathname]);

  useEffect(() => {
    if (!user) return;
    const onUpdated = () => refreshBadges();
    window.addEventListener("eb-notifications-updated", onUpdated);
    return () => window.removeEventListener("eb-notifications-updated", onUpdated);
  }, [user]);

  const handleHeaderMarkAllRead = async () => {
    try {
      await apiFetch("/api/overview/notifications/mark-all-read", { method: "PATCH" });
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      window.dispatchEvent(new Event("eb-notifications-updated"));
    } catch {
      // ignore
    }
  };

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FB]">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-500">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 animate-pulse" />
          Loading Easy Bazar...
        </div>
      </div>
    );
  }

  const toggleGroup = (title: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const qLower = menuQuery.trim().toLowerCase();
  const filteredGroups = NAV_GROUPS.map((g) => ({
    ...g,
    items: qLower
      ? g.items.filter((i) => i.label.toLowerCase().includes(qLower))
      : g.items,
  })).filter((g) => g.items.length > 0);

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex flex-col h-full bg-[#0E1525] text-slate-300 border-r border-slate-800/80 select-none">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/[0.06] shrink-0">
        <Link
          href="/admin/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-3 group"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/favicon.svg"
            alt="Easy Bazar"
            className="w-9 h-9 rounded-xl shadow-md shadow-indigo-500/25 ring-1 ring-white/15 transition-transform group-hover:scale-[1.03]"
          />
          <div className="leading-tight">
            <div className="font-bold text-[15px] tracking-tight text-white">Easy Bazar</div>
            <div className="text-[11px] font-medium text-slate-400">ইজি বাজার অ্যাডমিন</div>
          </div>
        </Link>
        {onNavigate ? (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close menu"
            className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Live
          </span>
        )}
      </div>

      {/* Quick Menu Search */}
      <div className="px-3 pt-3 pb-2 shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={menuQuery}
            onChange={(e) => setMenuQuery(e.target.value)}
            placeholder="Search menu..."
            className="w-full h-8 pl-8 pr-7 rounded-xl bg-white/[0.05] border border-white/[0.08] text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400/50 focus:bg-white/[0.08] transition-colors"
          />
          {menuQuery && (
            <button
              type="button"
              onClick={() => setMenuQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto eb-sidebar-scroll py-2 px-3 space-y-4">
        {filteredGroups.map((group, gIdx) => {
          const isCollapsed = !qLower && collapsedGroups[group.title];
          return (
            <div key={group.title} className={cn(gIdx > 0 && "pt-2 border-t border-white/[0.05]")}>
              <button
                type="button"
                onClick={() => toggleGroup(group.title)}
                className="w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
              >
                <span>{group.title}</span>
                <span className="flex items-center gap-1.5">
                  {isCollapsed && (
                    <span className="text-[10px] font-medium text-slate-500">
                      {group.items.length}
                    </span>
                  )}
                  <ChevronDown
                    className={cn(
                      "w-3.5 h-3.5 transition-transform duration-200",
                      isCollapsed && "-rotate-90"
                    )}
                  />
                </span>
              </button>

              {!isCollapsed && (
                <div className="mt-1 space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active =
                      pathname === item.href ||
                      (item.href !== "/admin/dashboard" && pathname.startsWith(item.href + "/"));
                    const showBadge = item.href === "/admin/chat" && unreadChats > 0;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onNavigate}
                        className={cn(
                          "group relative flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] transition-all duration-150",
                          active
                            ? "bg-indigo-500/15 text-white font-semibold ring-1 ring-indigo-400/25 shadow-xs"
                            : "text-slate-400 font-medium hover:bg-white/[0.05] hover:text-slate-100"
                        )}
                      >
                        {active && (
                          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-indigo-400" />
                        )}
                        <span className="flex items-center gap-2.5 truncate">
                          <Icon
                            className={cn(
                              "w-[16px] h-[16px] shrink-0 transition-colors",
                              active
                                ? "text-indigo-400"
                                : "text-slate-500 group-hover:text-slate-300"
                            )}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {showBadge && (
                          <span className="min-w-5 h-5 px-1.5 rounded-full bg-indigo-500 text-white text-[10px] font-bold flex items-center justify-center">
                            {unreadChats}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Store Card */}
      <div className="p-3 border-t border-white/[0.06] shrink-0">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium text-slate-200 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
              <Store className="w-3.5 h-3.5" />
            </span>
            <span className="leading-tight">
              <span className="block font-semibold text-white">Easy Bazar</span>
              <span className="block text-[10px] text-slate-400">View storefront</span>
            </span>
          </span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
        </Link>
      </div>
    </div>
  );

  const pageTitle = getPageTitle(pathname);
  const initials = (user.fullName || "EB")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#F5F7FB] overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:block shrink-0 transition-all duration-200 sticky top-0 h-screen",
          sidebarOpen ? "w-64" : "w-0 overflow-hidden"
        )}
      >
        {renderSidebarContent()}
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Top Glassy Header Bar */}
        <header className="h-14 sm:h-16 bg-white/85 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30 px-3 sm:px-4 md:px-6 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:inline-flex h-9 w-9 text-slate-500 hover:text-slate-900"
              onClick={() => setSidebarOpen((v) => !v)}
              title="Toggle sidebar"
            >
              <PanelLeft className="w-[18px] h-[18px]" />
            </Button>

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden h-9 w-9 text-slate-600">
                  <Menu className="w-[18px] h-[18px]" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 w-72 bg-[#0E1525]">
                {renderSidebarContent(() => setMobileOpen(false))}
              </SheetContent>
            </Sheet>

            <h1 className="text-[17px] font-bold tracking-tight text-slate-900 truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            {user.role === "Demo Admin" ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/90">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                Demo Mode (View Only)
              </span>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                {user.role}
              </span>
            )}

            {/* Notifications Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative h-9 w-9 text-slate-600">
                  <Bell className="w-[18px] h-[18px]" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel className="flex items-center justify-between">
                  <span>Notifications</span>
                  {unreadCount > 0 ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleHeaderMarkAllRead();
                      }}
                      className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                    >
                      Mark all read ({unreadCount})
                    </button>
                  ) : (
                    <span className="text-[11px] font-medium text-slate-400">All read</span>
                  )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notifications.length === 0 ? (
                  <div className="p-4 text-xs text-center text-slate-500">No notifications</div>
                ) : (
                  notifications.map((n) => (
                    <DropdownMenuItem
                      key={n._id}
                      onClick={() => router.push("/admin/notifications")}
                      className="flex flex-col items-start gap-0.5 py-2.5"
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-semibold text-slate-900">{n.title}</span>
                        {n.total > 0 && (
                          <span className="text-xs font-bold text-indigo-600">
                            {formatBDT(n.total)}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500 line-clamp-1">{n.message}</span>
                      <span className="text-[10px] text-slate-400">
                        {formatDateTime(n.createdAt)}
                      </span>
                    </DropdownMenuItem>
                  ))
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => router.push("/admin/notifications")}
                  className="justify-center text-xs font-semibold text-indigo-600"
                >
                  View all notifications
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full border border-slate-200/80 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <Avatar className="h-7 w-7">
                    <AvatarFallback className="bg-indigo-600 text-white text-[11px]">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden md:inline text-xs font-semibold text-slate-700">
                    {user.fullName}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="text-sm font-semibold text-slate-900">{user.fullName}</div>
                  <div className="text-[11px] font-normal text-slate-500">{user.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push("/admin/profile")}>
                  <UserCircle className="w-4 h-4 text-slate-400" />
                  My profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push("/admin/settings")}>
                  <Settings className="w-4 h-4 text-slate-400" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={logout}
                  className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                >
                  <LogOut className="w-4 h-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {user.role === "Demo Admin" && (
          <div className="bg-amber-50/90 border-b border-amber-200/80 px-4 md:px-6 py-2 text-xs text-amber-900 flex items-center justify-between gap-2">
            <span>
              <strong>Demo Mode Active:</strong> আপনি ডেমো অ্যাকাউন্টে আছেন — সব মডিউল দেখতে পারবেন, তবে কোনো পরিবর্তন, এডিট বা ডিলিট সেভ হবে না।
            </span>
          </div>
        )}

        {/* Page Body */}
        <main className="flex-1 p-3 sm:p-4 md:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 h-15 bg-white/95 backdrop-blur-md border-t border-slate-200/80 z-40 grid grid-cols-5">
        {[
          { label: "Home", href: "/admin/dashboard", icon: LayoutDashboard },
          { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
          { label: "Products", href: "/admin/products", icon: Package },
          { label: "POS", href: "/admin/pos", icon: MonitorSmartphone },
        ].map((m) => {
          const Icon = m.icon;
          const active = pathname === m.href;
          return (
            <Link
              key={m.href}
              href={m.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 text-[11px]",
                active ? "text-indigo-600 font-semibold" : "text-slate-500 font-medium"
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{m.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500"
        >
          <Menu className="w-4 h-4" />
          <span>Menu</span>
        </button>
      </nav>
    </div>
  );
}
