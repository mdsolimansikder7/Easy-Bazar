import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { Toaster } from "sonner";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const notoBengali = Noto_Sans_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bangla",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Easy Bazar — Pure Organic Food & Daily Essentials",
  description: "Easy Bazar — খাঁটি ও নিরাপদ পণ্যের বিশ্বস্ত অনলাইন শপ",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${notoBengali.variable}`}>
      <body className="antialiased bg-[#F5F7FB] text-slate-900 selection:bg-indigo-100 selection:text-indigo-900">
        <AuthProvider>
          <CartProvider>
            {children}
          </CartProvider>
          <Toaster
            position="top-center"
            richColors
            toastOptions={{
              style: {
                fontFamily: "var(--font-jakarta), var(--font-bangla), sans-serif",
                borderRadius: "12px",
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
