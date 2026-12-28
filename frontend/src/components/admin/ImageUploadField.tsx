"use client";

import React, { useRef, useState } from "react";
import { Image as ImageIcon, Loader2, Upload } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Input, Label, Button } from "@/components/kit";
import { toast } from "sonner";

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  helperText?: string;
}

export function ImageUploadField({
  label,
  value,
  onChange,
  placeholder = "https://i.ibb.co/...",
  helperText,
}: ImageUploadFieldProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiFetch<{ url: string; provider?: string }>("/api/system/upload", {
        method: "POST",
        body: formData,
      });
      onChange(res.url);
      toast.success("Image uploaded to ImgBB successfully!");
    } catch (err: any) {
      toast.error(err.message || "ImgBB upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <div className="flex items-center gap-2.5">
        {/* Inline Live Image Preview Box (left side) */}
        <div className="w-11 h-11 rounded-xl border border-slate-200/90 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0 p-1">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt={label}
              className="w-full h-full object-contain rounded-md"
            />
          ) : (
            <ImageIcon className="w-4 h-4 text-slate-300" />
          )}
        </div>

        {/* URL Link Input */}
        <Input
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 h-10"
        />

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Upload to ImgBB Button */}
        <Button
          type="button"
          variant="outline"
          className="h-10 px-3.5 shrink-0"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
        >
          {uploading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <Upload className="w-3.5 h-3.5 text-slate-600" />
              Upload
            </>
          )}
        </Button>

        {/* Clear Button */}
        <Button
          type="button"
          variant="outline"
          className="h-10 px-3 shrink-0 text-rose-600 border-rose-200/80 hover:bg-rose-50 hover:border-rose-300"
          disabled={!value}
          onClick={() => onChange("")}
        >
          Clear
        </Button>
      </div>

      {helperText && <p className="text-[11px] text-slate-400">{helperText}</p>}
    </div>
  );
}
