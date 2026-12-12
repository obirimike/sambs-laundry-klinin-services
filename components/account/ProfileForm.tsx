"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LoaderCircle, Lock, Mail, Phone, User } from "lucide-react";
import FeedbackModal from "@/components/ui/FeedbackModal";

type ProfileFormProps = {
  name: string;
  email: string;
  phone: string;
};

export default function ProfileForm({
  name: initialName,
  email,
  phone: initialPhone,
}: ProfileFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setError("");
    setIsSaving(true);

    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          phone,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Unable to update your profile.");
        return;
      }

      setName(data.user.name);
      setPhone(data.user.phone ?? "");
      setMessage(data.message || "Your profile has been updated.");
      setShowFeedbackModal(true);
      router.refresh();
    } catch {
      setError("A network error occurred. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="name"
              className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              <User size={13} className="text-slate-400" />
              <span>Full name</span>
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#031c43] focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <div>
            <label
              htmlFor="phone"
              className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              <Phone size={13} className="text-slate-400" />
              <span>Phone number</span>
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              maxLength={30}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="e.g. +233 24 123 4567"
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#031c43] focus:ring-4 focus:ring-blue-500/10"
            />
            <p className="mt-1.5 text-xs text-slate-500">
              Include country code if using an international number.
            </p>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label
              htmlFor="email"
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              <Mail size={13} className="text-slate-400" />
              <span>Email address</span>
            </label>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
              <Lock size={10} />
              Account identifier
            </span>
          </div>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            readOnly
            aria-describedby="email-help"
            className="min-h-11 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-600"
          />
          <p id="email-help" className="mt-1.5 text-xs text-slate-500">
            Email updates will be supported once email verification is enabled.
          </p>
        </div>

        {message && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
          >
            <CheckCircle2 size={16} className="shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {error}
          </p>
        )}

        <div className="flex items-center justify-end border-t border-slate-100 pt-5">
          <button
            type="submit"
            disabled={isSaving || name.trim().length < 2}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#031c43] px-6 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-blue-950 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {isSaving && <LoaderCircle size={16} className="animate-spin" />}
            {isSaving ? "Saving changes..." : "Save changes"}
          </button>
        </div>
      </form>

      <FeedbackModal
        isOpen={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
        variant="success"
        title="Profile Updated"
        message="Your account information has been saved successfully."
      />
    </>
  );
}
