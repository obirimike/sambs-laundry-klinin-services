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

  const startCreate = () => {
    setFeedback(null);
    setEditingId(null);
    setLabel(addresses.some((a) => a.label.toLowerCase() === "home") ? "Office" : "Home");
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
    <div className="mt-5 space-y-4">
      {feedback && (
        <div
          role="alert"
          className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.type === "success" && <CheckCircle2 size={16} className="shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {addresses.length === 0 && !showForm && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-5 text-center">
          <MapPin size={22} className="mx-auto text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-800">
            No saved addresses yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Save your Home or Office location to autofill future service requests in one click.
          </p>
        </div>
      )}

      {addresses.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {addresses.map((item) => {
            const Icon = getLabelIcon(item.label);
            const busy = busyId === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-xl border p-4 transition ${
                  item.isDefault
                    ? "border-blue-300 bg-blue-50/40"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#031c43]/10 text-[#031c43]">
                      <Icon size={16} />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{item.label}</p>
                      {item.isDefault && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                          <Star size={10} /> Default
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      disabled={busy}
                      title="Edit address"
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      disabled={busy}
                      title="Remove address"
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
                  {item.address}
                </p>
                {item.landmark && (
                  <p className="mt-1 text-xs text-slate-500">
                    Landmark: {item.landmark}
                  </p>
                )}

                {!item.isDefault && (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(item.id)}
                    disabled={busy}
                    className="mt-3 text-xs font-semibold text-blue-700 hover:text-blue-900 disabled:opacity-50"
                  >
                    {busy ? "Updating..." : "Set as default"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showForm ? (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              {editingId ? "Edit Saved Address" : "Add New Address"}
            </h3>
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Cancel
            </button>
          </div>

          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Address Label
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
                      : "border-slate-300 bg-white text-slate-700 hover:border-blue-400"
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
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <div>
            <label
              htmlFor="saved-address-line"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              Street Address / Digital Address
            </label>
            <textarea
              id="saved-address-line"
              rows={2}
              required
              minLength={5}
              maxLength={500}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House / Office number, street, area, and GPS digital address (e.g. GA-123-4567)"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <div>
            <label
              htmlFor="saved-address-landmark"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700"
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
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#031c43]"
            />
            <span>Use as my default booking address</span>
          </label>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#031c43] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-950 disabled:opacity-60"
            >
              {saving && <LoaderCircle size={15} className="animate-spin" />}
              {editingId ? "Save Changes" : "Save Address"}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-[#031c43] hover:text-[#031c43]"
        >
          <Plus size={16} />
          Add Saved Address
        </button>
      )}
    </div>
  );
}
