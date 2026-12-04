"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { PestControlDetails } from "@/lib/booking-types";

interface PestControlQuestionsProps {
  serviceName?: string;
  data: PestControlDetails;
  onChange: (updates: Partial<PestControlDetails>) => void;
}

const COMMON_PESTS = [
  "Cockroaches",
  "Termites",
  "Bed Bugs",
  "Rodents (Mice / Rats)",
  "Mosquitoes",
  "Ants",
  "Fleas & Ticks",
  "Flies",
] as const;

const PROPERTY_SIZE_PRESETS = [
  "1–2 Rooms / Studio",
  "3–4 Bedroom Home",
  "5+ Bedroom / Estate",
  "Office / Commercial Space",
] as const;

const TREATMENT_SCOPES = [
  { id: "indoor_only", label: "Indoor Only" },
  { id: "outdoor_only", label: "Outdoor / Compound" },
  { id: "indoor_and_outdoor", label: "Indoor & Outdoor" },
] as const;

const SEVERITY_LEVELS = [
  { id: "early_preventive", label: "Preventive / Mild" },
  { id: "moderate", label: "Moderate" },
  { id: "severe_urgent", label: "Severe / Urgent" },
] as const;

const TREATMENT_HISTORY = [
  { id: "never", label: "Never Fumigated" },
  { id: "within_6_months", label: "Within 6 Months" },
  { id: "over_6_months_ago", label: "Over 6 Months Ago" },
] as const;

export default function PestControlQuestions({
  data,
  onChange,
}: PestControlQuestionsProps) {
  const [showExtras, setShowExtras] = useState(false);

  const togglePest = (pest: string) => {
    const current = data.pestType || [];
    if (current.includes(pest)) {
      onChange({ pestType: current.filter((p) => p !== pest) });
    } else {
      onChange({ pestType: [...current, pest] });
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. Target pests */}
      <div>
        <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
          Which pests need treatment?{" "}
          <span className="text-xs font-normal text-slate-500">(Select all that apply)</span>
        </label>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {COMMON_PESTS.map((pest) => {
            const checked = (data.pestType || []).includes(pest);
            return (
              <button
                key={pest}
                type="button"
                onClick={() => togglePest(pest)}
                aria-pressed={checked}
                className={`rounded-xl border-2 px-3.5 py-2 text-xs font-bold transition ${
                  checked
                    ? "border-[#031c43] bg-[#031c43] text-white shadow-2xs"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                }`}
              >
                {checked ? `✓ ${pest}` : pest}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Property Size & Treatment Area */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
            Property Size
          </label>
          <select
            value={data.estimatedSize || ""}
            onChange={(e) => onChange({ estimatedSize: e.target.value })}
            className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="">Select property size</option>
            {PROPERTY_SIZE_PRESETS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
            Areas to Treat
          </label>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {TREATMENT_SCOPES.map((scope) => {
              const isSelected = data.treatmentArea === scope.id;
              return (
                <button
                  key={scope.id}
                  type="button"
                  onClick={() => onChange({ treatmentArea: scope.id })}
                  className={`rounded-xl border-2 py-2.5 px-2 text-xs font-bold text-center transition ${
                    isSelected
                      ? "border-[#031c43] bg-blue-50/70 text-blue-950 shadow-xs"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  }`}
                >
                  {scope.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Safety Considerations: Pets / Children */}
      <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/80 p-4">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(data.hasPetsOrChildren)}
            onChange={(e) => onChange({ hasPetsOrChildren: e.target.checked })}
            className="mt-0.5 rounded border-amber-400 text-blue-900 focus:ring-blue-900"
          />
          <div>
            <p className="text-xs font-black text-amber-950">
              Infants, children, or pets live at this property
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-amber-800">
              We&apos;ll use low-toxicity / odorless formulations where required.
            </p>
          </div>
        </label>
      </div>

      {/* Optional Severity & History */}
      <div className="border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => setShowExtras((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800 hover:text-blue-950"
        >
          {showExtras ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          <span>
            {showExtras
              ? "Hide severity & treatment history"
              : "Add infestation severity or prior treatment history (Optional)"}
          </span>
        </button>

        {showExtras && (
          <div className="mt-4 space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Severity Level
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {SEVERITY_LEVELS.map((lvl) => {
                  const isSelected = data.infestationLevel === lvl.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => onChange({ infestationLevel: lvl.id })}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                        isSelected
                          ? "border-[#031c43] bg-[#031c43] text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      {lvl.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Last Fumigation
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {TREATMENT_HISTORY.map((hist) => {
                  const isSelected = data.previousTreatment === hist.id;
                  return (
                    <button
                      key={hist.id}
                      type="button"
                      onClick={() => onChange({ previousTreatment: hist.id })}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                        isSelected
                          ? "border-[#031c43] bg-[#031c43] text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      {hist.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
