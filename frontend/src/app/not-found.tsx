import Link from "next/link";
import { ArrowLeft, Home, SearchX, ShoppingBag } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F7FB] bg-[radial-gradient(ellipse_at_top,_rgba(79,70,229,0.08),_transparent_55%)] px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-xl shadow-slate-900/5 p-8 sm:p-10 text-center space-y-6">
        {/* Brand Logo */}
        <Link href="/" className="inline-flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="Easy Bazar" className="h-10 w-auto object-contain" />
        </Link>

        {/* 404 Visual */}
        <div className="space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto ring-8 ring-indigo-50/50">
            <SearchX className="w-8 h-8" />
          </div>
          <div className="text-6xl font-extrabold tracking-tight text-slate-900 pt-2">
            4<span className="text-indigo-600">0</span>4
          </div>
          <h1 className="text-lg font-bold text-slate-900">
            Page Not Found
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            দুঃখিত! আপনি যে পেজটি খুঁজছেন সেটি পাওয়া যায়নি অথবা সরানো হয়েছে।
            <br />
            The page you are looking for doesn&apos;t exist or has been moved.
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <Home className="w-4 h-4" />
            Back to Home
          </Link>
          <Link
            href="/shop"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
          >
            <ShoppingBag className="w-4 h-4 text-indigo-600" />
            Browse Shop
          </Link>
        </div>

        <div className="pt-3 border-t border-slate-100">
          <Link
            href="/track/order"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400 hover:text-indigo-600 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Track an existing order
          </Link>
        </div>
      </div>
    </div>
  );
}
