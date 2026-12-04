"use client";

import React, { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { DomesticSupportDetails } from "@/lib/booking-types";

interface DomesticSupportQuestionsProps {
  serviceName?: string;
  data: DomesticSupportDetails;
  onChange: (updates: Partial<DomesticSupportDetails>) => void;
}

const SCHEDULES = [
  { id: "morning", label: "Morning", sub: "8:00 AM – 12:00 PM" },
  { id: "afternoon", label: "Afternoon", sub: "12:00 PM – 4:00 PM" },
  { id: "full_day", label: "Full Day", sub: "8:00 AM – 5:00 PM" },
  { id: "flexible", label: "Flexible", sub: "Custom hours" },
] as const;

const FREQUENCIES = [
  { id: "one_off", label: "One-Off" },
  { id: "daily", label: "Daily (Mon–Fri)" },
  { id: "weekly_recurring", label: "Part-Time (2–3 days/wk)" },
  { id: "live_in", label: "Live-In" },
] as const;

export default function DomesticSupportQuestions({
  serviceName,
  data,
  onChange,
}: DomesticSupportQuestionsProps) {
  const [showExtras, setShowExtras] = useState(() =>
    Boolean(
      data.estimatedHours !== undefined ||
        (data.frequency && data.frequency !== "one_off")
    )
  );

  // Infer internal supportType from serviceName if not yet set
  useEffect(() => {
    if (!data.supportType && serviceName) {
      const lower = serviceName.toLowerCase();
      if (lower.includes("cook") || lower.includes("meal")) {
        onChange({ supportType: "meal_prep_cooking" });
      } else {
        onChange({ supportType: "general_housekeeping" });
      }
    }
  }, [serviceName, data.supportType, onChange]);

  return (
    <div className="space-y-5">
      {/* 1. Preferred Shift */}
      <div>
        <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
          Preferred Working Shift
        </label>
        <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {SCHEDULES.map((s) => {
            const isSelected = data.schedulePreference === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onChange({ schedulePreference: s.id })}
                aria-pressed={isSelected}
                className={`rounded-xl border-2 px-3 py-2.5 text-left transition ${
                  isSelected
                    ? "border-[#031c43] bg-blue-50/70 shadow-xs ring-2 ring-[#031c43]/10"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <p className="text-xs font-extrabold text-slate-900">{s.label}</p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">{s.sub}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Brief household notes */}
      <div>
        <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
          Main Duties or Household Notes{" "}
          <span className="text-xs font-normal text-slate-500">(Optional)</span>
        </label>
        <textarea
          rows={3}
          value={data.specificRequirements || ""}
          onChange={(e) => onChange({ specificRequirements: e.target.value })}
          placeholder="e.g. Daily cooking for a family of 4, general kitchen tidying, or elderly care assistance..."
          className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
        />
      </div>

      {/* Optional Arrangement & Custom Hours */}
      <div className="border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => setShowExtras((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800 hover:text-blue-950"
        >
          {showExtras ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          <span>
            {showExtras
              ? "Hide arrangement options"
              : "Specify ongoing arrangement or exact daily hours (Optional)"}
          </span>
        </button>

        {showExtras && (
          <div className="mt-4 space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Arrangement Type
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {FREQUENCIES.map((f) => {
                  const active = data.frequency === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onChange({ frequency: f.id })}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                        active
                          ? "border-[#031c43] bg-[#031c43] text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Custom Hours per Visit
              </label>
              <input
                type="number"
                min={1}
                max={24}
                value={data.estimatedHours ?? ""}
                onChange={(e) =>
                  onChange({
                    estimatedHours: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                placeholder="e.g. 5 hours"
                className="mt-2 block w-40 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
