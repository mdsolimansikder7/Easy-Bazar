import React from "react";
import { HomeClient } from "@/components/store/HomeClient";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:5000";

async function fetchInitialBootstrap() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${API_BASE}/api/store/bootstrap`, {
      signal: controller.signal,
      next: { revalidate: 30 },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export default async function StorefrontHomePage() {
  const initialData = await fetchInitialBootstrap();
  return <HomeClient initialData={initialData} />;
}
