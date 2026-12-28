"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { toast } from "sonner";

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  variant?: string;
  image?: string;
  unitPrice: number;
  qty: number;
}

interface CartContextValue {
  items: CartItem[];
  wishlist: string[];
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addItem: (item: Omit<CartItem, "qty">, qty?: number) => void;
  updateQty: (productId: string, variant: string | undefined, delta: number) => void;
  removeItem: (productId: string, variant?: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  totalItems: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("eb_cart");
      const savedWish = localStorage.getItem("eb_wishlist");
      if (savedCart) setItems(JSON.parse(savedCart));
      if (savedWish) setWishlist(JSON.parse(savedWish));
    } catch {
      // ignore
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem("eb_cart", JSON.stringify(items));
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem("eb_wishlist", JSON.stringify(wishlist));
  }, [wishlist, hydrated]);

  const addItem = (item: Omit<CartItem, "qty">, qty = 1) => {
    setItems((prev) => {
      const idx = prev.findIndex(
        (x) => x.productId === item.productId && (x.variant || "") === (item.variant || "")
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + qty };
        return copy;
      }
      return [...prev, { ...item, qty }];
    });
    toast.success(`Added "${item.name}" to cart`);
  };

  const updateQty = (productId: string, variant: string | undefined, delta: number) => {
    setItems((prev) =>
      prev
        .map((x) =>
          x.productId === productId && (x.variant || "") === (variant || "")
            ? { ...x, qty: x.qty + delta }
            : x
        )
        .filter((x) => x.qty > 0)
    );
  };

  const removeItem = (productId: string, variant?: string) => {
    setItems((prev) =>
      prev.filter(
        (x) => !(x.productId === productId && (x.variant || "") === (variant || ""))
      )
    );
  };

  const clearCart = () => setItems([]);

  const toggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      toast.info(exists ? "Removed from wishlist" : "Added to wishlist");
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const totalItems = items.reduce((s, it) => s + it.qty, 0);
  const subtotal = items.reduce((s, it) => s + it.unitPrice * it.qty, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        wishlist,
        drawerOpen,
        setDrawerOpen,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        toggleWishlist,
        totalItems,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
