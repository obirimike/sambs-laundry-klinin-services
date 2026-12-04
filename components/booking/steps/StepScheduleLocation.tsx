"use client";

import React, { useState } from "react";
import { Calendar, CalendarRange, MapPin, ArrowLeft, ArrowRight } from "lucide-react";
import { ServiceCategory } from "@/types/service";
import {
  addDaysToDateString,
  formatBookingDateRange,
  getBookingDurationDays,
} from "@/lib/booking-schedule";

type DurationPreset = "single" | "2_days" | "3_days" | "1_week" | "custom";

const DURATION_OPTIONS: Array<{
  id: DurationPreset;
  label: string;
  daysOffset: number | null;
}> = [
  { id: "single", label: "Single Day", daysOffset: 0 },
  { id: "2_days", label: "2 Days", daysOffset: 1 },
  { id: "3_days", label: "3 Days", daysOffset: 2 },
  { id: "1_week", label: "1 Week (7 Days)", daysOffset: 6 },
  { id: "custom", label: "Custom Dates", daysOffset: null },
];

interface StepScheduleLocationProps {
  category?: ServiceCategory;
  preferredDate: string;
  preferredEndDate: string;
  preferredTime: string;
  address: string;
  specialInstructions: string;
  onChangeDate: (val: string) => void;
  onChangeEndDate: (val: string) => void;
  onChangeTime: (val: string) => void;
  onChangeAddress: (val: string) => void;
  onChangeSpecialInstructions: (val: string) => void;
  onNext: () => void;
  onBack: () => void;
  minimumDate: string;
}

function inferInitialPreset(startDate: string, endDate: string): DurationPreset {
  if (!startDate || !endDate || endDate <= startDate) return "single";
  const days = getBookingDurationDays(startDate, endDate);
  if (days === 2) return "2_days";
  if (days === 3) return "3_days";
  if (days === 7) return "1_week";
  return "custom";
}

export default function StepScheduleLocation({
  category,
  preferredDate,
  preferredEndDate,
  preferredTime,
  address,
  specialInstructions,
  onChangeDate,
  onChangeEndDate,
  onChangeTime,
  onChangeAddress,
  onChangeSpecialInstructions,
  onNext,
  onBack,
  minimumDate,
}: StepScheduleLocationProps) {
  const [durationPreset, setDurationPreset] = useState<DurationPreset>(() =>
    inferInitialPreset(preferredDate, preferredEndDate)
  );

  const isMultiDay = durationPreset !== "single";
  const maxEndDate = preferredDate
    ? addDaysToDateString(preferredDate, 364)
    : undefined;

  const handleSelectPreset = (preset: DurationPreset) => {
    setDurationPreset(preset);
    if (preset === "single") {
      onChangeEndDate("");
      return;
    }

    const option = DURATION_OPTIONS.find((item) => item.id === preset);
    if (preferredDate && option?.daysOffset !== null && option?.daysOffset !== undefined) {
      onChangeEndDate(addDaysToDateString(preferredDate, option.daysOffset));
    } else if (preferredDate && (!preferredEndDate || preferredEndDate < preferredDate)) {
      onChangeEndDate(addDaysToDateString(preferredDate, 1));
    }
  };

  const handleStartDateChange = (nextStart: string) => {
    onChangeDate(nextStart);
    if (!nextStart) {
      if (durationPreset !== "custom") onChangeEndDate("");
      return;
    }

    if (durationPreset === "single") {
      onChangeEndDate("");
      return;
    }

    const option = DURATION_OPTIONS.find((item) => item.id === durationPreset);
    if (option?.daysOffset !== null && option?.daysOffset !== undefined) {
      onChangeEndDate(addDaysToDateString(nextStart, option.daysOffset));
    } else if (!preferredEndDate || preferredEndDate < nextStart) {
      onChangeEndDate(addDaysToDateString(nextStart, 1));
    }
  };

  const handleEndDateChange = (nextEnd: string) => {
    onChangeEndDate(nextEnd);
    if (preferredDate && nextEnd) {
      const days = getBookingDurationDays(preferredDate, nextEnd);
      if (days === 2) setDurationPreset("2_days");
      else if (days === 3) setDurationPreset("3_days");
      else if (days === 7) setDurationPreset("1_week");
      else setDurationPreset("custom");
    } else {
      setDurationPreset("custom");
    }
  };

  const endDateInvalid =
    isMultiDay &&
    Boolean(preferredDate) &&
    (!preferredEndDate || preferredEndDate < preferredDate);

  const durationDays =
    preferredDate && isMultiDay && preferredEndDate && preferredEndDate >= preferredDate
      ? getBookingDurationDays(preferredDate, preferredEndDate)
      : 1;

  const isFormValid =
    preferredDate.trim().length > 0 &&
    preferredTime.trim().length > 0 &&
    address.trim().length >= 5 &&
    (!isMultiDay || (preferredEndDate.trim().length > 0 && preferredEndDate >= preferredDate));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Step 3: Schedule &amp; Service Location</h2>
        <p className="mt-1 text-sm text-slate-500">
          Choose your preferred start date, duration (single day or multi-day range), time, and service location.
        </p>
      </div>

      {/* Date, Duration & Time Grid */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-5 overflow-hidden">
        <div className="flex items-center justify-between gap-2 text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Calendar size={18} className="text-blue-700 shrink-0" />
            <span>Preferred Service Schedule</span>
          </div>
          {preferredDate && (
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-800">
              {durationDays} {durationDays === 1 ? "Day" : "Days"}
            </span>
          )}
        </div>

        {/* Duration Selector */}
        <div>
          <span className="block text-xs font-bold uppercase tracking-wider text-slate-700">
            Service Duration
          </span>
          <p className="mt-0.5 text-xs text-slate-500">
            {category === "LAUNDRY"
              ? "Choose your pickup/drop-off date and desired return date, or pick Single Day."
              : "Book for a single day or span across multiple days (e.g. 2 days, 3 days, a week, or custom dates)."}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {DURATION_OPTIONS.map((option) => {
              const active = durationPreset === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleSelectPreset(option.id)}
                  aria-pressed={active}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? "border-[#031c43] bg-[#031c43] text-white shadow-xs"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50/60"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className={`grid grid-cols-1 gap-4 ${isMultiDay ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
          <div className="w-full min-w-0">
            <label
              htmlFor="preferredDate"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              {isMultiDay ? "Start Date" : "Preferred Date"}{" "}
              <span className="text-rose-500">*</span>
            </label>
            <input
              id="preferredDate"
              type="date"
              required
              min={minimumDate}
              value={preferredDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
              className="mt-2 block w-full max-w-full min-w-0 box-border rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 sm:px-4 py-3 text-sm text-slate-900 transition focus:bg-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {isMultiDay && (
            <div className="w-full min-w-0">
              <label
                htmlFor="preferredEndDate"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700"
              >
                End Date <span className="text-rose-500">*</span>
              </label>
              <input
                id="preferredEndDate"
                type="date"
                required
                min={preferredDate || minimumDate}
                max={maxEndDate}
                value={preferredEndDate}
                onChange={(e) => handleEndDateChange(e.target.value)}
                className={`mt-2 block w-full max-w-full min-w-0 box-border rounded-xl border bg-slate-50/50 px-3.5 sm:px-4 py-3 text-sm text-slate-900 transition focus:bg-white focus:outline-none focus:ring-2 ${
                  endDateInvalid
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                    : "border-slate-200 focus:border-blue-500 focus:ring-blue-100"
                }`}
              />
            </div>
          )}

          <div className="w-full min-w-0">
            <label
              htmlFor="preferredTime"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              {isMultiDay ? "Daily Start Time" : "Preferred Time"}{" "}
              <span className="text-rose-500">*</span>
            </label>
            <input
              id="preferredTime"
              type="time"
              required
              value={preferredTime}
              onChange={(e) => onChangeTime(e.target.value)}
              className="mt-2 block w-full max-w-full min-w-0 box-border rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 sm:px-4 py-3 text-sm text-slate-900 transition focus:bg-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        {/* Live Schedule Summary */}
        {preferredDate && (!isMultiDay || (preferredEndDate && preferredEndDate >= preferredDate)) && (
          <div className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-950">
            <CalendarRange size={16} className="mt-0.5 shrink-0 text-blue-700" />
            <div>
              <span className="font-bold">Selected schedule: </span>
              <span>
                {formatBookingDateRange(
                  preferredDate,
                  isMultiDay ? preferredEndDate : null,
                  { style: "weekday", includeDuration: true }
                )}
              </span>
              {preferredTime && <span> · Starting at {preferredTime}</span>}
            </div>
          </div>
        )}

        {endDateInvalid && (
          <p className="text-xs font-semibold text-rose-600">
            Please select an end date on or after your start date.
          </p>
        )}

        <p className="text-xs text-slate-500">
          Note: This is your desired service window. Our operations desk will confirm exact crew availability and pricing upon reviewing your request.
        </p>
      </div>

      {/* Location / Address */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4 overflow-hidden">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
          <MapPin size={18} className="text-blue-700 shrink-0" />
          <span>Service Address &amp; Directions</span>
        </div>

        <div className="w-full min-w-0">
          <label
            htmlFor="address"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700"
          >
            Physical Address / Landmark <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="address"
            required
            rows={3}
            minLength={5}
            maxLength={500}
            value={address}
            onChange={(e) => onChangeAddress(e.target.value)}
            placeholder="e.g. House No. 24, Kofi Annan Street, Airport Residential Area, Accra (Near Nyaho Clinic)..."
            className="mt-2 block w-full max-w-full min-w-0 box-border rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 sm:px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 transition focus:bg-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          <p className="mt-1 text-xs text-slate-400">
            Include neighbourhood, prominent landmark, or GhanaPost GPS digital address if available.
          </p>
        </div>

        <div className="w-full min-w-0">
          <label
            htmlFor="specialInstructions"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700"
          >
            Access or Special Instructions <span className="text-xs font-normal text-slate-400">(Optional)</span>
          </label>
          <textarea
            id="specialInstructions"
            rows={2}
            maxLength={2000}
            value={specialInstructions}
            onChange={(e) => onChangeSpecialInstructions(e.target.value)}
            placeholder="e.g. Ring the gate bell, security clearance needed at estate gate, water supply available on-site..."
            className="mt-2 block w-full max-w-full min-w-0 box-border rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 sm:px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 transition focus:bg-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-6 border-t-2 border-slate-200">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border-2 border-slate-300 bg-white px-5 py-3 text-xs sm:text-sm font-extrabold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition shadow-2xs active:scale-[0.99]"
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>
        <button
          type="button"
          disabled={!isFormValid}
          onClick={onNext}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#031c43] px-6 sm:px-7 py-3.5 sm:py-3 text-sm font-black text-white shadow-sm transition hover:bg-blue-950 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.99]"
        >
          <span>Review Booking Request</span>
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
