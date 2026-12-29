"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { StoreShell } from "@/components/store/StoreShell";
import { ProductCard } from "@/components/store/ProductCard";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/kit";

export default function WishlistPage() {
  const { wishlist } = useCart();
  const [products, setProducts] = useState<any[]>([]);

  useEffect(() => {
    apiFetch("/api/store/products").then((d) => setProducts(d.products || []));
  }, []);

  const wishedProducts = products.filter((p) => wishlist.includes(p._id));

  return (
    <StoreShell>
      <div className="w-full min-w-0 max-w-[1320px] mx-auto px-3 sm:px-4 py-5 sm:py-8 space-y-5">
        <h1 className="text-xl font-bold text-slate-900">My Wishlist ({wishedProducts.length})</h1>
        {wishedProducts.length === 0 ? (
          <div className="eb-card p-12 text-center space-y-3">
            <Heart className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="text-sm font-semibold text-slate-700">Your wishlist is empty</div>
            <Button size="sm" asChild>
              <Link href="/shop">Explore Products</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {wishedProducts.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        )}
      </div>
    </StoreShell>
  );
}
