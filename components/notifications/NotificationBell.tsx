"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, ChevronRight } from "lucide-react";

type SummaryNotification = {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
};

type Props = {
  initialUnreadCount?: number;
  pollIntervalMs?: number;
  compact?: boolean;
  align?: "left" | "right";
};

function formatTimeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function NotificationBell({
  initialUnreadCount = 0,
  pollIntervalMs = 20_000,
  compact = false,
  align = "right",
}: Props) {
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [items, setItems] = useState<SummaryNotification[]>([]);
  const [open, setOpen] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchSummary = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications?summary=1", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data.unreadCount === "number") {
        setUnreadCount(data.unreadCount);
      }
      if (Array.isArray(data.notifications)) {
        setItems(data.notifications);
      }
      setLoadedOnce(true);
    } catch {
      // ignore transient network errors during background polling
    }
  }, []);

  useEffect(() => {
    fetchSummary();
    const timer = window.setInterval(fetchSummary, pollIntervalMs);

    const onFocus = () => fetchSummary();
    const onCustomUpdate = () => fetchSummary();

    window.addEventListener("focus", onFocus);
    window.addEventListener("samb:notifications-updated", onCustomUpdate);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("samb:notifications-updated", onCustomUpdate);
    };
  }, [fetchSummary, pollIntervalMs]);

  useEffect(() => {
    if (!open) return;
    function handleOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  async function markOneRead(id: string) {
    try {
      const res = await fetch(`/api/notifications/${id}`, { method: "PATCH" });
      if (!res.ok) return;
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      window.dispatchEvent(new Event("samb:notifications-updated"));
    } catch {
      // ignore
    }
  }

  async function markAllRead() {
    setMarkingAll(true);
    try {
      const res = await fetch("/api/notifications/read-all", {
        method: "PATCH",
      });
      if (!res.ok) return;
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      window.dispatchEvent(new Event("samb:notifications-updated"));
    } finally {
      setMarkingAll(false);
    }
  }

  const badgeLabel = unreadCount > 99 ? "99+" : String(unreadCount);

  return (
    <div ref={containerRef} className="relative inline-flex">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) fetchSummary();
        }}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
        aria-expanded={open}
        className={`relative inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 hover:text-blue-900 ${
          compact ? "h-9 w-9" : "h-10 w-10"
        }`}
      >
        <Bell size={compact ? 16 : 18} />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 py-0.2 font-mono text-[10px] font-bold leading-4 text-white shadow-xs tabular-nums">
            {badgeLabel}
          </span>
        )}
      </button>

      {open && (
        <div
          className={`absolute top-12 z-50 w-80 max-w-[90vw] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl ${
            align === "left" ? "left-0" : "right-0"
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900">
                Notifications
              </span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700 tabular-nums">
                  {unreadCount} unread
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                disabled={markingAll}
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline disabled:opacity-50"
              >
                <CheckCheck size={12} />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
            {!loadedOnce && items.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-slate-400">
                Loading notifications...
              </p>
            ) : items.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-slate-500">
                You&apos;re all caught up — no notifications yet.
              </p>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    if (!item.isRead) markOneRead(item.id);
                  }}
                  className={`px-4 py-3 text-xs transition ${
                    item.isRead
                      ? "bg-white text-slate-600"
                      : "bg-blue-50/50 text-slate-900 cursor-pointer hover:bg-blue-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-slate-900 leading-snug">
                      {item.title}
                    </p>
                    <span className="shrink-0 text-[10px] text-slate-400">
                      {formatTimeAgo(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 leading-relaxed text-slate-600">
                    {item.message}
                  </p>
                  {!item.isRead && (
                    <span className="mt-1.5 inline-block text-[10px] font-bold text-blue-700">
                      Click to mark read
                    </span>
                  )}
                </div>
              ))
            )}
          </div>

          <Link
            href="/account/notifications"
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-1 border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-xs font-bold text-[#031c43] hover:bg-slate-100"
          >
            <span>Open all notifications</span>
            <ChevronRight size={14} />
          </Link>
        </div>
      )}
    </div>
  );
}
