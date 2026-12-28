import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, { pill: string; dot: string }> = {
  Pending: { pill: "bg-amber-50 text-amber-800 border-amber-200/80", dot: "bg-amber-500" },
  Confirmed: { pill: "bg-indigo-50 text-indigo-800 border-indigo-200/80", dot: "bg-indigo-500" },
  "On Hold": { pill: "bg-slate-100 text-slate-700 border-slate-200/80", dot: "bg-slate-400" },
  Shipped: { pill: "bg-sky-50 text-sky-800 border-sky-200/80", dot: "bg-sky-500" },
  Delivered: { pill: "bg-emerald-50 text-emerald-800 border-emerald-200/80", dot: "bg-emerald-500" },
  Cancelled: { pill: "bg-rose-50 text-rose-800 border-rose-200/80", dot: "bg-rose-500" },
  Returned: { pill: "bg-orange-50 text-orange-800 border-orange-200/80", dot: "bg-orange-500" },
  Paid: { pill: "bg-emerald-50 text-emerald-800 border-emerald-200/80", dot: "bg-emerald-500" },
  Unpaid: { pill: "bg-amber-50 text-amber-800 border-amber-200/80", dot: "bg-amber-500" },
  Refunded: { pill: "bg-slate-100 text-slate-700 border-slate-200/80", dot: "bg-slate-400" },
  Active: { pill: "bg-emerald-50 text-emerald-800 border-emerald-200/80", dot: "bg-emerald-500" },
  Inactive: { pill: "bg-slate-100 text-slate-600 border-slate-200/80", dot: "bg-slate-400" },
  Published: { pill: "bg-emerald-50 text-emerald-800 border-emerald-200/80", dot: "bg-emerald-500" },
  Draft: { pill: "bg-slate-100 text-slate-600 border-slate-200/80", dot: "bg-slate-400" },
  Approved: { pill: "bg-emerald-50 text-emerald-800 border-emerald-200/80", dot: "bg-emerald-500" },
  Rejected: { pill: "bg-rose-50 text-rose-800 border-rose-200/80", dot: "bg-rose-500" },
  Converted: { pill: "bg-emerald-50 text-emerald-800 border-emerald-200/80", dot: "bg-emerald-500" },
  "Not ordered yet": { pill: "bg-amber-50 text-amber-800 border-amber-200/80", dot: "bg-amber-500" },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const st = STATUS_STYLES[status] || {
    pill: "bg-slate-100 text-slate-700 border-slate-200/80",
    dot: "bg-slate-400",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full border whitespace-nowrap",
        st.pill,
        className
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", st.dot)} />
      {status}
    </span>
  );
}
