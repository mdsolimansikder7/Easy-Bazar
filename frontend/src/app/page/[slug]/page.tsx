"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { StoreShell } from "@/components/store/StoreShell";

export default function CmsPublicPage() {
  const params = useParams<{ slug: string }>();
  const [page, setPage] = useState<any>(null);

  useEffect(() => {
    if (!params?.slug) return;
    apiFetch(`/api/store/pages/${params.slug}`)
      .then((d) => setPage(d.page))
      .catch(() => setPage({ title: "Page Not Found", content: "This page is not available." }));
  }, [params?.slug]);

  return (
    <StoreShell>
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="eb-card p-6 sm:p-8 space-y-4">
          <h1 className="text-2xl font-bold text-slate-900">{page?.title || "Loading..."}</h1>
          <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
            {page?.content}
          </div>
        </div>
      </div>
    </StoreShell>
  );
}
