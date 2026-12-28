"use client";

import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label, Textarea } from "@/components/kit";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Save } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

export default function FooterContactPage() {
  const [form, setForm] = useState<any>({
    aboutText: "",
    copyright: "",
    phone: "",
    secondPhone: "",
    whatsapp: "",
    email: "",
    address: "",
    facebook: "",
    instagram: "",
    tiktok: "",
    youtube: "",
    linkedin: "",
    googlePlayUrl: "",
    appStoreUrl: "",
    columnsCount: 4,
  });

  useEffect(() => {
    apiFetch("/api/content/footer").then((d) => {
      if (d.footer) setForm((prev: any) => ({ ...prev, ...d.footer }));
    });
  }, []);

  const save = async () => {
    await apiFetch("/api/content/footer", { method: "PUT", body: JSON.stringify(form) });
    toast.success("Footer & Contact settings saved");
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline" asChild>
          <Link href="/admin/pages">Footer pages</Link>
        </Button>
        <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white" onClick={save}>
          <Save className="w-3.5 h-3.5 mr-1.5" /> Save
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">About & Contact Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">About / Footer Text</Label>
              <Textarea
                rows={3}
                value={form.aboutText}
                onChange={(e) => setForm({ ...form, aboutText: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Copyright Line</Label>
              <Input
                value={form.copyright}
                onChange={(e) => setForm({ ...form, copyright: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Phone</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">WhatsApp Number</Label>
                <Input
                  value={form.whatsapp}
                  onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Email</Label>
                <Input
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Link Columns (1–5)</Label>
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={form.columnsCount}
                  onChange={(e) => setForm({ ...form, columnsCount: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Store Address</Label>
              <Input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Social Links & Mobile Apps</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { k: "facebook", label: "Facebook URL" },
              { k: "instagram", label: "Instagram URL" },
              { k: "tiktok", label: "TikTok URL" },
              { k: "youtube", label: "YouTube URL" },
              { k: "linkedin", label: "LinkedIn URL" },
              { k: "googlePlayUrl", label: "Google Play Store URL" },
              { k: "appStoreUrl", label: "Apple App Store URL" },
            ].map((f) => (
              <div key={f.k} className="space-y-1">
                <Label className="text-xs">{f.label}</Label>
                <Input
                  value={form[f.k] || ""}
                  onChange={(e) => setForm({ ...form, [f.k]: e.target.value })}
                  placeholder="https://..."
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
