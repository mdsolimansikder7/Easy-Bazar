"use client";

import React, { useEffect, useState } from "react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { StatusBadge } from "@/components/admin/StatusBadge";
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

const EMPTY_FORM = {
  title: "",
  slug: "",
  content: "",
  metaDescription: "",
  footerColumn: "Column 1: Information",
  showInFooter: true,
  published: true,
};

export default function CmsPagesPage() {
  const [pages, setPages] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingPage, setViewingPage] = useState<any>(null);
  const [form, setForm] = useState<any>(EMPTY_FORM);

  const load = () => apiFetch("/api/content/pages").then((d) => setPages(d.pages || []));
  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const openEdit = (p: any) => {
    setEditingId(p._id);
    setForm({ ...EMPTY_FORM, ...p });
    setOpen(true);
  };

  const savePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await apiFetch(`/api/content/pages/${editingId}`, {
        method: "PUT",
        body: JSON.stringify(form),
      });
      toast.success("CMS page updated");
    } else {
      await apiFetch("/api/content/pages", {
        method: "POST",
        body: JSON.stringify(form),
      });
      toast.success("CMS page created");
    }
    setOpen(false);
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={openNew}>
          <Plus className="w-3.5 h-3.5" /> Create New Page
        </Button>
      </div>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>TITLE</TableHead>
              <TableHead>SLUG</TableHead>
              <TableHead>FOOTER COLUMN</TableHead>
              <TableHead>STATUS</TableHead>
              <TableHead className="text-right">ACTIONS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pages.map((p) => (
              <TableRow
                key={p._id}
                onClick={() => openEdit(p)}
                className="cursor-pointer"
              >
                <TableCell className="text-xs font-semibold text-slate-900">{p.title}</TableCell>
                <TableCell className="text-xs text-slate-500">/{p.slug}</TableCell>
                <TableCell className="text-xs text-slate-600">{p.footerColumn}</TableCell>
                <TableCell>
                  <StatusBadge status={p.published ? "Published" : "Draft"} />
                </TableCell>
                <TableCell
                  className="text-right whitespace-nowrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setViewingPage(p)}
                      className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-600 inline-flex items-center justify-center cursor-pointer"
                      title="View page"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-indigo-50 text-indigo-600 inline-flex items-center justify-center cursor-pointer"
                      title="Edit page"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/content/pages/${p._id}`, { method: "DELETE" });
                        toast.success("Page deleted");
                        load();
                      }}
                      className="w-7 h-7 rounded-lg border border-slate-200/80 bg-white hover:bg-rose-50 text-rose-600 inline-flex items-center justify-center cursor-pointer"
                      title="Delete page"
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

      {/* View Page Preview Modal */}
      <Dialog open={!!viewingPage} onOpenChange={(o) => !o && setViewingPage(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{viewingPage?.title}</DialogTitle>
          </DialogHeader>
          {viewingPage && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pb-3 border-b border-slate-100">
                <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-slate-700">
                  /{viewingPage.slug}
                </span>
                <span>•</span>
                <span>{viewingPage.footerColumn}</span>
                <span>•</span>
                <StatusBadge status={viewingPage.published ? "Published" : "Draft"} />
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                {viewingPage.content || "No content added yet."}
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const pg = viewingPage;
                    setViewingPage(null);
                    openEdit(pg);
                  }}
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit Page
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create / Edit Page Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit CMS Page" : "Create CMS Page"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={savePage} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Page Title *</Label>
                <Input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>URL Slug</Label>
                <Input
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="auto-generated"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Footer Column</Label>
              <select
                value={form.footerColumn}
                onChange={(e) => setForm({ ...form, footerColumn: e.target.value })}
                className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs bg-white"
              >
                <option>Column 1: Information</option>
                <option>Column 2: Shop By</option>
                <option>Column 3: Support</option>
                <option>Column 4: Consumer Policy</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>Page Content</Label>
              <Textarea
                rows={6}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
              />
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <span className="text-xs font-medium text-slate-700">Published</span>
              <Switch
                checked={!!form.published}
                onCheckedChange={(v) => setForm({ ...form, published: v })}
              />
            </div>
            <Button type="submit" size="lg" className="w-full">
              {editingId ? "Update Page" : "Publish Page"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
