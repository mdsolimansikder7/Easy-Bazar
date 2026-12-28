import React from "react";
import { cn } from "@/lib/utils";

interface KpiCardProps {
  label: string;
  value: string | number;
  sub?: string;
  tone?: "default" | "blue" | "emerald" | "amber" | "red";
  icon?: React.ReactNode;
}

const toneStyles: Record<string, { value: string; dot: string }> = {
  default: { value: "text-slate-900", dot: "bg-slate-400" },
  blue: { value: "text-indigo-700", dot: "bg-indigo-500" },
  emerald: { value: "text-emerald-700", dot: "bg-emerald-500" },
  amber: { value: "text-amber-700", dot: "bg-amber-500" },
  red: { value: "text-rose-600", dot: "bg-rose-500" },
};

export function KpiCard({ label, value, sub, tone = "default", icon }: KpiCardProps) {
  const t = toneStyles[tone] || toneStyles.default;
  return (
    <div className="eb-card eb-card-hover p-4.5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", t.dot)} />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {label}
          </span>
        </div>
        {icon && (
          <div className="w-7 h-7 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-500">
            {icon}
          </div>
        )}
      </div>
      <div className={cn("mt-2.5 text-[22px] font-bold tracking-tight leading-none", t.value)}>
        {value}
      </div>
      {sub && <div className="mt-1.5 text-[11px] text-slate-500 font-medium">{sub}</div>}
    </div>
  );
}
