"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CreditCard,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  User,
} from "lucide-react";
import { apiFetch, formatBDT } from "@/lib/api";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from "@/components/kit";
import { toast } from "sonner";

export default function PosPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [cart, setCart] = useState<any[]>([]);
  const [deliveryCharge, setDeliveryCharge] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("Cash (in person / POS)");
  const [amountReceived, setAmountReceived] = useState(0);
  const [customerName, setCustomerName] = useState("Walk-in Customer");
  const [customerPhone, setCustomerPhone] = useState("01700000000");
  const [deliveryAddress, setDeliveryAddress] = useState("In-Store POS");

  useEffect(() => {
    apiFetch("/api/catalog/products").then((d) => setProducts(d.products || []));
  }, []);

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(q.toLowerCase()) ||
      (p.sku || "").toLowerCase().includes(q.toLowerCase())
  );

  const addToCart = (p: any) => {
    const price = p.salePrice || p.regularPrice || 0;
    const thumb = p.images?.[0] || "";
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === p._id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { productId: p._id, name: p.name, image: thumb, unitPrice: price, qty: 1 }];
    });
  };

  const updateQty = (idx: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((it, i) => (i === idx ? { ...it, qty: it.qty + delta } : it))
        .filter((it) => it.qty > 0)
    );
  };

  const subtotal = cart.reduce((s, it) => s + it.unitPrice * it.qty, 0);
  const total = Math.max(0, subtotal + Number(deliveryCharge || 0) - Number(discount || 0));
  const changeDue = Math.max(0, Number(amountReceived || 0) - total);

  const completeSale = async () => {
    if (!cart.length) return toast.error("Add at least one product to the sale");
    const res = await apiFetch("/api/sales/orders", {
      method: "POST",
      body: JSON.stringify({
        items: cart,
        customerName,
        customerPhone,
        deliveryAddress,
        source: "POS",
        status: "Delivered",
        paymentMethod,
        paymentStatus: "Paid",
        paidAmount: total,
        deliveryCharge,
        discount,
      }),
    });
    toast.success(`POS Sale completed — Order ${res.order.orderNumber}`);
    setCart([]);
    setDiscount(0);
    setAmountReceived(0);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <Button size="sm" variant="outline" asChild>
          <Link href="/admin/orders">
            <ShoppingBag className="w-3.5 h-3.5 mr-1.5" /> All orders
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Products Panel */}
        <Card className="lg:col-span-8">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-base font-bold text-slate-900">Products</CardTitle>
            <span className="text-xs font-medium text-slate-500">{filtered.length} items</span>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                placeholder="Search by name or SKU..."
                className="pl-9 h-10 text-xs"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5 max-h-[calc(100vh-16rem)] overflow-y-auto pr-1">
              {filtered.map((p) => {
                const img = p.images?.[0];
                const optCount = p.variations?.[0]?.options?.length || 0;
                const price = p.salePrice || p.regularPrice || 0;
                return (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => addToCart(p)}
                    className="group text-left rounded-2xl bg-white border border-slate-200/85 hover:border-indigo-400 hover:shadow-md hover:shadow-indigo-500/5 transition-all duration-150 p-3 flex flex-col cursor-pointer"
                  >
                    {/* Product Thumbnail */}
                    <div className="w-full aspect-square rounded-xl bg-slate-50 border border-slate-100 overflow-hidden flex items-center justify-center mb-2.5">
                      {img ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={img}
                          alt={p.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      ) : (
                        <Package className="w-8 h-8 text-slate-300" />
                      )}
                    </div>

                    {/* Title */}
                    <div className="text-[13px] font-semibold text-slate-900 line-clamp-2 leading-snug min-h-[2.3rem]">
                      {p.name}
                    </div>

                    {/* Price */}
                    <div className="mt-1.5 text-sm font-bold text-indigo-600">
                      {formatBDT(price)}
                    </div>

                    {/* Stock & Variant Pill */}
                    <div className="mt-1.5 flex items-center justify-between gap-1 text-[11px]">
                      <span
                        className={
                          p.stock <= 0
                            ? "text-rose-600 font-medium"
                            : "text-slate-500 font-medium"
                        }
                      >
                        {p.stock} in stock
                      </span>
                      {optCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold text-[10px]">
                          {optCount} opt
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Right Current Sale Checkout */}
        <Card className="lg:col-span-4 sticky top-20">
          <CardHeader className="pb-3 border-b border-slate-100">
            <CardTitle className="text-[15px] flex items-center justify-between">
              <span className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-indigo-600" />
                Current sale
              </span>
              <span className="text-sm font-bold text-indigo-600">
                {cart.reduce((s, i) => s + i.qty, 0)} items
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4 text-xs">
            {/* Cart Items */}
            <div className="divide-y divide-slate-100 max-h-52 overflow-y-auto rounded-xl border border-slate-200/80 bg-slate-50/50">
              {cart.length === 0 ? (
                <div className="p-5 text-center text-slate-400">
                  No items selected yet — tap a product on the left to begin.
                </div>
              ) : (
                cart.map((it, idx) => (
                  <div
                    key={it.productId}
                    className="p-2.5 flex items-center justify-between gap-2 bg-white"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {it.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={it.image}
                          alt={it.name}
                          className="w-9 h-9 rounded-lg object-cover border border-slate-100 shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                          <Package className="w-4 h-4 text-slate-400" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">{it.name}</div>
                        <div className="text-slate-500">{formatBDT(it.unitPrice)}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-6 w-6"
                        onClick={() => updateQty(idx, -1)}
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="w-5 text-center font-semibold">{it.qty}</span>
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-6 w-6"
                        onClick={() => updateQty(idx, 1)}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6 text-rose-500"
                        onClick={() => updateQty(idx, -it.qty)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Delivery & Discount */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Delivery charge (৳)</Label>
                <Input
                  type="number"
                  value={deliveryCharge}
                  onChange={(e) => setDeliveryCharge(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label>Discount (৳)</Label>
                <Input
                  type="number"
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value))}
                />
              </div>
            </div>

            {/* Totals Summary Box */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1.5">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-medium">{formatBDT(subtotal)}</span>
              </div>
              <div className="flex justify-between items-center pt-1.5 border-t border-slate-200/70">
                <span className="font-bold text-slate-900 text-sm">Total</span>
                <span className="font-bold text-indigo-600 text-lg">{formatBDT(total)}</span>
              </div>
            </div>

            {/* Payment Section */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
                Payment
              </div>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white focus:outline-none focus:border-indigo-500"
              >
                <option>Cash (in person / POS)</option>
                <option>Card / POS machine</option>
                <option>SSLCommerz</option>
                <option>Cash on Delivery</option>
              </select>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>Amount received</Label>
                  <Input
                    type="number"
                    value={amountReceived}
                    onChange={(e) => setAmountReceived(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Change due</Label>
                  <div className="h-9 px-3 rounded-xl bg-emerald-50 border border-emerald-200/70 flex items-center font-bold text-emerald-700">
                    {formatBDT(changeDue)}
                  </div>
                </div>
              </div>
            </div>

            {/* Customer Section */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                <User className="w-3.5 h-3.5 text-indigo-600" />
                Customer
              </div>
              <Input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer name"
              />
              <Input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone number"
              />
              <Input
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Address (optional)"
              />
            </div>

            <Button size="lg" className="w-full" onClick={completeSale}>
              Complete POS Sale — {formatBDT(total)}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
