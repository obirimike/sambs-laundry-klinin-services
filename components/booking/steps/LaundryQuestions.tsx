"use client";

import React, { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { LaundryDetails } from "@/lib/booking-types";

interface LaundryQuestionsProps {
  serviceName?: string;
  data: LaundryDetails;
  onChange: (updates: Partial<LaundryDetails>) => void;
}

const SERVICE_TYPES = [
  { id: "wash_and_fold", label: "Wash & Fold" },
  { id: "wash_and_iron", label: "Wash & Iron" },
  { id: "ironing_only", label: "Ironing Only" },
  { id: "dry_cleaning", label: "Dry Cleaning" },
  { id: "other", label: "Custom / Mixed" },
] as const;

const QUANTITIES = [
  { id: "1_to_2_bags", label: "1–2 Bags", sub: "~5–10 kg" },
  { id: "3_to_5_bags", label: "3–5 Bags", sub: "~15–25 kg" },
  { id: "large_bulk", label: "Bulk Load", sub: "25 kg+" },
  { id: "not_sure", label: "Not Sure", sub: "Weigh at pickup" },
] as const;

const ITEM_OPTIONS = [
  "Everyday clothing",
  "Bed linens & sheets",
  "Towels & bath mats",
  "Blankets & duvets",
  "Curtains & drapes",
  "Delicates (silk, wool, suits)",
] as const;

const COLLECTION_OPTIONS = [
  {
    id: "pickup_and_delivery",
    title: "Pickup & Delivery",
    desc: "We collect from your address and deliver back clean",
  },
  {
    id: "drop_off_at_hub",
    title: "Drop-off at SAMB's Hub",
    desc: "You drop off and pick up at our facility",
  },
] as const;

export default function LaundryQuestions({
  serviceName,
  data,
  onChange,
}: LaundryQuestionsProps) {
  const [showExtras, setShowExtras] = useState(() =>
    Boolean((data.itemTypes && data.itemTypes.length > 0) || data.fabricOrStainNotes)
  );

  // Align laundry treatment type with the selected package when obvious
  useEffect(() => {
    if (!serviceName) return;
    const lower = serviceName.toLowerCase();
    let inferred: LaundryDetails["laundryServiceType"] | undefined;
    if (lower.includes("dry clean")) inferred = "dry_cleaning";
    else if (lower.includes("ironing only") || lower.includes("pressing")) inferred = "ironing_only";
    else if (lower.includes("wash") && lower.includes("iron")) inferred = "wash_and_iron";
    else if (lower.includes("wash") && lower.includes("fold")) inferred = "wash_and_fold";

    if (inferred && !data.laundryServiceType) {
      onChange({ laundryServiceType: inferred });
    }
  }, [serviceName, data.laundryServiceType, onChange]);

  const toggleItem = (item: string) => {
    const current = data.itemTypes || [];
    if (current.includes(item)) {
      onChange({ itemTypes: current.filter((i) => i !== item) });
    } else {
      onChange({ itemTypes: [...current, item] });
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. Estimated Load */}
      <div>
        <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
          Estimated Load Size
        </label>
        <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {QUANTITIES.map((q) => {
            const isSelected = data.quantityEstimated === q.id;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => onChange({ quantityEstimated: q.id })}
                aria-pressed={isSelected}
                className={`rounded-xl border-2 px-3 py-2.5 text-left transition ${
                  isSelected
                    ? "border-[#031c43] bg-blue-50/70 shadow-xs ring-2 ring-[#031c43]/10"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <p className="text-xs font-extrabold text-slate-900">{q.label}</p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">{q.sub}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Collection / Delivery preference */}
      <div>
        <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
          Pickup or Drop-off
        </label>
        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
          {COLLECTION_OPTIONS.map((opt) => {
            const isSelected = data.collectionPreference === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ collectionPreference: opt.id })}
                aria-pressed={isSelected}
                className={`rounded-xl border-2 p-3.5 text-left transition ${
                  isSelected
                    ? "border-[#031c43] bg-blue-50/70 shadow-xs ring-2 ring-[#031c43]/10"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <p className="text-sm font-bold text-slate-900">{opt.title}</p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional Extras Toggle */}
      <div className="border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => setShowExtras((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800 hover:text-blue-950"
        >
          {showExtras ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          <span>
            {showExtras
              ? "Hide garment & stain options"
              : "Add treatment preference, item types, or stain notes (Optional)"}
          </span>
        </button>

        {showExtras && (
          <div className="mt-4 space-y-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            {/* Care & Pressing Mode */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Care Preference
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {SERVICE_TYPES.map((type) => {
                  const isSelected = data.laundryServiceType === type.id;
                  return (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => onChange({ laundryServiceType: type.id })}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                        isSelected
                          ? "border-[#031c43] bg-[#031c43] text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      {type.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Item Types */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Items Included
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {ITEM_OPTIONS.map((item) => {
                  const checked = (data.itemTypes || []).includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleItem(item)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        checked
                          ? "border-[#031c43] bg-blue-100 text-blue-950"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {checked ? `✓ ${item}` : item}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Stain Notes */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Stain or Fabric Care Notes
              </label>
              <textarea
                rows={2}
                value={data.fabricOrStainNotes || ""}
                onChange={(e) => onChange({ fabricOrStainNotes: e.target.value })}
                placeholder="e.g. Oil stain on white shirt, delicate silk requires cold wash..."
                className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
