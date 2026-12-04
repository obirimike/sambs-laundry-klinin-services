"use client";

import React, { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  CleaningDetails,
  getCleaningPackageKind,
} from "@/lib/booking-types";

interface CleaningQuestionsProps {
  serviceSlug?: string;
  serviceName?: string;
  data: CleaningDetails;
  onChange: (updates: Partial<CleaningDetails>) => void;
}

const PROPERTY_TYPES = [
  "Residential Apartment / Flat",
  "Self-contained House / Villa",
  "Office / Commercial Suite",
  "Retail Store / Showroom",
  "Event Venue / Hall",
  "Warehouse / Compound",
  "Other",
] as const;

const COMMERCIAL_PROPERTIES = new Set([
  "Office / Commercial Suite",
  "Retail Store / Showroom",
  "Event Venue / Hall",
  "Warehouse / Compound",
]);

const ROOM_PRESETS = [1, 2, 3, 4, 5] as const;

const SIZE_OPTIONS = [
  "Compact (Under 70 sqm)",
  "Medium (70 – 150 sqm)",
  "Large (150 – 300 sqm)",
  "Extensive (300+ sqm)",
] as const;

const FOCUS_AREA_OPTIONS = [
  "Kitchen & oven",
  "Bathrooms & tiles",
  "Windows & glass",
  "Sofas & mattresses",
  "Balcony / patio",
  "Fridge & microwave",
  "Wardrobes & cupboards",
] as const;

const CARPET_SCOPES = [
  { id: "1–2 Rugs / Carpets", sub: "Standard home rugs" },
  { id: "3–5 Carpets", sub: "Multiple rooms" },
  { id: "Wall-to-Wall Room(s)", sub: "Fitted carpet" },
  { id: "Large / Office Floor", sub: "Commercial area" },
] as const;

const UPHOLSTERY_ITEMS = [
  "Sofa / L-Shaped Couch",
  "Armchairs",
  "Dining Chairs",
  "Mattresses",
  "Car Interior Seats",
  "Office Chairs",
] as const;

const UPHOLSTERY_COUNTS = ["1–2 pieces", "3–5 pieces", "6+ pieces"] as const;

const VENUE_TYPES = [
  "Indoor Event Hall",
  "Outdoor / Tent / Compound",
  "Home / Garden Party",
  "Corporate / Conference Venue",
] as const;

const GUEST_CAPACITIES = [
  "Under 50 guests",
  "50 – 150 guests",
  "150 – 300 guests",
  "300+ guests",
] as const;

function inferCleaningType(
  slug?: string,
  name?: string
): CleaningDetails["cleaningType"] {
  const lower = `${slug || ""} ${name || ""}`.toLowerCase();
  if (lower.includes("carpet") || lower.includes("rug")) return "carpet";
  if (lower.includes("upholstery") || lower.includes("sofa")) return "upholstery";
  if (lower.includes("pre-event") || lower.includes("pre event")) return "pre_event";
  if (lower.includes("post-event") || lower.includes("post event")) return "post_event";
  if (lower.includes("disinfection") || lower.includes("sanitization")) return "disinfection";
  if (lower.includes("deep")) return "deep_clean";
  if (lower.includes("post-construction")) return "post_construction";
  if (lower.includes("move-in") || lower.includes("move-out")) return "move_in_out";
  if (lower.includes("office") || lower.includes("commercial")) return "office_commercial";
  return "standard";
}

export default function CleaningQuestions({
  serviceSlug,
  serviceName,
  data,
  onChange,
}: CleaningQuestionsProps) {
  const packageKind = getCleaningPackageKind(serviceSlug, serviceName);
  const isCommercial = COMMERCIAL_PROPERTIES.has(data.propertyType || "");

  const [showExtras, setShowExtras] = useState(() => {
    if (packageKind === "space") {
      return Boolean(
        (data.focusAreas && data.focusAreas.length > 0) ||
          (data.frequency && data.frequency !== "one_time") ||
          (data.estimatedSize && !isCommercial)
      );
    }
    return Boolean(data.cleaningNotes);
  });

  // Sync internal cleaningType whenever the selected cleaning package changes
  useEffect(() => {
    const inferred = inferCleaningType(serviceSlug, serviceName);
    if (inferred && data.cleaningType !== inferred) {
      onChange({ cleaningType: inferred });
    }
  }, [serviceSlug, serviceName, data.cleaningType, onChange]);

  const toggleFocusArea = (area: string) => {
    const current = data.focusAreas || [];
    if (current.includes(area)) {
      onChange({ focusAreas: current.filter((a) => a !== area) });
    } else {
      onChange({ focusAreas: [...current, area] });
    }
  };

  const toggleUpholsteryItem = (item: string) => {
    const current = data.upholsteryItems || [];
    if (current.includes(item)) {
      onChange({ upholsteryItems: current.filter((i) => i !== item) });
    } else {
      onChange({ upholsteryItems: [...current, item] });
    }
  };

  // 1. CARPET CLEANING FLOW
  if (packageKind === "carpet") {
    return (
      <div className="space-y-5">
        <div>
          <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
            How many carpets or rugs?
          </label>
          <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {CARPET_SCOPES.map((scope) => {
              const active = data.carpetScope === scope.id;
              return (
                <button
                  key={scope.id}
                  type="button"
                  onClick={() => onChange({ carpetScope: scope.id })}
                  aria-pressed={active}
                  className={`rounded-xl border-2 px-3 py-2.5 text-left transition ${
                    active
                      ? "border-[#031c43] bg-blue-50/70 shadow-xs ring-2 ring-[#031c43]/10"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <p className="text-xs font-extrabold text-slate-900">{scope.id}</p>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                    {scope.sub}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => setShowExtras((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800 hover:text-blue-950"
          >
            {showExtras ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            <span>
              {showExtras
                ? "Hide stain or material notes"
                : "Add stain, odor, or carpet material notes (Optional)"}
            </span>
          </button>

          {showExtras && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Carpet Condition / Stain Notes
              </label>
              <textarea
                rows={2}
                value={data.cleaningNotes || ""}
                onChange={(e) => onChange({ cleaningNotes: e.target.value })}
                placeholder="e.g. Heavy dust/mud stains, pet odor removal, shaggy wool rug..."
                className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. UPHOLSTERY CLEANING FLOW
  if (packageKind === "upholstery") {
    return (
      <div className="space-y-5">
        <div>
          <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
            Which furniture or fabric items need cleaning?{" "}
            <span className="text-xs font-normal text-slate-500">(Select all that apply)</span>
          </label>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {UPHOLSTERY_ITEMS.map((item) => {
              const checked = (data.upholsteryItems || []).includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleUpholsteryItem(item)}
                  aria-pressed={checked}
                  className={`rounded-xl border-2 px-3.5 py-2 text-xs font-bold transition ${
                    checked
                      ? "border-[#031c43] bg-[#031c43] text-white shadow-2xs"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  }`}
                >
                  {checked ? `✓ ${item}` : item}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
            Approximate Number of Pieces / Seats
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {UPHOLSTERY_COUNTS.map((count) => {
              const active = data.upholsteryCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => onChange({ upholsteryCount: count })}
                  className={`rounded-xl border-2 px-4 py-2.5 text-xs font-bold transition ${
                    active
                      ? "border-[#031c43] bg-blue-50/70 text-blue-950"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  }`}
                >
                  {count}
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => setShowExtras((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800 hover:text-blue-950"
          >
            {showExtras ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            <span>
              {showExtras
                ? "Hide fabric & stain notes"
                : "Add fabric type or stain notes (Optional)"}
            </span>
          </button>

          {showExtras && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Material / Stain Notes
              </label>
              <textarea
                rows={2}
                value={data.cleaningNotes || ""}
                onChange={(e) => onChange({ cleaningNotes: e.target.value })}
                placeholder="e.g. Cream fabric 3-seater + 2 armchairs, food spill on mattress..."
                className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  // 3. PRE-EVENT / POST-EVENT CLEANING FLOW
  if (packageKind === "event") {
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
              Event Venue Type
            </label>
            <select
              value={data.venueType || ""}
              onChange={(e) => onChange({ venueType: e.target.value })}
              className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Select venue type</option>
              {VENUE_TYPES.map((vt) => (
                <option key={vt} value={vt}>
                  {vt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
              Expected Crowd / Scale
            </label>
            <select
              value={data.guestCapacity || ""}
              onChange={(e) => onChange({ guestCapacity: e.target.value })}
              className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Select expected guests</option>
              {GUEST_CAPACITIES.map((cap) => (
                <option key={cap} value={cap}>
                  {cap}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => setShowExtras((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800 hover:text-blue-950"
          >
            {showExtras ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            <span>
              {showExtras
                ? "Hide venue & cleanup notes"
                : "Add restroom, waste, or staging notes (Optional)"}
            </span>
          </button>

          {showExtras && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Event Cleanup Notes
              </label>
              <textarea
                rows={2}
                value={data.cleaningNotes || ""}
                onChange={(e) => onChange({ cleaningNotes: e.target.value })}
                placeholder="e.g. Heavy trash clearing after wedding reception, restroom restocking, overnight turnaround..."
                className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. STANDARD / DEEP / POST-CONSTRUCTION / MOVE-IN-OUT / DISINFECTION FLOW
  return (
    <div className="space-y-5">
      {/* Property Type & Number of Rooms */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
            Property Type
          </label>
          <select
            value={data.propertyType || ""}
            onChange={(e) => onChange({ propertyType: e.target.value })}
            className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="">Select property type</option>
            {PROPERTY_TYPES.map((pt) => (
              <option key={pt} value={pt}>
                {pt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
            Number of Rooms / Spaces
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {ROOM_PRESETS.map((num) => {
              const active = data.numberOfRooms === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => onChange({ numberOfRooms: num })}
                  className={`h-11 min-w-[44px] rounded-xl border-2 px-3 text-sm font-bold transition ${
                    active
                      ? "border-[#031c43] bg-[#031c43] text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  }`}
                >
                  {num}
                </button>
              );
            })}
            <input
              type="number"
              min={1}
              max={200}
              value={data.numberOfRooms ?? ""}
              onChange={(e) =>
                onChange({
                  numberOfRooms: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              placeholder="Other"
              aria-label="Custom number of rooms"
              className="h-11 w-20 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>
      </div>

      {/* Show Floor Size directly only when Commercial / Venue is selected */}
      {isCommercial && (
        <div>
          <label className="block text-xs font-black uppercase tracking-wider text-slate-800">
            Approximate Floor Size{" "}
            <span className="text-xs font-normal text-slate-500">(Optional)</span>
          </label>
          <select
            value={data.estimatedSize || ""}
            onChange={(e) => onChange({ estimatedSize: e.target.value })}
            className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="">Select approximate area</option>
            {SIZE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      )}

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
              ? "Hide optional focus areas & preferences"
              : "Add priority focus areas or recurring preference (Optional)"}
          </span>
        </button>

        {showExtras && (
          <div className="mt-4 space-y-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            {/* Focus Areas */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Priority Focus Areas
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {FOCUS_AREA_OPTIONS.map((area) => {
                  const checked = (data.focusAreas || []).includes(area);
                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() => toggleFocusArea(area)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        checked
                          ? "border-[#031c43] bg-blue-100 text-blue-950"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {checked ? `✓ ${area}` : area}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Floor Size for residential */}
            {!isCommercial && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Approximate Floor Size
                </label>
                <select
                  value={data.estimatedSize || ""}
                  onChange={(e) => onChange({ estimatedSize: e.target.value })}
                  className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">Not sure / Skip</option>
                  {SIZE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Simple recurring interest */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Recurring Plan Interest
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {(
                  [
                    { id: "one_time", label: "One-off" },
                    { id: "weekly", label: "Weekly" },
                    { id: "bi_weekly", label: "Every 2 weeks" },
                    { id: "monthly", label: "Monthly" },
                  ] as const
                ).map((f) => {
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
          </div>
        )}
      </div>
    </div>
  );
}
