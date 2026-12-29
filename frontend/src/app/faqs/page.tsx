"use client";

import React, { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { StoreShell } from "@/components/store/StoreShell";
import { cn } from "@/lib/utils";

export default function PublicFaqsPage() {
  const [faqs, setFaqs] = useState<any[]>([]);
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  useEffect(() => {
    apiFetch("/api/store/bootstrap").then((d) => setFaqs(d.faqs || []));
  }, []);

  return (
    <StoreShell>
      <div className="w-full min-w-0 max-w-3xl mx-auto px-3 sm:px-4 py-6 sm:py-10 space-y-6">
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl font-bold text-slate-900">Frequently Asked Questions</h1>
          <p className="text-xs text-slate-500">Everything you need to know about Easy Bazar</p>
        </div>

        <div className="space-y-3">
          {faqs.map((f, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={f._id} className="eb-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 cursor-pointer"
                >
                  <span className="text-sm font-semibold text-slate-900">{f.question}</span>
                  <ChevronDown
                    className={cn(
                      "w-4 h-4 text-slate-400 transition-transform shrink-0",
                      isOpen && "rotate-180"
                    )}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                    {f.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </StoreShell>
  );
}
