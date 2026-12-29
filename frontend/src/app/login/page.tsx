"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Camera, Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { StoreShell } from "@/components/store/StoreShell";
import { Button, Input, Label } from "@/components/kit";
import { apiFetch, API_BASE, setStoredToken } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

interface CustomerProfile {
  name: string;
  phone: string;
  email?: string;
  avatar?: string;
}

export default function CustomerProfileLoginPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [avatar, setAvatar] = useState("");
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [googleClientId, setGoogleClientId] = useState<string>(
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""
  );
  const [googleReady, setGoogleReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("eb_customer");
      if (raw) {
        const parsed = JSON.parse(raw);
        setCustomer(parsed);
        setAvatar(parsed.avatar || "");
      }
    } catch {
      // ignore
    }

    apiFetch<any>("/api/store/bootstrap")
      .then((b) => {
        const cid = b?.settings?.googleSignIn?.clientId || "";
        if (cid) setGoogleClientId(cid);
      })
      .catch(() => {});
  }, []);

  // Load Google Identity Services SDK when Client ID is available
  useEffect(() => {
    if (!googleClientId || typeof window === "undefined") return;
    if ((window as any).google?.accounts?.oauth2) {
      setGoogleReady(true);
      return;
    }
    const scriptId = "google-gsi-script";
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = () => setGoogleReady(true);
      document.head.appendChild(script);
    } else {
      script.onload = () => setGoogleReady(true);
    }
  }, [googleClientId]);

  const persistCustomer = (profile: CustomerProfile | null) => {
    if (profile) {
      localStorage.setItem("eb_customer", JSON.stringify(profile));
    } else {
      localStorage.removeItem("eb_customer");
    }
    setCustomer(profile);
    window.dispatchEvent(new Event("eb-customer-updated"));
  };

  const handlePhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Please select an image smaller than 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      setAvatar(dataUrl);
      if (customer) {
        persistCustomer({ ...customer, avatar: dataUrl });
        toast.success("Profile picture updated!");
      }
    };
    reader.readAsDataURL(file);
  };

  const syncProfileToBackend = (profile: CustomerProfile) => {
    apiFetch("/api/store/customer/profile", {
      method: "PUT",
      body: JSON.stringify(profile),
    }).catch(() => {});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "signin") {
      if (!identifier.trim() || !password.trim()) return;
      setSubmitting(true);
      try {
        // 1. Check if this email/Gmail belongs to an Admin/Staff account
        const adminRes = await fetch(`${API_BASE}/api/admin-auth/login`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identifier: identifier.trim(), password }),
        });
        const adminData = await adminRes.json().catch(() => ({}));

        if (adminRes.ok && adminData?.token) {
          setStoredToken(adminData.token);
          await refreshUser();
          toast.success(`Welcome back, ${adminData.user?.fullName || "Admin"}!`);
          router.replace("/admin/dashboard");
          return;
        }

        // If it matched an Admin email but password was wrong or deactivated, stop here
        if (adminData?.isAdminAccount || adminRes.status === 403) {
          toast.error(adminData?.error || "Incorrect password.");
          return;
        }

        // 2. Otherwise sign in as a Customer
        const isEmail = identifier.includes("@");
        const profile: CustomerProfile = {
          name: isEmail ? identifier.split("@")[0] : "Easy Bazar Customer",
          phone: isEmail ? "" : identifier.trim(),
          email: isEmail ? identifier.trim() : "",
          avatar: avatar.trim() || "",
        };
        persistCustomer(profile);
        syncProfileToBackend(profile);
        toast.success("Signed in to your Easy Bazar account!");
        router.push("/account");
      } finally {
        setSubmitting(false);
      }
    } else {
      if (!name.trim() || !phone.trim() || !email.trim() || !password.trim()) return;
      const profile: CustomerProfile = {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        avatar: avatar.trim() || "",
      };
      persistCustomer(profile);
      syncProfileToBackend(profile);
      toast.success("Account created successfully!");
      router.push("/account");
    }
  };

  const handleGoogleSignIn = () => {
    if (!googleClientId) {
      toast.error(
        "Google Sign-In is not configured yet. Please add your Google OAuth Client ID in Admin → Integrations → Google Sign-In."
      );
      return;
    }

    const googleOAuth = (window as any).google?.accounts?.oauth2;
    if (!googleOAuth) {
      toast.error("Google Sign-In is still loading. Please try again in a moment.");
      return;
    }

    setSubmitting(true);
    const tokenClient = googleOAuth.initTokenClient({
      client_id: googleClientId,
      scope: "openid email profile",
      prompt: "select_account",
      callback: async (tokenResp: any) => {
        try {
          if (tokenResp?.error || !tokenResp?.access_token) {
            toast.error(tokenResp?.error_description || "Google sign-in was cancelled.");
            return;
          }

          const res = await apiFetch<any>("/api/store/auth/google", {
            method: "POST",
            body: JSON.stringify({ accessToken: tokenResp.access_token }),
          });

          if (res?.isAdmin && res?.token) {
            setStoredToken(res.token);
            await refreshUser();
            toast.success(`Welcome back, ${res.user?.fullName || "Admin"}!`);
            router.replace("/admin/dashboard");
            return;
          }

          if (res?.customer) {
            persistCustomer(res.customer);
            toast.success(`Signed in as ${res.customer.email}`);
            router.push("/account");
          }
        } catch (err: any) {
          toast.error(err?.message || "Google sign-in failed.");
        } finally {
          setSubmitting(false);
        }
      },
      error_callback: () => {
        setSubmitting(false);
      },
    });

    tokenClient.requestAccessToken();
  };

  const handleDemoAdminLogin = async () => {
    setSubmitting(true);
    try {
      const adminRes = await fetch(`${API_BASE}/api/admin-auth/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "demo@easybazar.com", password: "12345678" }),
      });
      const adminData = await adminRes.json().catch(() => ({}));
      if (!adminRes.ok || !adminData?.token) {
        toast.error(adminData?.error || "Could not sign in to Demo Admin.");
        return;
      }
      setStoredToken(adminData.token);
      await refreshUser();
      toast.success("Demo Admin Panel opened (Read-Only Preview)");
      router.replace("/admin/dashboard");
    } catch {
      toast.error("Failed to connect to Demo Admin.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StoreShell hideCategoryBar hideFooter>
      <div className="flex-1 flex flex-col items-center justify-start pt-5 pb-8 sm:justify-center sm:py-4 px-4">
        <div className="w-full max-w-[400px]">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600 mb-2.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to the store
          </Link>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handlePhotoFile}
        />

        {customer ? (
          <div className="eb-card p-7 text-center space-y-5">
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
                  (customer.name || "U")
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()
                )}
              </div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-white border border-slate-200 shadow text-indigo-600 hover:bg-indigo-50 flex items-center justify-center cursor-pointer"
                title="Change profile photo"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-0.5">
              <h1 className="text-lg font-bold text-slate-900">{customer.name}</h1>
              {customer.phone && <p className="text-xs text-slate-500">{customer.phone}</p>}
              {customer.email && <p className="text-xs text-slate-500">{customer.email}</p>}
            </div>

            <div className="text-left space-y-1.5 pt-2 border-t border-slate-100">
              <Label>Profile Picture URL (or click camera icon to upload)</Label>
              <div className="flex gap-2">
                <Input
                  value={avatar}
                  onChange={(e) => setAvatar(e.target.value)}
                  placeholder="https://i.ibb.co/..."
                  className="text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    persistCustomer({ ...customer, avatar: avatar.trim() });
                    toast.success("Profile picture saved!");
                  }}
                >
                  Save
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 justify-center pt-2">
              <Button size="sm" asChild>
                <Link href="/account">Open Dashboard</Link>
              </Button>
              <Button size="sm" variant="outline" asChild>
                <Link href="/wishlist">My Wishlist</Link>
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-amber-200 bg-amber-50/70 text-amber-800 hover:bg-amber-100"
                disabled={submitting}
                onClick={handleDemoAdminLogin}
              >
                <Eye className="w-3.5 h-3.5" /> Demo Admin
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-rose-600"
                onClick={() => {
                  persistCustomer(null);
                  setAvatar("");
                  toast.info("Signed out");
                }}
              >
                Sign out
              </Button>
            </div>
          </div>
        ) : (
          <div className="eb-card p-5 sm:p-6 space-y-3.5">
            <div className="text-center space-y-1">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                <Lock className="w-4 h-4" />
              </div>
              <h1 className="text-lg font-bold text-slate-900">
                {mode === "signin" ? "Sign In" : "Create Account"}
              </h1>
              <p className="text-[11.5px] text-slate-500">
                {mode === "signin"
                  ? "আপনার মোবাইল নম্বর অথবা ইমেইল দিয়ে লগইন করুন"
                  : "Easy Bazar-এ নতুন অ্যাকাউন্ট খুলুন"}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === "register" ? (
                <>
                  <div className="flex flex-col items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="w-16 h-16 rounded-full border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50 overflow-hidden flex items-center justify-center text-slate-400 cursor-pointer"
                    >
                      {avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={avatar} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <Camera className="w-5 h-5" />
                      )}
                    </button>
                    <span className="text-[11px] text-slate-500">
                      Upload Profile Picture (optional)
                    </span>
                  </div>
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
                    <Label>Email Address *</Label>
                    <Input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                </>
              ) : (
                <div className="space-y-1">
                  <Label>Mobile Number or Email *</Label>
                  <Input
                    required
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="01XXXXXXXXX or buyer@gmail.com"
                  />
                </div>
              )}

              <div className="space-y-1">
                <Label>Password *</Label>
                <div className="relative">
                  <Input
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <Button type="submit" className="w-full h-9.5" disabled={submitting}>
                {submitting
                  ? "Signing in..."
                  : mode === "signin"
                  ? "Sign In"
                  : "Register Account"}
              </Button>
            </form>

            {/* Divider + Continue with Google */}
            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-slate-200/80" />
              <span className="bg-white px-2.5 text-[10.5px] font-medium text-slate-400 uppercase">
                or
              </span>
              <div className="w-full border-t border-slate-200/80" />
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full h-9 px-4 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-2xs transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                Continue with Google
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleDemoAdminLogin}
                className="w-full h-9 px-4 rounded-xl border border-amber-200/90 bg-amber-50/70 hover:bg-amber-100/80 text-amber-900 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Eye className="w-4 h-4 text-amber-700 shrink-0" />
                Try Demo Admin (View Only)
              </button>
            </div>

            <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" /> Secure Login
              </span>
              <button
                type="button"
                onClick={() => setMode(mode === "signin" ? "register" : "signin")}
                className="font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                {mode === "signin" ? "Register account" : "Already have an account?"}
              </button>
            </div>
          </div>
        )}
        </div>
      </div>
    </StoreShell>
  );
}
