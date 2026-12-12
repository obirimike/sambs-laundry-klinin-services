"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  CheckCircle2,
  Home,
  LoaderCircle,
  MapPin,
  Pencil,
  Plus,
  Star,
  Trash2,
  X,
} from "lucide-react";

export type SavedAddressDTO = {
  id: string;
  label: string;
  address: string;
  landmark: string | null;
  isDefault: boolean;
};

const QUICK_LABELS = ["Home", "Office", "Other"];

function getLabelIcon(label: string) {
  const lower = label.toLowerCase();
  if (lower.includes("home")) return Home;
  if (lower.includes("office") || lower.includes("work")) return Briefcase;
  return MapPin;
}

export default function SavedAddressesManager({
  initialAddresses,
}: {
  initialAddresses: SavedAddressDTO[];
}) {
  const router = useRouter();
  const [addresses, setAddresses] = useState<SavedAddressDTO[]>(initialAddresses);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState("Home");
  const [address, setAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setLabel("Home");
    setAddress("");
    setLandmark("");
    setIsDefault(false);
  };

  const startCreate = (presetLabel?: string) => {
    setFeedback(null);
    setEditingId(null);
    setLabel(
      presetLabel ||
        (addresses.some((a) => a.label.toLowerCase() === "home")
          ? "Office"
          : "Home")
    );
    setAddress("");
    setLandmark("");
    setIsDefault(addresses.length === 0);
    setShowForm(true);
  };

  const startEdit = (item: SavedAddressDTO) => {
    setFeedback(null);
    setEditingId(item.id);
    setLabel(item.label);
    setAddress(item.address);
    setLandmark(item.landmark || "");
    setIsDefault(item.isDefault);
    setShowForm(true);
  };

  const refreshAddresses = async () => {
    const res = await fetch("/api/account/addresses");
    if (res.ok) {
      const data = (await res.json()) as { addresses: SavedAddressDTO[] };
      setAddresses(data.addresses);
    }
    router.refresh();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const endpoint = editingId
        ? `/api/account/addresses/${editingId}`
        : "/api/account/addresses";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: label.trim(),
          address: address.trim(),
          landmark: landmark.trim() || undefined,
          isDefault,
        }),
      });

      const data = (await res.json()) as { message?: string };
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.message || "Unable to save this address.",
        });
        return;
      }

      await refreshAddresses();
      resetForm();
      setFeedback({
        type: "success",
        text: editingId
          ? "Saved address updated."
          : "Address added to your profile.",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "A connection error occurred while saving the address.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (id: string) => {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/account/addresses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDefault: true }),
      });

      if (res.ok) {
        await refreshAddresses();
        setFeedback({ type: "success", text: "Default address updated." });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/account/addresses/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await refreshAddresses();
        if (editingId === id) resetForm();
        setFeedback({ type: "success", text: "Saved address removed." });
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Card Header with Integrated Add Action */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#031c43]">
            <MapPin size={19} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                Saved Addresses
              </h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                {addresses.length}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Keep your Home or Office ready for one-tap booking checkout.
            </p>
          </div>
        </div>

        {!showForm && (
          <button
            type="button"
            onClick={() => startCreate()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#031c43] px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-blue-950"
          >
            <Plus size={14} />
            <span>Add Address</span>
          </button>
        )}
      </div>

      {feedback && (
        <div
          role="alert"
          className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold sm:text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.type === "success" && (
            <CheckCircle2 size={15} className="shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              {editingId ? "Edit Saved Address" : "New Service Address"}
            </h3>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-white hover:text-slate-800"
            >
              <X size={14} />
              Cancel
            </button>
          </div>

          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Label
            </span>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {QUICK_LABELS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setLabel(preset === "Other" ? "" : preset)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    label === preset
                      ? "border-[#031c43] bg-[#031c43] text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="text"
              required
              maxLength={50}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Home, Office, East Legon Apartment"
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#031c43] focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <div>
            <label
              htmlFor="saved-address-line"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-600"
            >
              Street Address / GhanaPost GPS
            </label>
            <textarea
              id="saved-address-line"
              rows={2}
              required
              minLength={5}
              maxLength={500}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House / Office number, street, neighbourhood, or GPS address"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#031c43] focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <div>
            <label
              htmlFor="saved-address-landmark"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-600"
            >
              Nearest Landmark (Optional)
            </label>
            <input
              id="saved-address-landmark"
              type="text"
              maxLength={200}
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="e.g. Opposite Shell Filling Station, Blue Gate"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#031c43] focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer sm:text-sm">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#031c43]"
              />
              <span>Set as default address</span>
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#031c43] px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-950 disabled:opacity-60 sm:text-sm"
            >
              {saving && <LoaderCircle size={14} className="animate-spin" />}
              {editingId ? "Save Changes" : "Save Address"}
            </button>
          </div>
        </form>
      )}

      {addresses.length === 0 && !showForm && (
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-5 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-3.5">
            <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-slate-400 shadow-2xs ring-1 ring-slate-200 sm:inline-flex">
              <MapPin size={18} />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-800">
                No locations saved yet
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Add a quick Home or Office location to skip typing on every booking.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => startCreate("Home")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:text-[#031c43]"
            >
              <Home size={13} /> + Home
            </button>
            <button
              type="button"
              onClick={() => startCreate("Office")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:text-[#031c43]"
            >
              <Briefcase size={13} /> + Office
            </button>
          </div>
        </div>
      )}

      {addresses.length > 0 && (
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {addresses.map((item) => {
            const Icon = getLabelIcon(item.label);
            const busy = busyId === item.id;
            return (
              <div
                key={item.id}
                className={`flex flex-col gap-3 p-4 transition sm:flex-row sm:items-center sm:justify-between ${
                  item.isDefault ? "bg-blue-50/25" : "hover:bg-slate-50/70"
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      item.isDefault
                        ? "bg-[#031c43] text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    <Icon size={16} />
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">
                        {item.label}
                      </p>
                      {item.isDefault && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blue-900">
                          <Star size={9} /> Default
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm leading-snug text-slate-600">
                      {item.address}
                    </p>
                    {item.landmark && (
                      <p className="mt-0.5 text-xs text-slate-400">
                        Landmark: {item.landmark}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                  {!item.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(item.id)}
                      disabled={busy}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-[#031c43] disabled:opacity-50"
                    >
                      Set default
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    disabled={busy}
                    title="Edit address"
                    aria-label={`Edit ${item.label}`}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    disabled={busy}
                    title="Remove address"
                    aria-label={`Delete ${item.label}`}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
