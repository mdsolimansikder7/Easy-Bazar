"use client";

import { Card, CardContent, Button, Badge } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { CheckCheck } from "lucide-react";
import { apiFetch, formatBDT, formatDateTime } from "@/lib/api";
import { toast } from "sonner";

export default function NotificationsPage() {
  const [filter, setFilter] = useState("all");
  const [data, setData] = useState<any>({ items: [], totalCount: 0, unreadCount: 0 });

  const load = (f = filter) => {
    apiFetch(`/api/overview/notifications?filter=${f}`).then(setData);
  };

  useEffect(() => {
    load(filter);
    const onSync = () => load(filter);
    window.addEventListener("eb-notifications-updated", onSync);
    return () => window.removeEventListener("eb-notifications-updated", onSync);
  }, [filter]);

  const markAllRead = async () => {
    await apiFetch("/api/overview/notifications/mark-all-read", { method: "PATCH" });
    setData((prev: any) => ({
      ...prev,
      unreadCount: 0,
      items: (prev.items || []).map((n: any) => ({ ...n, read: true })),
    }));
    window.dispatchEvent(new Event("eb-notifications-updated"));
    toast.success("All notifications marked as read");
    load(filter);
  };

  const markOneRead = async (n: any) => {
    if (n.read) return;
    await apiFetch(`/api/overview/notifications/${n._id}/read`, { method: "PATCH" });
    window.dispatchEvent(new Event("eb-notifications-updated"));
    load(filter);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={filter === "all" ? "default" : "outline"}
            className={filter === "all" ? "bg-indigo-600 hover:bg-indigo-700 text-white" : ""}
            onClick={() => setFilter("all")}
          >
            All ({data.totalCount})
          </Button>
          <Button
            size="sm"
            variant={filter === "unread" ? "default" : "outline"}
            className={filter === "unread" ? "bg-indigo-600 hover:bg-indigo-700 text-white" : ""}
            onClick={() => setFilter("unread")}
          >
            Unread ({data.unreadCount})
          </Button>
        </div>
        <Button size="sm" variant="outline" onClick={markAllRead}>
          <CheckCheck className="w-4 h-4 mr-1.5" /> Mark all read
        </Button>
      </div>

      <div className="space-y-2.5">
        {data.items.map((n: any) => (
          <Card
            key={n._id}
            onClick={() => markOneRead(n)}
            className={!n.read ? "border-indigo-200 bg-indigo-50/20 cursor-pointer" : ""}
          >
            <CardContent className="p-4 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">{n.title}</span>
                  {!n.read && (
                    <Badge className="bg-indigo-600 text-white text-[10px]">Unread</Badge>
                  )}
                  {n.fraudScore !== null && n.fraudScore !== undefined && (
                    <Badge variant="outline" className="text-[10px]">
                      Fraud Risk: {n.fraudScore}%
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-slate-600">{n.message}</p>
                <div className="text-[11px] text-slate-400">
                  {n.customerPhone && `${n.customerPhone} • `}
                  {n.zone} • {formatDateTime(n.createdAt)}
                </div>
              </div>
              {n.total > 0 && (
                <div className="text-sm font-semibold text-indigo-700 shrink-0">
                  {formatBDT(n.total)}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
