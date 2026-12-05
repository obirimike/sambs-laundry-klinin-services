"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LoaderCircle, MessageSquare, RefreshCw, Send } from "lucide-react";

export type BookingMessageDTO = {
  id: string;
  bookingId: string;
  senderId: string;
  senderRole: string;
  senderName: string;
  body: string;
  createdAt: string;
};

type Props = {
  bookingId: string;
  bookingNumber: string;
  currentUserId: string;
  currentUserRole: string;
  initialMessages?: BookingMessageDTO[];
};

const ROLE_BADGE: Record<string, { label: string; tone: string }> = {
  ADMIN: {
    label: "Admin",
    tone: "bg-blue-100 text-blue-900 border-blue-200",
  },
  SUPERVISOR: {
    label: "Supervisor",
    tone: "bg-indigo-100 text-indigo-900 border-indigo-200",
  },
  CUSTOMER: {
    label: "Customer",
    tone: "bg-emerald-100 text-emerald-900 border-emerald-200",
  },
};

function formatMessageTime(iso: string) {
  return new Intl.DateTimeFormat("en-GH", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Accra",
  }).format(new Date(iso));
}

export default function BookingMessageThread({
  bookingId,
  bookingNumber,
  currentUserId,
  initialMessages = [],
}: Props) {
  const [messages, setMessages] = useState<BookingMessageDTO[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadMessages = useCallback(
    async (silent = true) => {
      if (!silent) setRefreshing(true);
      try {
        const res = await fetch(`/api/bookings/${bookingId}/messages`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
      } catch {
        // ignore transient polling failures
      } finally {
        if (!silent) setRefreshing(false);
      }
    },
    [bookingId]
  );

  // Poll every 12 seconds and on window focus for near-real-time chat
  useEffect(() => {
    const timer = window.setInterval(() => {
      loadMessages(true);
    }, 12_000);

    const onFocus = () => loadMessages(true);
    window.addEventListener("focus", onFocus);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [loadMessages]);

  async function handleSend(e?: React.FormEvent) {
    e?.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError(null);

    try {
      const res = await fetch(`/api/bookings/${bookingId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: trimmed }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Unable to send message.");
        return;
      }

      if (data.message) {
        setMessages((prev) => [...prev, data.message]);
        setDraft("");
        window.dispatchEvent(new Event("samb:notifications-updated"));
        window.setTimeout(() => {
          bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }, 50);
      }
    } catch {
      setError("Network error while sending message.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-800">
            <MessageSquare size={20} />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Booking Messages
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Direct, auditable conversation for #{bookingNumber} between Customer,
              Lead Supervisor, and Admin. Share gate codes, directions, or updates.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadMessages(false)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Messages Feed */}
      <div className="max-h-96 space-y-3 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 sm:p-4">
        {messages.length === 0 ? (
          <div className="py-8 text-center">
            <MessageSquare size={26} className="mx-auto text-slate-300" />
            <p className="mt-2 text-xs font-semibold text-slate-600">
              No messages yet on this booking
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Start a conversation below to coordinate access details or schedule updates.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isSelf = msg.senderId === currentUserId;
            const roleInfo = ROLE_BADGE[msg.senderRole] ?? {
              label: msg.senderRole,
              tone: "bg-slate-100 text-slate-700 border-slate-200",
            };

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isSelf ? "items-end" : "items-start"}`}
              >
                <div className="mb-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <span className="font-semibold text-slate-700">
                    {isSelf ? "You" : msg.senderName}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.2 text-[10px] font-bold ${roleInfo.tone}`}
                  >
                    {roleInfo.label}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {formatMessageTime(msg.createdAt)}
                  </span>
                </div>

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-2xs ${
                    isSelf
                      ? "bg-[#031c43] text-white rounded-tr-sm"
                      : "bg-white border border-slate-200 text-slate-800 rounded-tl-sm"
                  }`}
                >
                  {msg.body}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
          {error}
        </p>
      )}

      {/* Composer */}
      <form onSubmit={handleSend} className="space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <textarea
            rows={2}
            maxLength={2000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Write a message (e.g. gate code, arrival note, or reschedule inquiry)..."
            className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />

          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#031c43] px-5 text-xs font-bold text-white transition hover:bg-blue-950 disabled:opacity-40"
          >
            {sending ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : (
              <Send size={15} />
            )}
            <span>{sending ? "Sending..." : "Send"}</span>
          </button>
        </div>
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>Press Enter to send · Shift+Enter for new line</span>
          <span>{draft.length}/2000</span>
        </div>
      </form>
    </section>
  );
}
