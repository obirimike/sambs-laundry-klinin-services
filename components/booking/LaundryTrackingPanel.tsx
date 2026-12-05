"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Circle,
  LoaderCircle,
  PackageCheck,
  Plus,
  Save,
  Tag,
  Trash2,
  Truck,
} from "lucide-react";
import {
  LAUNDRY_STAGES,
  getLaundryStageIndex,
  getLaundryStageMeta,
  type LaundryChecklistItem,
  type LaundryStageValue,
  type LaundryTrackingData,
} from "@/lib/laundry-logistics";

const QUICK_GARMENT_PRESETS = [
  "Shirts / Tops",
  "Trousers / Jeans",
  "Dresses / Gowns",
  "Suits / Blazers",
  "Bed Sheets",
  "Towels",
  "Duvet / Blanket",
];

type Props = {
  bookingId: string;
  bookingNumber: string;
  initialData: LaundryTrackingData;
  canEdit: boolean;
  isCancelled?: boolean;
};

export default function LaundryTrackingPanel({
  bookingId,
  bookingNumber,
  initialData,
  canEdit,
  isCancelled = false,
}: Props) {
  const router = useRouter();
  const [stage, setStage] = useState<LaundryStageValue>(
    initialData.laundryStage ?? "AWAITING_PICKUP"
  );
  const [bagCount, setBagCount] = useState<string>(
    initialData.laundryBagCount !== null && initialData.laundryBagCount !== undefined
      ? String(initialData.laundryBagCount)
      : ""
  );
  const [tagCodes, setTagCodes] = useState<string>(
    initialData.laundryTagCodes ?? ""
  );
  const [items, setItems] = useState<LaundryChecklistItem[]>(
    initialData.laundryItems ?? []
  );
  const [history, setHistory] = useState(initialData.laundryStageHistory ?? []);
  const [stageNote, setStageNote] = useState("");

  // New item form
  const [newItemName, setNewItemName] = useState("");
  const [newItemQty, setNewItemQty] = useState("1");
  const [newItemNotes, setNewItemNotes] = useState("");

  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const editable = canEdit && !isCancelled;
  const activeStageIndex = getLaundryStageIndex(stage);
  const stageMeta = getLaundryStageMeta(stage);

  const pickedUpCount = items.filter((i) => i.pickedUpVerified).length;
  const deliveredCount = items.filter((i) => i.deliveredVerified).length;

  function addItem(presetName?: string) {
    const name = (presetName ?? newItemName).trim();
    if (!name) return;
    const qty = Math.max(1, Math.min(999, Number(newItemQty) || 1));

    setItems((prev) => [
      ...prev,
      {
        id: `garment-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        quantity: qty,
        notes: newItemNotes.trim() || undefined,
        pickedUpVerified: stage !== "AWAITING_PICKUP",
        deliveredVerified: stage === "DELIVERED",
      },
    ]);

    if (!presetName) {
      setNewItemName("");
      setNewItemQty("1");
      setNewItemNotes("");
    }
  }

  function toggleItemCheck(
    itemId: string,
    field: "pickedUpVerified" | "deliveredVerified"
  ) {
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, [field]: !item[field] } : item
      )
    );
  }

  function removeItem(itemId: string) {
    setItems((prev) => prev.filter((item) => item.id !== itemId));
  }

  function markAllItems(field: "pickedUpVerified" | "deliveredVerified", value: boolean) {
    setItems((prev) => prev.map((item) => ({ ...item, [field]: value })));
  }

  async function saveTracking(nextStageOverride?: LaundryStageValue) {
    const targetStage = nextStageOverride ?? stage;
    setSaving(true);
    setStatusMessage(null);

    try {
      const parsedBagCount =
        bagCount.trim() === "" ? null : Math.max(0, Math.round(Number(bagCount)));

      const response = await fetch(`/api/bookings/${bookingId}/laundry`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          laundryStage: targetStage,
          laundryBagCount:
            parsedBagCount !== null && Number.isFinite(parsedBagCount)
              ? parsedBagCount
              : null,
          laundryTagCodes: tagCodes.trim() || null,
          laundryItems: items,
          note: stageNote.trim() || undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setStatusMessage({
          type: "error",
          text: data.message || "Unable to save laundry tracking details.",
        });
        return;
      }

      setStage(data.laundry.laundryStage);
      setItems(data.laundry.laundryItems);
      setHistory(data.laundry.laundryStageHistory);
      setStageNote("");
      setStatusMessage({
        type: "success",
        text: data.message || "Laundry tracking updated.",
      });
      window.dispatchEvent(new Event("samb:notifications-updated"));
      router.refresh();
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while saving laundry tracking details.",
      });
    } finally {
      setSaving(false);
    }
  }

  const nextStage =
    activeStageIndex >= 0 && activeStageIndex < LAUNDRY_STAGES.length - 1
      ? LAUNDRY_STAGES[activeStageIndex + 1]
      : null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
            <Truck size={20} />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Laundry Pickup, Processing &amp; Delivery Tracking
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {editable
                ? `Log bag tags, verify garment items at pickup & drop-off, and update progress for #${bookingNumber}.`
                : `Track your garments from pickup through washing, ironing, and verified return delivery.`}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${stageMeta.tone}`}
        >
          <PackageCheck size={14} />
          {stageMeta.label}
        </span>
      </div>

      {/* Stage Stepper */}
      <div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {LAUNDRY_STAGES.map((item, idx) => {
            const isCompleted = idx < activeStageIndex;
            const isCurrent = idx === activeStageIndex;

            return (
              <button
                key={item.value}
                type="button"
                disabled={!editable || saving}
                onClick={() => editable && setStage(item.value)}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                  isCurrent
                    ? "border-[#031c43] bg-blue-50/80 ring-2 ring-[#031c43]/15"
                    : isCompleted
                      ? "border-emerald-200 bg-emerald-50/60"
                      : "border-slate-200 bg-slate-50/50"
                } ${editable ? "cursor-pointer hover:border-blue-400" : "cursor-default"}`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="text-[10px] font-mono font-bold text-slate-400">
                    0{idx + 1}
                  </span>
                  {isCompleted ? (
                    <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                  ) : isCurrent ? (
                    <span className="h-2.5 w-2.5 rounded-full bg-[#031c43]" />
                  ) : (
                    <Circle size={14} className="text-slate-300 shrink-0" />
                  )}
                </div>
                <p
                  className={`mt-1.5 text-xs font-bold leading-snug ${
                    isCurrent
                      ? "text-[#031c43]"
                      : isCompleted
                        ? "text-emerald-900"
                        : "text-slate-600"
                  }`}
                >
                  {item.shortLabel}
                </p>
              </button>
            );
          })}
        </div>

        <p className="mt-2.5 text-xs text-slate-600">
          <strong className="text-slate-900">{stageMeta.label}:</strong>{" "}
          {stageMeta.description}
        </p>
      </div>

      {/* Bag Count & Tag Codes */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 mb-3">
          <Tag size={14} className="text-blue-700" />
          <span>Bag Count &amp; Tag Labels</span>
        </div>

        {editable ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Number of Bags / Baskets
              </label>
              <input
                type="number"
                min={0}
                max={500}
                value={bagCount}
                onChange={(e) => setBagCount(e.target.value)}
                placeholder="e.g. 2"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Tag / Seal Codes
              </label>
              <input
                type="text"
                maxLength={300}
                value={tagCodes}
                onChange={(e) => setTagCodes(e.target.value)}
                placeholder="e.g. BAG-101, BAG-102"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 text-sm">
            <div>
              <span className="text-xs text-slate-500 block">Bags / Baskets Logged</span>
              <span className="font-bold text-slate-900">
                {bagCount ? `${bagCount} bag(s)` : "Pending pickup count"}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Assigned Tag Codes</span>
              <span className="font-mono font-bold text-slate-900">
                {tagCodes || "To be tagged at collection"}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Garment Item Checklist */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Garment &amp; Item Checklist ({items.length})
            </h3>
            {items.length > 0 && (
              <p className="text-xs text-slate-500">
                Pickup verified: {pickedUpCount}/{items.length} · Drop-off verified:{" "}
                {deliveredCount}/{items.length}
              </p>
            )}
          </div>

          {editable && items.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => markAllItems("pickedUpVerified", true)}
                className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-800 hover:bg-sky-100"
              >
                Verify All Pickup
              </button>
              <button
                type="button"
                onClick={() => markAllItems("deliveredVerified", true)}
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
              >
                Verify All Drop-off
              </button>
            </div>
          )}
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4 text-xs text-slate-500">
            {editable
              ? "No garment items logged yet. Add items below during pickup to verify counts at drop-off."
              : "Your garment checklist will appear here once our pickup crew logs and tags your items."}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-800">
                      ×{item.quantity}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">
                      {item.name}
                    </span>
                  </div>
                  {item.notes && (
                    <p className="mt-1 text-xs text-slate-500">{item.notes}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {editable ? (
                    <>
                      <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.pickedUpVerified}
                          onChange={() => toggleItemCheck(item.id, "pickedUpVerified")}
                          className="rounded border-slate-300 text-blue-700"
                        />
                        <span>Picked Up</span>
                      </label>

                      <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.deliveredVerified}
                          onChange={() => toggleItemCheck(item.id, "deliveredVerified")}
                          className="rounded border-slate-300 text-emerald-700"
                        />
                        <span>Delivered</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  ) : (
                    <>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          item.pickedUpVerified
                            ? "bg-sky-100 text-sky-800"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {item.pickedUpVerified ? "✓ Picked Up" : "Pending Pickup"}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          item.deliveredVerified
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {item.deliveredVerified ? "✓ Delivered" : "Not Delivered"}
                      </span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Staff/Supervisor/Admin Add Item Controls */}
        {editable && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_GARMENT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => addItem(preset)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-blue-400 hover:text-blue-900"
                >
                  + {preset}
                </button>
              ))}
            </div>

            <div className="grid gap-2 sm:grid-cols-[1fr_84px_1fr_auto]">
              <input
                type="text"
                maxLength={160}
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="Garment / item name (e.g. White Linen Shirt)"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-900 focus:outline-none"
              />
              <input
                type="number"
                min={1}
                max={999}
                value={newItemQty}
                onChange={(e) => setNewItemQty(e.target.value)}
                aria-label="Quantity"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-blue-900 focus:outline-none"
              />
              <input
                type="text"
                maxLength={300}
                value={newItemNotes}
                onChange={(e) => setNewItemNotes(e.target.value)}
                placeholder="Condition / stain note (optional)"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => addItem()}
                disabled={!newItemName.trim()}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-900 disabled:opacity-40"
              >
                <Plus size={14} />
                Add
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Save & Advance Actions */}
      {editable && (
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Update Note for Customer / Audit Log (Optional)
            </label>
            <input
              type="text"
              maxLength={500}
              value={stageNote}
              onChange={(e) => setStageNote(e.target.value)}
              placeholder="e.g. 2 bags collected with tags BAG-101/102, light collar stain noted"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {statusMessage && (
            <p
              className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                statusMessage.type === "success"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-rose-50 text-rose-800 border border-rose-200"
              }`}
            >
              {statusMessage.text}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            {nextStage && (
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setStage(nextStage.value);
                  saveTracking(nextStage.value);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-800 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-900 hover:bg-blue-100 disabled:opacity-50"
              >
                <Truck size={14} />
                <span>Move to: {nextStage.shortLabel}</span>
              </button>
            )}

            <button
              type="button"
              disabled={saving}
              onClick={() => saveTracking()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#031c43] px-4 py-2 text-xs font-bold text-white hover:bg-blue-950 disabled:opacity-50"
            >
              {saving ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}
              <span>{saving ? "Saving..." : "Save Laundry Log"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Stage Timeline History */}
      {history.length > 0 && (
        <div className="border-t border-slate-100 pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Tracking Timeline
          </h3>
          <div className="mt-2.5 space-y-2">
            {[...history].reverse().map((entry, idx) => {
              const meta = getLaundryStageMeta(entry.stage);
              return (
                <div
                  key={`${entry.stage}-${entry.changedAt}-${idx}`}
                  className="flex flex-col gap-1 rounded-lg bg-slate-50 px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <span className="font-bold text-slate-900">{meta.label}</span>
                    <span className="text-slate-500"> · by {entry.actorName}</span>
                    {entry.note && (
                      <p className="mt-0.5 text-slate-600">{entry.note}</p>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                    {new Intl.DateTimeFormat("en-GH", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "Africa/Accra",
                    }).format(new Date(entry.changedAt))}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
