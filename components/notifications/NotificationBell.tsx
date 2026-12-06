"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bell,
  Calendar,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  FileText,
  MessageSquare,
} from "lucide-react";
import {
  formatNotificationTimeAgo,
  getNotificationCategoryMeta,
  NOTIFICATIONS_UPDATED_EVENT,
} from "@/lib/notification-ui";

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

function CategoryIcon({ type }: { type: string }) {
  const meta = getNotificationCategoryMeta(type);
  const Icon =
    meta.kind === "message"
      ? MessageSquare
      : meta.kind === "quote"
        ? FileText
        : meta.kind === "completed"
          ? CheckCircle2
          : meta.kind === "alert"
            ? AlertCircle
            : meta.kind === "booking"
              ? Calendar
              : Bell;

  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${meta.iconBg} ${meta.iconColor}`}
    >
      <Icon size={16} />
    </span>
  );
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
  const [tab, setTab] = useState<"all" | "unread">("all");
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
      // ignore transient polling errors
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = () => {
      fetch("/api/notifications?summary=1", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (cancelled || !data) return;
          if (typeof data.unreadCount === "number") {
            setUnreadCount(data.unreadCount);
          }
          if (Array.isArray(data.notifications)) {
            setItems(data.notifications);
          }
          setLoadedOnce(true);
        })
        .catch(() => {
          // ignore transient polling errors
        });
    };

    load();
    const timer = window.setInterval(load, pollIntervalMs);
    window.addEventListener("focus", load);
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, load);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", load);
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, load);
    };
  }, [pollIntervalMs]);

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
      window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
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
      window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
    } finally {
      setMarkingAll(false);
    }
  }

  const badgeLabel = unreadCount > 99 ? "99+" : String(unreadCount);
  const visibleItems =
    tab === "unread" ? items.filter((item) => !item.isRead) : items;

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
        className={`relative inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 hover:text-[#031c43] ${
          compact ? "h-9 w-9" : "h-10 w-10"
        }`}
      >
        <Bell size={compact ? 17 : 18} />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 inline-flex min-w-[19px] items-center justify-center rounded-full bg-rose-600 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-white ring-2 ring-white tabular-nums">
            {badgeLabel}
          </span>
        )}
      </button>

      {open && (
        <div
          className={`fixed inset-x-3 top-[72px] z-50 w-auto overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:top-12 sm:w-[360px] sm:max-w-[92vw] ${
            align === "left"
              ? "sm:left-0 sm:right-auto"
              : "sm:right-0 sm:left-auto"
          }`}
        >
          {/* Uber / Airbnb style clean header */}
          <div className="border-b border-slate-100 px-4 pt-3.5 pb-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold tracking-tight text-slate-900">
                Notifications
              </h3>

              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={markingAll}
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-[#031c43] transition hover:bg-slate-100 disabled:opacity-50"
                >
                  <CheckCheck size={13} />
                  <span>Mark all read</span>
                </button>
              )}
            </div>

            {/* Segmented Filter Tabs */}
            <div className="mt-2.5 inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setTab("all")}
                className={`rounded-md px-3 py-1 transition ${
                  tab === "all"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setTab("unread")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 transition ${
                  tab === "unread"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <span>Unread</span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-[#031c43] px-1.5 py-0.2 font-mono text-[10px] text-white tabular-nums">
                    {badgeLabel}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Notification Feed */}
          <div className="max-h-[340px] divide-y divide-slate-100 overflow-y-auto">
            {!loadedOnce && items.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-slate-400">
                Loading notifications...
              </p>
            ) : visibleItems.length === 0 ? (
              <div className="px-4 py-9 text-center">
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <Bell size={18} />
                </span>
                <p className="mt-2.5 text-xs font-bold text-slate-800">
                  {tab === "unread"
                    ? "No unread notifications"
                    : "No notifications yet"}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Updates on bookings, laundry stages, and messages appear here.
                </p>
              </div>
            ) : (
              visibleItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (!item.isRead) markOneRead(item.id);
                  }}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition ${
                    item.isRead
                      ? "bg-white hover:bg-slate-50"
                      : "bg-blue-50/40 hover:bg-blue-50/80"
                  }`}
                >
                  {/* Left Unread Dot Indicator (Uber / Airbnb pattern) */}
                  <span
                    className={`mt-3.5 h-2 w-2 shrink-0 rounded-full ${
                      item.isRead ? "bg-transparent" : "bg-blue-600"
                    }`}
                    aria-hidden="true"
                  />

                  <CategoryIcon type={item.type} />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-xs leading-snug ${
                          item.isRead
                            ? "font-semibold text-slate-800"
                            : "font-extrabold text-slate-950"
                        }`}
                      >
                        {item.title}
                      </p>
                      <span className="shrink-0 text-[10px] font-medium text-slate-400">
                        {formatNotificationTimeAgo(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                      {item.message}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Footer Link */}
          <Link
            href="/account/notifications"
            onClick={() => setOpen(false)}
            className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-4 py-2.5 text-xs font-bold text-[#031c43] transition hover:bg-slate-100"
          >
            <span>Open Notification Center</span>
            <ChevronRight size={14} />
          </Link>
        </div>
      )}
    </div>
  );
}
