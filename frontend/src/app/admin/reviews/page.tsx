"use client";

import { Card, Button, Input, Label, Textarea, Switch, Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { Plus, Star, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

export default function StoreReviewsPage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    customerName: "",
    subtitle: "Verified Buyer",
    rating: 5,
    reviewText: "",
    active: true,
  });

  const load = () => apiFetch("/api/content/reviews").then((d) => setReviews(d.reviews || []));
  useEffect(() => {
    load();
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/content/reviews", { method: "POST", body: JSON.stringify(form) });
    setOpen(false);
    setForm({ customerName: "", subtitle: "Verified Buyer", rating: 5, reviewText: "", active: true });
    toast.success("Store review added");
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white">
              <Plus className="w-3.5 h-3.5 mr-1.5" /> New review
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Customer Testimonial</DialogTitle>
            </DialogHeader>
            <form onSubmit={create} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Customer Name *</Label>
                  <Input
                    required
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Subtitle / City</Label>
                  <Input
                    value={form.subtitle}
                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Rating (1–5)</Label>
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={form.rating}
                  onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Review Text *</Label>
                <Textarea
                  required
                  rows={3}
                  value={form.reviewText}
                  onChange={(e) => setForm({ ...form, reviewText: e.target.value })}
                />
              </div>
              <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white">
                Save Review
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="text-[11px]">CUSTOMER</TableHead>
              <TableHead className="text-[11px]">REVIEW</TableHead>
              <TableHead className="text-[11px]">RATING</TableHead>
              <TableHead className="text-[11px]">STATUS</TableHead>
              <TableHead className="text-[11px] text-right">ACTIONS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reviews.map((r) => (
              <TableRow key={r._id}>
                <TableCell className="text-xs">
                  <div className="font-medium">{r.customerName}</div>
                  <div className="text-[11px] text-slate-400">{r.subtitle}</div>
                </TableCell>
                <TableCell className="text-xs text-slate-600 max-w-md">{r.reviewText}</TableCell>
                <TableCell className="text-xs">
                  <span className="inline-flex items-center gap-0.5 text-amber-500 font-medium">
                    <Star className="w-3.5 h-3.5 fill-amber-400" /> {r.rating}
                  </span>
                </TableCell>
                <TableCell>
                  <Switch
                    checked={!!r.active}
                    onCheckedChange={async (v) => {
                      await apiFetch(`/api/content/reviews/${r._id}`, {
                        method: "PUT",
                        body: JSON.stringify({ active: v }),
                      });
                      load();
                    }}
                  />
                </TableCell>
                <TableCell className="text-right">
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/content/reviews/${r._id}`, { method: "DELETE" });
                      load();
                    }}
                    className="p-1.5 rounded hover:bg-red-50 text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
