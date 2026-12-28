import { apiFetch } from "@/lib/api";

const STORAGE_KEY = "eb_bootstrap_cache_v1";
const CLIENT_TTL_MS = 60 * 1000; // 60 seconds fresh window

let memCache: { data: any; ts: number } | null = null;
let inflight: Promise<any> | null = null;

export function getCachedBootstrapSync(): any | null {
  if (memCache?.data) return memCache.data;
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.data) {
      memCache = parsed;
      return parsed.data;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export async function getStoreBootstrap(forceRefresh = false): Promise<any> {
  const now = Date.now();
  const cached = getCachedBootstrapSync();

  if (!forceRefresh && cached && memCache && now - memCache.ts < CLIENT_TTL_MS) {
    return cached;
  }

  if (!inflight) {
    inflight = apiFetch<any>("/api/store/bootstrap")
      .then((data) => {
        const entry = { data, ts: Date.now() };
        memCache = entry;
        if (typeof window !== "undefined") {
          try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(entry));
          } catch {
            // ignore quota errors
          }
        }
        return data;
      })
      .finally(() => {
        inflight = null;
      });
  }

  // Stale-while-revalidate: if we have cached data, return it immediately while refreshing in background
  if (!forceRefresh && cached) {
    inflight.catch(() => {});
    return cached;
  }

  return inflight;
}
