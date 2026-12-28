"use client";

import { Card, Input, Button, Badge } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { Bot, Send, User } from "lucide-react";
import { apiFetch, formatDateTime } from "@/lib/api";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function ChatPage() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [reply, setReply] = useState("");

  const load = (t = tab, search = q) => {
    const params = new URLSearchParams({ tab: t, q: search });
    apiFetch(`/api/overview/chats?${params.toString()}`).then((d) => {
      setConversations(d.conversations || []);
      if (!selectedId && d.conversations?.length) {
        setSelectedId(d.conversations[0]._id);
      }
    });
  };

  useEffect(() => {
    load();
  }, [tab]);

  const activeConv = conversations.find((c) => c._id === selectedId);

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !reply.trim()) return;
    const res = await apiFetch(`/api/overview/chats/${activeConv._id}/reply`, {
      method: "POST",
      body: JSON.stringify({ text: reply }),
    });
    setReply("");
    setConversations((prev) =>
      prev.map((c) => (c._id === activeConv._id ? res.conversation : c))
    );
    toast.success("Reply sent (switched to Human Mode)");
  };

  const toggleMode = async () => {
    if (!activeConv) return;
    const nextMode = activeConv.mode === "ai" ? "human" : "ai";
    const res = await apiFetch(`/api/overview/chats/${activeConv._id}/mode`, {
      method: "PATCH",
      body: JSON.stringify({ mode: nextMode }),
    });
    setConversations((prev) =>
      prev.map((c) => (c._id === activeConv._id ? res.conversation : c))
    );
    toast.info(`Switched chat to ${nextMode === "ai" ? "AI Active" : "Human Mode"}`);
  };

  return (
    <Card className="overflow-hidden h-[calc(100vh-8rem)] grid grid-cols-1 md:grid-cols-3">
      {/* Left Inbox Pane */}
      <div className="border-r border-slate-200 flex flex-col min-h-0">
        <div className="p-3 border-b border-slate-200 space-y-2.5">
          <div className="flex gap-2">
            <Input
              placeholder="Search customer, phone or message..."
              className="h-8 text-xs"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && load(tab, q)}
            />
            <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => load(tab, q)}>
              Go
            </Button>
          </div>
          <div className="flex flex-wrap gap-1">
            {[
              { id: "all", label: "All" },
              { id: "unread", label: "Unread" },
              { id: "human", label: "Human Needed" },
              { id: "ai", label: "AI Active" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors",
                  tab === t.id
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {conversations.map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => setSelectedId(c._id)}
              className={cn(
                "w-full text-left p-3 hover:bg-slate-50 transition-colors",
                selectedId === c._id && "bg-indigo-50/70"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center shrink-0">
                    {c.customerName?.[0]?.toUpperCase() || "C"}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {c.customerName}
                    </div>
                    <div className="text-[11px] text-slate-500">{c.customerPhone}</div>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px] shrink-0",
                    c.mode === "ai"
                      ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                      : "bg-amber-50 text-amber-700 border-amber-200"
                  )}
                >
                  {c.mode === "ai" ? "AI Active" : "Human Mode"}
                </Badge>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-600 line-clamp-1">{c.lastMessage}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Right Thread Pane */}
      <div className="md:col-span-2 flex flex-col min-h-0 bg-slate-50/40">
        {!activeConv ? (
          <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
            Select a conversation to view messages
          </div>
        ) : (
          <>
            <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-slate-900">{activeConv.customerName}</div>
                <div className="text-[11px] text-slate-500">
                  {activeConv.customerPhone} • IP: {activeConv.ipAddress}
                </div>
              </div>
              <Button size="sm" variant="outline" className="h-8 text-xs" onClick={toggleMode}>
                {activeConv.mode === "ai" ? (
                  <>
                    <Bot className="w-3.5 h-3.5 mr-1.5 text-indigo-600" /> AI Active (Switch to Human)
                  </>
                ) : (
                  <>
                    <User className="w-3.5 h-3.5 mr-1.5 text-amber-600" /> Human Mode (Enable AI)
                  </>
                )}
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {(activeConv.messages || []).map((m: any, i: number) => {
                const isCustomer = m.sender === "customer";
                return (
                  <div
                    key={i}
                    className={cn("flex flex-col max-w-[78%]", isCustomer ? "items-start" : "ml-auto items-end")}
                  >
                    <div
                      className={cn(
                        "px-3 py-2 rounded-lg text-xs",
                        isCustomer
                          ? "bg-white border border-slate-200 text-slate-800"
                          : m.sender === "ai"
                          ? "bg-indigo-600 text-white"
                          : "bg-indigo-600 text-white"
                      )}
                    >
                      {m.text}
                    </div>
                    <span className="text-[10px] text-slate-400 mt-0.5 capitalize">
                      {m.sender} • {formatDateTime(m.createdAt)}
                    </span>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={sendReply}
              className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
            >
              <Input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Write a reply (sending disables AI auto-reply in this chat)..."
                className="text-xs"
              />
              <Button type="submit" size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white">
                <Send className="w-3.5 h-3.5 mr-1.5" /> Send
              </Button>
            </form>
          </>
        )}
      </div>
    </Card>
  );
}
