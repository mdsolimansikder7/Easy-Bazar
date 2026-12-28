"use client";

import { Card, CardContent, CardHeader, CardTitle, Input, Label, Textarea, Button } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Printer, Trash2, Truck } from "lucide-react";
import { apiFetch, formatBDT, formatDateTime } from "@/lib/api";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { toast } from "sonner";

export function OrderForm({ orderId }: { orderId?: string }) {
  const router = useRouter();
  const isEdit = !!orderId;
  const [products, setProducts] = useState<any[]>([]);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [qty, setQty] = useState(1);
  const [unitPrice, setUnitPrice] = useState(0);

  const [form, setForm] = useState<any>({
    orderNumber: "",
    items: [],
    customerName: "",
    customerPhone: "",
    deliveryAddress: "",
    deliveryZone: "Inside Dhaka City",
    customerNote: "",
    staffNote: "",
    status: "Pending",
    paymentMethod: "Cash on Delivery (COD)",
    paymentStatus: "Unpaid",
    paidAmount: 0,
    transactionId: "",
    deliveryCharge: 60,
    discount: 0,
    statusNote: "",
    source: "Website",
    courier: { provider: "Steadfast", consignmentId: "", status: "Not Dispatched" },
    statusHistory: [],
  });

  useEffect(() => {
    apiFetch("/api/catalog/products").then((d) => setProducts(d.products || []));
    if (orderId) {
      apiFetch(`/api/sales/orders/${orderId}`).then((d) => {
        if (d.order) setForm({ ...d.order, statusNote: "" });
      });
    }
  }, [orderId]);

  const onSelectProduct = (pid: string) => {
    setSelectedProductId(pid);
    const p = products.find((x) => x._id === pid);
    if (p) setUnitPrice(p.salePrice || p.regularPrice || 0);
  };

  const addItem = () => {
    const p = products.find((x) => x._id === selectedProductId);
    if (!p) return;
    setForm((prev: any) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          productId: p._id,
          name: p.name,
          qty: Number(qty) || 1,
          unitPrice: Number(unitPrice) || 0,
          subtotal: (Number(qty) || 1) * (Number(unitPrice) || 0),
        },
      ],
    }));
    setSelectedProductId("");
    setQty(1);
    setUnitPrice(0);
  };

  const removeItem = (idx: number) => {
    setForm((prev: any) => ({
      ...prev,
      items: prev.items.filter((_: any, i: number) => i !== idx),
    }));
  };

  const subtotal = (form.items || []).reduce(
    (s: number, it: any) => s + (Number(it.qty) || 1) * (Number(it.unitPrice) || 0),
    0
  );
  const total = Math.max(
    0,
    subtotal + Number(form.deliveryCharge || 0) - Number(form.discount || 0)
  );
  const due = Math.max(0, total - Number(form.paidAmount || 0));

  const saveOrder = async () => {
    if (!form.customerName || !form.customerPhone) {
      toast.error("Customer name and phone are required");
      return;
    }
    if (isEdit) {
      const res = await apiFetch(`/api/sales/orders/${orderId}`, {
        method: "PUT",
        body: JSON.stringify(form),
      });
      setForm({ ...res.order, statusNote: "" });
      toast.success("Order changes saved");
    } else {
      const res = await apiFetch("/api/sales/orders", {
        method: "POST",
        body: JSON.stringify(form),
      });
      toast.success(`Order ${res.order.orderNumber} created`);
      router.push(`/admin/orders/${res.order._id}`);
    }
  };

  const dispatchCourier = async () => {
    if (!orderId) return;
    const res = await apiFetch(`/api/sales/orders/${orderId}/dispatch`, {
      method: "POST",
      body: JSON.stringify({
        provider: form.courier?.provider || "Steadfast",
        consignmentId: form.courier?.consignmentId || "",
      }),
    });
    setForm({ ...res.order, statusNote: "" });
    toast.success("Dispatched to courier!");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => router.push("/admin/orders")}>
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back
          </Button>
          {isEdit && (
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold">{form.orderNumber}</span>
              <StatusBadge status={form.status} />
            </div>
          )}
        </div>
        {isEdit && (
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5 mr-1.5" /> Print Invoice / Label
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left 2 columns */}
        <div className="lg:col-span-2 space-y-4">
          {/* Products Card */}
          <Card className="">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Products</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <select
                  className="sm:col-span-6 h-9 rounded-md border border-slate-200 px-2.5 text-xs bg-white"
                  value={selectedProductId}
                  onChange={(e) => onSelectProduct(e.target.value)}
                >
                  <option value="">Select a product...</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} — ৳{p.salePrice || p.regularPrice}
                    </option>
                  ))}
                </select>
                <Input
                  type="number"
                  min={1}
                  className="sm:col-span-2 h-9 text-xs"
                  value={qty}
                  onChange={(e) => setQty(Number(e.target.value))}
                  placeholder="Qty"
                />
                <Input
                  type="number"
                  className="sm:col-span-2 h-9 text-xs"
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(Number(e.target.value))}
                  placeholder="Price"
                />
                <Button
                  type="button"
                  size="sm"
                  className="sm:col-span-2 h-9 bg-indigo-600 hover:bg-indigo-700 text-white"
                  onClick={addItem}
                >
                  <Plus className="w-3.5 h-3.5 mr-1" /> Add
                </Button>
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                {form.items.length === 0 ? (
                  <div className="p-4 text-xs text-center text-slate-500">No items added yet</div>
                ) : (
                  form.items.map((it: any, idx: number) => (
                    <div key={idx} className="p-2.5 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-medium text-slate-900">{it.name}</div>
                        <div className="text-slate-500">
                          {it.qty} × {formatBDT(it.unitPrice)}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold">
                          {formatBDT((it.qty || 1) * (it.unitPrice || 0))}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Customer & Delivery Details */}
          <Card className="">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Customer & Delivery Details</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Phone number *</Label>
                <Input
                  value={form.customerPhone}
                  onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                  placeholder="017XXXXXXXX"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Customer name *</Label>
                <Input
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  placeholder="Full name"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <Label className="text-xs">Delivery address *</Label>
                <Textarea
                  rows={2}
                  value={form.deliveryAddress}
                  onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Delivery Zone</Label>
                <select
                  value={form.deliveryZone}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      deliveryZone: e.target.value,
                      deliveryCharge: e.target.value === "Inside Dhaka City" ? 60 : 120,
                    })
                  }
                  className="w-full h-9 rounded-md border border-slate-200 px-2.5 text-xs bg-white"
                >
                  <option value="Inside Dhaka City">Inside Dhaka City (৳60)</option>
                  <option value="Outside Dhaka City">Outside Dhaka City (৳120)</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Customer note (optional)</Label>
                <Input
                  value={form.customerNote}
                  onChange={(e) => setForm({ ...form, customerNote: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <Label className="text-xs">Internal / Staff note (optional)</Label>
                <Input
                  value={form.staffNote}
                  onChange={(e) => setForm({ ...form, staffNote: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Status History (Edit only) */}
          {isEdit && (
            <Card className="">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Order Status History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {(form.statusHistory || []).map((h: any, idx: number) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-xs border-b border-slate-100 pb-2 last:border-0"
                  >
                    <div className="flex items-center gap-2">
                      <StatusBadge status={h.status} />
                      <span className="text-slate-700">{h.note}</span>
                    </div>
                    <span className="text-slate-400 text-[11px]">
                      {h.changedBy} • {formatDateTime(h.at)}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right column: Payment, Summary, Courier */}
        <div className="space-y-4">
          <Card className="">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Payment & Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Order status</Label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full h-9 rounded-md border border-slate-200 px-2.5 text-xs bg-white"
                >
                  {["Pending", "Confirmed", "On Hold", "Shipped", "Delivered", "Cancelled", "Returned"].map(
                    (s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Payment method</Label>
                <select
                  value={form.paymentMethod}
                  onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                  className="w-full h-9 rounded-md border border-slate-200 px-2.5 text-xs bg-white"
                >
                  {[
                    "Cash on Delivery (COD)",
                    "Cash (POS / In-person)",
                    "bKash",
                    "Nagad",
                    "SSLCommerz",
                    "Card",
                    "Bank transfer",
                  ].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Payment status</Label>
                  <select
                    value={form.paymentStatus}
                    onChange={(e) => setForm({ ...form, paymentStatus: e.target.value })}
                    className="w-full h-9 rounded-md border border-slate-200 px-2.5 text-xs bg-white"
                  >
                    <option value="Unpaid">Unpaid</option>
                    <option value="Paid">Paid</option>
                    <option value="Refunded">Refunded</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Paid amount (৳)</Label>
                  <Input
                    type="number"
                    value={form.paidAmount}
                    onChange={(e) => setForm({ ...form, paidAmount: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Transaction ID (optional)</Label>
                <Input
                  value={form.transactionId}
                  onChange={(e) => setForm({ ...form, transactionId: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Delivery charge (৳)</Label>
                  <Input
                    type="number"
                    value={form.deliveryCharge}
                    onChange={(e) => setForm({ ...form, deliveryCharge: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Discount (৳)</Label>
                  <Input
                    type="number"
                    value={form.discount}
                    onChange={(e) => setForm({ ...form, discount: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Subtotal</span>
                  <span>{formatBDT(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Delivery</span>
                  <span>{formatBDT(form.deliveryCharge)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Discount</span>
                  <span>-{formatBDT(form.discount)}</span>
                </div>
                <div className="flex justify-between font-semibold text-sm pt-1 border-t border-slate-100">
                  <span>Total</span>
                  <span>{formatBDT(total)}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Paid</span>
                  <span>{formatBDT(form.paidAmount)}</span>
                </div>
                <div className="flex justify-between font-semibold text-amber-700">
                  <span>Due</span>
                  <span>{formatBDT(due)}</span>
                </div>
              </div>
              <Button
                className="w-full mt-2 bg-indigo-600 hover:bg-indigo-700 text-white"
                onClick={saveOrder}
              >
                {isEdit ? "Save Order Changes" : "Create Order"}
              </Button>
            </CardContent>
          </Card>

          {isEdit && (
            <Card className="">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Truck className="w-4 h-4 text-indigo-600" /> Courier Dispatch
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Status</span>
                  <span className="font-medium">{form.courier?.status || "Not Dispatched"}</span>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Active Courier</Label>
                  <select
                    value={form.courier?.provider || "Steadfast"}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        courier: { ...form.courier, provider: e.target.value },
                      })
                    }
                    className="w-full h-9 rounded-md border border-slate-200 px-2.5 text-xs bg-white"
                  >
                    <option value="Steadfast">Steadfast</option>
                    <option value="Pathao">Pathao</option>
                    <option value="RedX">RedX</option>
                    <option value="Carrybee">Carrybee</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Consignment / Tracking ID</Label>
                  <Input
                    value={form.courier?.consignmentId || ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        courier: { ...form.courier, consignmentId: e.target.value },
                      })
                    }
                    placeholder="Auto-generated if empty"
                  />
                </div>
                <Button size="sm" variant="outline" className="w-full" onClick={dispatchCourier}>
                  Dispatch order
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
