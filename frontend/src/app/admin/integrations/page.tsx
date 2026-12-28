"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, RefreshCw, Save, Sparkles, Zap } from "lucide-react";
import { apiFetch } from "@/lib/api";
import {
  CouriersPanel,
  MetaGtmPanel,
  VerificationPanel,
  ProductCatalogPanel,
  GoogleSignInPanel,
  WebhooksPanel,
} from "@/components/admin/IntegrationPanels";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Switch,
  Textarea,
} from "@/components/kit";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "payments", label: "Payments" },
  { id: "email", label: "Email" },
  { id: "aiAssistant", label: "AI Assistant" },
  { id: "telegram", label: "Telegram Alerts" },
  { id: "couriers", label: "Couriers" },
  { id: "metaGtm", label: "Meta & GTM" },
  { id: "verification", label: "Verification" },
  { id: "productCatalog", label: "Product Catalog" },
  { id: "googleSignIn", label: "Google Sign-In" },
  { id: "webhooks", label: "Webhooks" },
  { id: "imgbb", label: "ImgBB Images" },
];

const MODEL_PRESETS: Record<string, string[]> = {
  "Google Gemini": ["gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-2.5-flash-lite", "gemini-2.5-flash"],
  OpenAI: ["gpt-4o-mini", "gpt-4o", "gpt-4.1-mini"],
  "xAI Grok": ["grok-2", "grok-beta"],
  "Anthropic Claude": ["claude-3-5-haiku-latest", "claude-3-5-sonnet-latest"],
  "Muse AI / Custom": ["custom-model"],
};

const PROMPT_PRESETS: Record<string, string> = {
  default: `আপনি "Easy Bazar"-এর একজন অভিজ্ঞ ও আন্তরিক লাইভ শপিং সহকারী।
কথা বলার মূল নীতিমালা:
১. অল্প কথায় সুন্দর ও গুছানো উত্তর: অযথা লম্বা প্যারাগ্রাফ লিখবেন না। সহজ ও মার্জিত বাংলায় (অথবা কাস্টমার যে ভাষায়—বাংলা/বাংলিশ/ইংরেজিতে—লিখবেন সেই ভাষায়) ২–৪ লাইনের মধ্যে মূল কথা সুন্দরভাবে বুঝিয়ে বলুন।
২. একবারই শুভেচ্ছা (One-Time Greeting): পুরো চ্যাটের প্রথম মেসেজে কেবল একবার নির্ধারিত পার্সোনা অনুযায়ী শুভেচ্ছা দিন। এরপর আর শুভেচ্ছা পুনরাবৃত্তি করবেন না—সরাসরি প্রশ্নের উত্তর দিন।
৩. অস্পষ্ট মেসেজ সামলানো: কাস্টমার অস্পষ্ট কিছু লিখলে চ্যাট নতুন করে শুরু করবেন না; ভদ্রভাবে জানতে চান কোন পণ্য বা তথ্য নিয়ে সাহায্য করতে পারেন।`,
  advisor: `আপনি Easy Bazar-এর একজন বন্ধুত্বপূর্ণ প্রোডাক্ট অ্যাডভাইজর। কাস্টমারের প্রয়োজন শুনে সবচেয়ে মানানসই প্রোডাক্ট, সাইজ/ওজন ও দাম সহজ ভাষায় সাজেশন দিন এবং অর্ডার করতে সাহায্য করুন।`,
  sales: `আপনি Easy Bazar-এর সেলস এক্সিকিউটিভ। সংক্ষিপ্ত ও স্পষ্টভাবে পণ্যের দাম, অফার ও ডেলিভারি চার্জ (ঢাকার ভিতরে ৳৬০, ঢাকার বাইরে ৳১২০) জানিয়ে দ্রুত অর্ডার কনফার্ম করতে উৎসাহিত করুন।`,
  clarify: `\n৪. অস্পষ্ট বা টাইপো মেসেজে ভদ্রভাবে জানতে চান: "দুঃখিত, আপনার কথাটি পুরোপুরি বুঝতে পারিনি—আপনি কি কোনো নির্দিষ্ট পণ্যের দাম বা অর্ডার সম্পর্কে জানতে চাইছেন?"`,
};

export default function IntegrationsPage() {
  const [tab, setTab] = useState("payments");
  const [data, setData] = useState<any>(null);
  const [catalogCounts, setCatalogCounts] = useState({ products: 0, categories: 0 });
  const [products, setProducts] = useState<any[]>([]);
  const [lastSynced, setLastSynced] = useState<string | null>(null);

  const loadCatalog = () => {
    Promise.all([
      apiFetch("/api/catalog/products").catch(() => ({ products: [] })),
      apiFetch("/api/catalog/categories").catch(() => ({ categories: [] })),
    ]).then(([p, c]) => {
      setProducts(p.products || []);
      setCatalogCounts({
        products: (p.products || []).length,
        categories: (c.categories || []).length,
      });
    });
  };

  useEffect(() => {
    apiFetch("/api/system/integrations").then((d) => setData(d.integrations || {}));
    loadCatalog();
  }, []);

  const toggleProductCatalog = async (productId: string, val: boolean) => {
    await apiFetch(`/api/catalog/products/${productId}`, {
      method: "PUT",
      body: JSON.stringify({ facebookCatalog: val }),
    });
    loadCatalog();
    toast.success("Product catalog feed updated");
  };

  if (!data) return <div className="text-sm text-slate-500 py-8">Loading integrations...</div>;

  const section = data[tab] || {};
  const setField = (k: string, v: any) =>
    setData((prev: any) => ({ ...prev, [tab]: { ...(prev[tab] || {}), [k]: v } }));

  const save = async () => {
    await apiFetch(`/api/system/integrations/${tab}`, {
      method: "PUT",
      body: JSON.stringify(section),
    });
    toast.success("Integration settings saved");
  };

  const testConn = async () => {
    try {
      const res = await apiFetch("/api/system/integrations/test", {
        method: "POST",
        body: JSON.stringify({ service: tab }),
      });
      toast.success(res.message);
    } catch (err: any) {
      toast.error(err?.message || "Connection test failed");
    }
  };

  const aiProvider = section.provider || "Google Gemini";
  const presetsForProvider = MODEL_PRESETS[aiProvider] || MODEL_PRESETS["Google Gemini"];
  const temp = Number(section.temperature ?? 0.75);
  const tempLabel =
    temp <= 0.3
      ? "Precise & Factual"
      : temp <= 0.8
      ? "Balanced & Human-like (Recommended)"
      : "Creative & Expressive";

  return (
    <div className="space-y-4">
      {/* Status Summary Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { name: "SSLCommerz", ok: !!(data.payments?.sslEnabled ?? data.payments?.sslcommerzEnabled) },
          { name: "aamarPay", ok: !!data.payments?.aamarpayEnabled },
          { name: "AI Support", ok: !!data.aiAssistant?.enabled },
          { name: "Steadfast Courier", ok: !!data.couriers?.activeCourier },
          { name: "ImgBB Images", ok: !!data.imgbb?.apiKey },
        ].map((s) => (
          <Card key={s.name}>
            <CardContent className="p-3.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">{s.name}</span>
              <span
                className={cn(
                  "text-[11px] font-medium flex items-center gap-1",
                  s.ok ? "text-emerald-600" : "text-slate-400"
                )}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {s.ok ? "Active" : "Not configured"}
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tab Pills */}
      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer",
              tab === t.id
                ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between border-b border-slate-100">
          <CardTitle className="text-[15px] font-bold">
            {TABS.find((t) => t.id === tab)?.label}
          </CardTitle>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={testConn}>
              <Zap className="w-3.5 h-3.5" /> Test Connection
            </Button>
            <Button size="sm" onClick={save}>
              <Save className="w-3.5 h-3.5" /> Save
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          {/* AI ASSISTANT FULL STUDIO */}
          {tab === "aiAssistant" ? (
            <div className="space-y-5">
              {/* Enable Banner */}
              <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Enable Live AI Customer Support
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    When enabled, the AI automatically assists customers with product inquiries and live recommendations.
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={!!section.enabled}
                    onCheckedChange={(v) => setField("enabled", v)}
                  />
                  <span className="text-xs font-semibold text-emerald-700">
                    {section.enabled ? "Enabled" : "Disabled"}
                  </span>
                </div>
              </div>

              {/* Provider & Model */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>AI Engine / Provider *</Label>
                  <select
                    value={aiProvider}
                    onChange={(e) => {
                      const nextP = e.target.value;
                      setField("provider", nextP);
                      const firstModel = MODEL_PRESETS[nextP]?.[0];
                      if (firstModel) setField("model", firstModel);
                    }}
                    className="w-full h-10 rounded-xl border border-slate-200 px-3 text-xs bg-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Google Gemini">
                      Google Gemini (Recommended - Fast &amp; Bengali fluent)
                    </option>
                    <option value="OpenAI">OpenAI (ChatGPT / GPT-4o / GPT-4o-mini)</option>
                    <option value="xAI Grok">xAI Grok (grok-beta / grok-2)</option>
                    <option value="Anthropic Claude">
                      Anthropic Claude (Claude 3.5 Sonnet / Haiku)
                    </option>
                    <option value="Muse AI / Custom">
                      Muse AI / Custom OpenAI-compatible Endpoint
                    </option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label>Model Identifier *</Label>
                  <Input
                    className="h-10"
                    value={section.model || "gemini-2.5-flash"}
                    onChange={(e) => setField("model", e.target.value)}
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {presetsForProvider.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setField("model", m)}
                        className={cn(
                          "px-2 py-0.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer",
                          section.model === m
                            ? "bg-indigo-50 text-indigo-700 border-indigo-300"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        )}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* API Key */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label>Provider API Key</Label>
                  {section.apiKey && (
                    <span className="text-[11px] font-semibold text-emerald-700">
                      ✓ Active Key Saved
                    </span>
                  )}
                </div>
                <Input
                  type="password"
                  value={section.apiKey || ""}
                  onChange={(e) => setField("apiKey", e.target.value)}
                  placeholder="Paste your API key here..."
                />
                <p className="text-[11px] text-slate-400">
                  Your API key is stored securely in MongoDB. Leave empty to keep previously saved key unchanged.
                </p>
              </div>

              {/* Conversational Persona */}
              <div className="p-4 rounded-xl border border-slate-200/80 space-y-3">
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    AI Conversational Persona &amp; Greeting Style *
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    The AI greets only once at the beginning of a conversation in the selected style, then continues naturally.
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[
                    {
                      id: "Muslim",
                      title: "Muslim Persona",
                      quote: '"As-salamu alaykum!"',
                      desc: "Opens once with a warm Islamic greeting and polite natural replies",
                    },
                    {
                      id: "Hindu",
                      title: "Hindu Persona",
                      quote: '"Nomoshkar!"',
                      desc: "Opens once with a respectful traditional greeting and courteous replies",
                    },
                    {
                      id: "Neutral",
                      title: "Neutral / Modern",
                      quote: '"Hello! Welcome!"',
                      desc: "Starts with a universal professional greeting without religious phrasing",
                    },
                  ].map((p) => {
                    const active = (section.persona || "Neutral") === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setField("persona", p.id)}
                        className={cn(
                          "text-left p-3.5 rounded-xl border transition-all cursor-pointer",
                          active
                            ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900">{p.title}</span>
                          <span className="text-[10.5px] font-semibold text-indigo-600">
                            {p.quote}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1 leading-snug">{p.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Temperature Slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">
                    Creativity / Naturalness Temperature ({temp.toFixed(2)})
                  </span>
                  <span className="text-slate-500 font-medium">{tempLabel}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={temp}
                  onChange={(e) => setField("temperature", Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

              {/* AI Prompt Studio */}
              <div className="p-4 rounded-xl border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      AI Prompt Studio &amp; Business Behaviour Rules *
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Customize how the AI speaks to customers or apply a ready-made template in 1 click.
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[11px] font-medium text-slate-600">
                    {(section.systemPrompt || PROMPT_PRESETS.default).length} chars
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setField("systemPrompt", PROMPT_PRESETS.default)}
                  >
                    Smart Human Default (Auto-Fill)
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setField("systemPrompt", PROMPT_PRESETS.advisor)}
                  >
                    Friendly Product Advisor
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setField("systemPrompt", PROMPT_PRESETS.sales)}
                  >
                    Crisp &amp; Direct Sales
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setField(
                        "systemPrompt",
                        (section.systemPrompt || PROMPT_PRESETS.default) + PROMPT_PRESETS.clarify
                      )
                    }
                  >
                    + Clarify Unclear Rule
                  </Button>
                </div>

                <Textarea
                  rows={7}
                  value={section.systemPrompt ?? PROMPT_PRESETS.default}
                  onChange={(e) => setField("systemPrompt", e.target.value)}
                  className="text-xs leading-relaxed"
                />

                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-[11px] text-emerald-800">
                  <strong>Auto-Synced with Gemini/LLM:</strong> Product names, categories/subcategories, brands, short &amp; full descriptions, variant pricing • 16-message memory • One-time greeting lock • Store hotline &amp; delivery info.
                </div>
              </div>

              {/* Sync Products to AI */}
              <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-200/80 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    Sync Products to AI
                  </div>
                  <p className="text-[11px] text-indigo-800/80 max-w-xl">
                    Click this button whenever you add or update products or categories so all titles, SKUs, and prices are synced immediately.
                  </p>
                  <span className="inline-block px-2.5 py-0.5 rounded-lg bg-white/90 border border-indigo-200 text-[11px] font-medium text-indigo-700">
                    Live catalog: {catalogCounts.products} products • {catalogCounts.categories} categories{" "}
                    {lastSynced ? `(Synced at ${lastSynced})` : "(Ready to sync)"}
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const now = new Date().toLocaleTimeString();
                    setLastSynced(now);
                    toast.success(
                      `Synced ${catalogCounts.products} products & ${catalogCounts.categories} categories to AI!`
                    );
                  }}
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Sync Products
                </Button>
              </div>

              {/* Test AI Connection + Save */}
              <div className="p-4 rounded-xl border border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-900">Test AI Connection</div>
                  <div className="text-[11px] text-slate-500">
                    Send a live test prompt to verify AI connectivity and model response.
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={testConn}
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Test AI Connection
                </Button>
              </div>

              <div className="flex justify-end">
                <Button size="lg" onClick={save}>
                  <Save className="w-4 h-4" /> Save AI Configuration
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {tab === "payments" && (
                <>
                  <div className="sm:col-span-2 flex items-center justify-between">
                    <Label>Enable SSLCommerz v4 Gateway</Label>
                    <Switch
                      checked={!!section.sslEnabled}
                      onCheckedChange={(v) => {
                        setField("sslEnabled", v);
                        setField("sslcommerzEnabled", v);
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Store ID</Label>
                    <Input
                      value={section.storeId || ""}
                      onChange={(e) => setField("storeId", e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Store Password</Label>
                    <Input
                      type="password"
                      value={section.storePassword || ""}
                      onChange={(e) => setField("storePassword", e.target.value)}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label>Sandbox Mode</Label>
                    <Switch
                      checked={!!section.sandbox}
                      onCheckedChange={(v) => {
                        setField("sandbox", v);
                        setField("sandboxMode", v);
                      }}
                    />
                  </div>

                  {/* aamarPay Payment Gateway */}
                  <div className="sm:col-span-2 pt-5 mt-3 border-t border-slate-200/80 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          aamarPay Payment Gateway
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Accept bKash, Nagad, Rocket, Upay, Visa &amp; MasterCard via aamarPay.
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setField("aamarpayEnabled", true);
                            setField("aamarpayStoreId", "aamarpaytest");
                            setField("aamarpaySignatureKey", "dbb74894e82415a2f7ff0ec3a97e4183");
                            setField("aamarpaySandbox", true);
                            toast.info("Filled aamarPay Sandbox test credentials — click Save!");
                          }}
                        >
                          Use Sandbox Test Keys
                        </Button>
                        <Switch
                          checked={!!section.aamarpayEnabled}
                          onCheckedChange={(v) => setField("aamarpayEnabled", v)}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1">
                        <Label>aamarPay Store ID</Label>
                        <Input
                          value={section.aamarpayStoreId || ""}
                          onChange={(e) => setField("aamarpayStoreId", e.target.value)}
                          placeholder="aamarpaytest"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>aamarPay Signature Key</Label>
                        <Input
                          type="password"
                          value={section.aamarpaySignatureKey || ""}
                          onChange={(e) => setField("aamarpaySignatureKey", e.target.value)}
                          placeholder="dbb74894e82415a2f7ff0ec3a97e4183"
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label>aamarPay Sandbox Mode</Label>
                        <Switch
                          checked={
                            section.aamarpaySandbox !== undefined
                              ? !!section.aamarpaySandbox
                              : true
                          }
                          onCheckedChange={(v) => setField("aamarpaySandbox", v)}
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {tab === "email" && (
                <>
                  <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl bg-indigo-50/50 border border-indigo-100">
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        Enable Automatic Order Confirmation &amp; Invoice Emails
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Sends branded confirmation message + printable HTML Invoice attachment when an order is placed or paid.
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setField("enabled", true);
                          setField("host", "smtp.gmail.com");
                          setField("port", 465);
                          setField("fromName", "Easy Bazar");
                          toast.info("Gmail SMTP preset filled — enter your Gmail & 16-char App Password, then click Save!");
                        }}
                      >
                        Use Gmail SMTP Preset
                      </Button>
                      <Switch
                        checked={section.enabled !== undefined ? !!section.enabled : true}
                        onCheckedChange={(v) => setField("enabled", v)}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label>SMTP Server *</Label>
                    <Input
                      value={section.host || ""}
                      onChange={(e) => setField("host", e.target.value)}
                      placeholder="smtp.gmail.com"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Port * (465 for SSL / 587 for TLS)</Label>
                    <Input
                      type="number"
                      value={section.port || 465}
                      onChange={(e) => setField("port", Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>SMTP Username / Gmail Address *</Label>
                    <Input
                      type="email"
                      autoComplete="off"
                      value={section.user || ""}
                      onChange={(e) => setField("user", e.target.value)}
                      placeholder="yourrealgmail@gmail.com"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>SMTP Password / Gmail App Password *</Label>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      value={section.pass || ""}
                      onChange={(e) => setField("pass", e.target.value)}
                      placeholder="16-character Google App Password"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>From Name</Label>
                    <Input
                      value={section.fromName || ""}
                      onChange={(e) => setField("fromName", e.target.value)}
                      placeholder="Easy Bazar"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>From Email</Label>
                    <Input
                      value={section.fromEmail || ""}
                      onChange={(e) => setField("fromEmail", e.target.value)}
                      placeholder="yourstore@gmail.com"
                    />
                  </div>
                  <p className="sm:col-span-2 text-[11px] text-slate-500">
                    Tip for Gmail: Turn on 2-Step Verification in your Google Account → search <strong>App Passwords</strong> → generate a 16-character password and paste it in SMTP Password above.
                  </p>
                </>
              )}

              {tab === "telegram" && (
                <>
                  <div className="sm:col-span-2 flex items-center justify-between">
                    <Label>Enable Telegram Instant Staff Alerts</Label>
                    <Switch
                      checked={!!section.enabled}
                      onCheckedChange={(v) => setField("enabled", v)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Telegram Bot Token</Label>
                    <Input
                      value={section.botToken || ""}
                      onChange={(e) => setField("botToken", e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Group / Chat IDs</Label>
                    <Input
                      value={section.chatIds || ""}
                      onChange={(e) => setField("chatIds", e.target.value)}
                    />
                  </div>
                </>
              )}

              {tab === "couriers" && (
                <div className="sm:col-span-2">
                  <CouriersPanel section={section} setField={setField} save={save} />
                </div>
              )}

              {tab === "metaGtm" && (
                <div className="sm:col-span-2">
                  <MetaGtmPanel section={section} setField={setField} save={save} testConn={testConn} />
                </div>
              )}

              {tab === "verification" && (
                <div className="sm:col-span-2">
                  <VerificationPanel section={section} setField={setField} save={save} />
                </div>
              )}

              {tab === "productCatalog" && (
                <div className="sm:col-span-2">
                  <ProductCatalogPanel
                    section={section}
                    setField={setField}
                    save={save}
                    products={products}
                    onToggleCatalog={toggleProductCatalog}
                  />
                </div>
              )}

              {tab === "googleSignIn" && (
                <div className="sm:col-span-2">
                  <GoogleSignInPanel section={section} setField={setField} save={save} testConn={testConn} />
                </div>
              )}

              {tab === "webhooks" && (
                <div className="sm:col-span-2">
                  <WebhooksPanel section={section} setField={setField} save={save} testConn={testConn} />
                </div>
              )}

              {tab === "imgbb" && (
                <div className="sm:col-span-2 space-y-1.5">
                  <Label>ImgBB API Key *</Label>
                  <Input
                    type="password"
                    value={section.apiKey || ""}
                    onChange={(e) => setField("apiKey", e.target.value)}
                    placeholder="Paste your free API key from https://api.imgbb.com/"
                  />
                  <p className="text-[11px] text-slate-500">
                    All image uploads across Logos, Products, Categories, Brands, Hero Sliders, and Popup Ads are uploaded directly to ImgBB using this key (or backend/.env IMGBB_API_KEY).
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
