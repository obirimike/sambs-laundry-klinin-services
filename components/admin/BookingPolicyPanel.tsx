"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, LoaderCircle, Save, ShieldAlert } from "lucide-react";
import type { BookingPolicyDTO } from "@/lib/booking-policy-shared";

export default function BookingPolicyPanel({
  initialPolicy,
}: {
  initialPolicy: BookingPolicyDTO;
}) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [allowReschedule, setAllowReschedule] = useState(
    initialPolicy.allowCustomerReschedule
  );
  const [rescheduleCutoff, setRescheduleCutoff] = useState(
    String(initialPolicy.rescheduleCutoffHours)
  );
  const [allowCancel, setAllowCancel] = useState(
    initialPolicy.allowCustomerCancel
  );
  const [cancellationCutoff, setCancellationCutoff] = useState(
    String(initialPolicy.cancellationCutoffHours)
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/booking-policy", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          allowCustomerReschedule: allowReschedule,
          rescheduleCutoffHours: Math.max(0, Math.min(720, Number(rescheduleCutoff) || 0)),
          allowCustomerCancel: allowCancel,
          cancellationCutoffHours: Math.max(0, Math.min(720, Number(cancellationCutoff) || 0)),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.message || "Unable to update booking policy.",
        });
        return;
      }

      setFeedback({
        type: "success",
        text: data.message || "Booking policy updated.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while saving booking policy.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-6 rounded-xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-slate-50/70"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-800">
            <ShieldAlert size={18} />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">
              Customer Reschedule &amp; Cancellation Policy
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Reschedule:{" "}
              <strong className="text-slate-700">
                {allowReschedule
                  ? Number(rescheduleCutoff) > 0
                    ? `${rescheduleCutoff}h cutoff`
                    : "Anytime before start"
                  : "Disabled"}
              </strong>{" "}
              · Cancel:{" "}
              <strong className="text-slate-700">
                {allowCancel
                  ? Number(cancellationCutoff) > 0
                    ? `${cancellationCutoff}h cutoff`
                    : "Anytime before start"
                  : "Disabled"}
              </strong>
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 shrink-0">
          {expanded ? (
            <>
              <span>Hide</span>
              <ChevronUp size={14} />
            </>
          ) : (
            <>
              <span>Configure</span>
              <ChevronDown size={14} />
            </>
          )}
        </span>
      </button>

      {expanded && (
        <form
          onSubmit={handleSave}
          className="border-t border-slate-100 px-5 py-5 space-y-5"
        >
          <div className="grid gap-5 md:grid-cols-2">
            {/* Reschedule Rules */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Allow Customer Rescheduling
                  </p>
                  <p className="text-xs text-slate-500">
                    Customers can change pending/confirmed dates themselves.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={allowReschedule}
                  onChange={(e) => setAllowReschedule(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700"
                />
              </label>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Reschedule Cutoff Window (hours before start)
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={720}
                    disabled={!allowReschedule}
                    value={rescheduleCutoff}
                    onChange={(e) => setRescheduleCutoff(e.target.value)}
                    className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 disabled:bg-slate-100"
                  />
                  <span className="text-xs text-slate-500">
                    hours (0 = anytime before work starts)
                  </span>
                </div>
              </div>
            </div>

            {/* Cancellation Rules */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Allow Customer Cancellation
                  </p>
                  <p className="text-xs text-slate-500">
                    Customers can cancel pending/confirmed bookings themselves.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={allowCancel}
                  onChange={(e) => setAllowCancel(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700"
                />
              </label>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Cancellation Cutoff Window (hours before start)
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={720}
                    disabled={!allowCancel}
                    value={cancellationCutoff}
                    onChange={(e) => setCancellationCutoff(e.target.value)}
                    className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 disabled:bg-slate-100"
                  />
                  <span className="text-xs text-slate-500">
                    hours (0 = anytime before work starts)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {feedback && (
            <p
              className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                feedback.type === "success"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-rose-50 text-rose-800 border border-rose-200"
              }`}
            >
              {feedback.text}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              {initialPolicy.updatedByName
                ? `Last updated by ${initialPolicy.updatedByName}`
                : "Default 24-hour policy active"}
            </p>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#031c43] px-4 py-2 text-xs font-bold text-white hover:bg-blue-950 disabled:opacity-50"
            >
              {saving ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}
              <span>{saving ? "Saving..." : "Save Policy"}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
