"use client";

import React, { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import {
  Button,
  Card,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from "@/components/kit";
import { toast } from "sonner";

const EMPTY_FORM = { question: "", answer: "", sortOrder: 0, active: true };

export default function FaqsPage() {
  const [faqs, setFaqs] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<any>(EMPTY_FORM);

  const load = () => apiFetch("/api/content/faqs").then((d) => setFaqs(d.faqs || []));
  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, sortOrder: faqs.length });
    setOpen(true);
  };

  const openEdit = (f: any) => {
    setEditingId(f._id);
    setForm({
      question: f.question || "",
      answer: f.answer || "",
      sortOrder: f.sortOrder ?? 0,
      active: !!f.active,
    });
    setOpen(true);
  };

  const saveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await apiFetch(`/api/content/faqs/${editingId}`, {
        method: "PUT",
        body: JSON.stringify(form),
      });
      toast.success("FAQ updated");
    } else {
      await apiFetch("/api/content/faqs", {
        method: "POST",
        body: JSON.stringify(form),
      });
      toast.success("FAQ created");
    }
    setOpen(false);
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={openNew}>
          <Plus className="w-3.5 h-3.5" /> New FAQ
        </Button>
      </div>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>QUESTION</TableHead>
              <TableHead>ANSWER</TableHead>
              <TableHead>STATUS</TableHead>
              <TableHead className="text-right">ACTIONS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {faqs.map((f) => (
              <TableRow
                key={f._id}
                onClick={() => openEdit(f)}
                className="cursor-pointer"
              >
                <TableCell className="text-xs font-semibold text-slate-900">
                  {f.question}
                </TableCell>
                <TableCell className="text-xs text-slate-600 max-w-md">{f.answer}</TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Switch
                    checked={!!f.active}
                    onCheckedChange={async (v) => {
                      await apiFetch(`/api/content/faqs/${f._id}`, {
                        method: "PUT",
                        body: JSON.stringify({ active: v }),
                      });
                      load();
                    }}
                  />
                </TableCell>
                <TableCell
                  className="text-right whitespace-nowrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(f)}
                      className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-indigo-50 text-indigo-600 inline-flex items-center justify-center cursor-pointer"
                      title="Edit FAQ"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/content/faqs/${f._id}`, { method: "DELETE" });
                        toast.success("FAQ deleted");
                        load();
                      }}
                      className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-rose-50 text-rose-600 inline-flex items-center justify-center cursor-pointer"
                      title="Delete FAQ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit FAQ" : "New FAQ"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveFaq} className="space-y-3.5">
            <div className="space-y-1">
              <Label>Question *</Label>
              <Input
                required
                value={form.question}
                onChange={(e) => setForm({ ...form, question: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Answer *</Label>
              <Textarea
                required
                rows={4}
                value={form.answer}
                onChange={(e) => setForm({ ...form, answer: e.target.value })}
              />
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <span className="text-xs font-medium text-slate-700">Active</span>
              <Switch
                checked={!!form.active}
                onCheckedChange={(v) => setForm({ ...form, active: v })}
              />
            </div>
            <Button type="submit" size="lg" className="w-full">
              {editingId ? "Update FAQ" : "Save FAQ"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
