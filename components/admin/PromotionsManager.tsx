"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Gift,
  LoaderCircle,
  Megaphone,
  Plus,
  Settings2,
  Tag,
  Trash2,
  Users,
} from "lucide-react";

type ServiceItem = {
  id: string;
  name: string;
  slug: string;
  category: string;
};

type PromoItem = {
  id: string;
  code: string;
  description: string | null;
  discountType: "PERCENTAGE" | "FIXED_GHS";
  discountValue: number;
  minOrderAmount: number | null;
  maxUses: number | null;
  usedCount: number;
  firstTimeOnly: boolean;
  isActive: boolean;
  startsAt: string | null;
  expiresAt: string | null;
  showAsBanner: boolean;
  bannerTitle: string | null;
  bannerText: string | null;
  targetServices: ServiceItem[];
  _count: { bookings: number; quotes: number };
};

type ReferralItem = {
  id: string;
  referralCodeUsed: string;
  status: "PENDING" | "QUALIFIED" | "REWARDED";
  friendDiscountPercent: number;
  referrerRewardAmount: number;
  createdAt: string;
  rewardedAt: string | null;
  referrer: { id: string; name: string; email: string };
  referee: { id: string; name: string; email: string };
};

type ReferralConfig = {
  referralEnabled: boolean;
  referralFriendDiscountPercent: number;
  referralRewardGhs: number;
};

export default function PromotionsManager({
  initialPromotions,
  services,
  initialReferrals,
  initialReferralConfig,
}: {
  initialPromotions: PromoItem[];
  services: ServiceItem[];
  initialReferrals: ReferralItem[];
  initialReferralConfig: ReferralConfig;
}) {
  const router = useRouter();
  const [promotions, setPromotions] = useState<PromoItem[]>(initialPromotions);
  const [referrals] = useState<ReferralItem[]>(initialReferrals);

  // Create/Edit promo form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FIXED_GHS">(
    "PERCENTAGE"
  );
  const [discountValue, setDiscountValue] = useState("15");
  const [minOrderAmount, setMinOrderAmount] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [firstTimeOnly, setFirstTimeOnly] = useState(false);
  const [showAsBanner, setShowAsBanner] = useState(true);
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerText, setBannerText] = useState("");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);

  // Referral policy state
  const [referralEnabled, setReferralEnabled] = useState(
    initialReferralConfig.referralEnabled
  );
  const [friendDiscountPercent, setFriendDiscountPercent] = useState(
    String(initialReferralConfig.referralFriendDiscountPercent)
  );
  const [rewardGhs, setRewardGhs] = useState(
    String(initialReferralConfig.referralRewardGhs)
  );

  const [submitting, setSubmitting] = useState(false);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const toggleService = (serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  const reloadAll = async () => {
    const res = await fetch("/api/admin/promotions");
    if (res.ok) {
      const data = await res.json();
      setPromotions(data.promotions);
    }
    router.refresh();
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/promotions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          description: description.trim() || undefined,
          discountType,
          discountValue: Number(discountValue),
          minOrderAmount: minOrderAmount ? Number(minOrderAmount) : null,
          maxUses: maxUses ? Number(maxUses) : null,
          expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:59Z`).toISOString() : null,
          firstTimeOnly,
          isActive: true,
          showAsBanner,
          bannerTitle: bannerTitle.trim() || null,
          bannerText: bannerText.trim() || null,
          serviceIds: selectedServiceIds,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.message || "Unable to create promotion.",
        });
        return;
      }

      setCode("");
      setDescription("");
      setDiscountValue("15");
      setMinOrderAmount("");
      setMaxUses("");
      setExpiresAt("");
      setFirstTimeOnly(false);
      setShowAsBanner(true);
      setBannerTitle("");
      setBannerText("");
      setSelectedServiceIds([]);
      setShowCreateForm(false);

      await reloadAll();
      setFeedback({ type: "success", text: data.message });
    } catch {
      setFeedback({ type: "error", text: "Connection error creating promotion." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleField = async (
    promo: PromoItem,
    field: "isActive" | "showAsBanner"
  ) => {
    setBusyId(promo.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/promotions/${promo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: !promo[field] }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.message || "Update failed." });
        return;
      }
      await reloadAll();
      setFeedback({ type: "success", text: data.message });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeletePromo = async (promo: PromoItem) => {
    setBusyId(promo.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/promotions/${promo.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.message || "Delete failed." });
        return;
      }
      await reloadAll();
      setFeedback({ type: "success", text: data.message });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveReferralPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPolicy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/promotions/policy", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referralEnabled,
          referralFriendDiscountPercent: Number(friendDiscountPercent),
          referralRewardGhs: Number(rewardGhs),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.message || "Unable to update referral policy.",
        });
        return;
      }
      setFeedback({ type: "success", text: data.message });
      router.refresh();
    } finally {
      setSavingPolicy(false);
    }
  };

  return (
    <div className="space-y-8">
      {feedback && (
        <div
          role="alert"
          className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.type === "success" && <CheckCircle2 size={17} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Promo Codes & Service Banner Ads Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-amber-100 p-2.5 text-amber-800">
              <Megaphone size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Promo Codes &amp; Targeted Service Banner Ads
              </h2>
              <p className="text-xs text-slate-500">
                Create percentage or fixed GHS discount codes and publish promotional ad banners on specific services or sitewide.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#031c43] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-950"
          >
            <Plus size={16} />
            {showCreateForm ? "Close Form" : "New Promo / Banner"}
          </button>
        </div>

        {showCreateForm && (
          <form
            onSubmit={handleCreatePromo}
            className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5 space-y-5"
          >
            <h3 className="text-sm font-bold text-slate-900">
              Create Promo Code &amp; Optional Service Banner Ad
            </h3>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Promo Code *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={40}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. CLEAN20"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm font-bold uppercase text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Discount Type *
                </label>
                <select
                  value={discountType}
                  onChange={(e) =>
                    setDiscountType(e.target.value as "PERCENTAGE" | "FIXED_GHS")
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                >
                  <option value="PERCENTAGE">Percentage (%)</option>
                  <option value="FIXED_GHS">Fixed Amount (GHS)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Discount Value ({discountType === "PERCENTAGE" ? "%" : "GHS"}) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={discountType === "PERCENTAGE" ? "100" : undefined}
                  required
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Min Order Amount (GHS)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(e.target.value)}
                  placeholder="Optional"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Max Redemptions
                </label>
                <input
                  type="number"
                  min="1"
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                  placeholder="Unlimited if empty"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Expiry Date
                </label>
                <input
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Internal / Customer Description
              </label>
              <input
                type="text"
                maxLength={300}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Seasonal Deep Cleaning Promo for Accra Homes"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
              />
            </div>

            {/* Service targeting */}
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Target Specific Services (leave unchecked to apply to all services)
              </span>
              <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {services.map((svc) => {
                  const checked = selectedServiceIds.includes(svc.id);
                  return (
                    <label
                      key={svc.id}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer transition ${
                        checked
                          ? "border-[#031c43] bg-[#031c43] text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:border-blue-400"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleService(svc.id)}
                        className="sr-only"
                      />
                      <span className="truncate">{svc.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={firstTimeOnly}
                  onChange={(e) => setFirstTimeOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                First-time customers only
              </label>

              <label className="flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showAsBanner}
                  onChange={(e) => setShowAsBanner(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Publish public discount banner ad on targeted services
              </label>
            </div>

            {showAsBanner && (
              <div className="grid gap-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Banner Headline
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={bannerTitle}
                    onChange={(e) => setBannerTitle(e.target.value)}
                    placeholder="e.g. Limited-Time 15% Off Deep Cleaning!"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Banner Ad Copy
                  </label>
                  <input
                    type="text"
                    maxLength={500}
                    value={bannerText}
                    onChange={(e) => setBannerText(e.target.value)}
                    placeholder="e.g. Book our residential cleaning team this week and save automatically."
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#031c43] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-950 disabled:opacity-60"
              >
                {submitting && <LoaderCircle size={15} className="animate-spin" />}
                Create Promo Code
              </button>
            </div>
          </form>
        )}

        {promotions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
            <Tag size={24} className="mx-auto text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              No promo codes created yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Create your first promo code or targeted service discount banner above.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {promotions.map((promo) => {
              const busy = busyId === promo.id;
              return (
                <div
                  key={promo.id}
                  className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-slate-900 px-3 py-1 font-mono text-xs font-black tracking-wider text-white">
                        {promo.code}
                      </span>
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                        {promo.discountType === "PERCENTAGE"
                          ? `${promo.discountValue}% OFF`
                          : `GHS ${promo.discountValue.toFixed(2)} OFF`}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          promo.isActive
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {promo.isActive ? "Active" : "Paused"}
                      </span>
                      {promo.showAsBanner && (
                        <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                          Banner Ad Live
                        </span>
                      )}
                      {promo.firstTimeOnly && (
                        <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-purple-800">
                          First-Time Only
                        </span>
                      )}
                    </div>

                    {promo.bannerTitle && (
                      <p className="text-sm font-bold text-slate-900">
                        {promo.bannerTitle}
                      </p>
                    )}
                    {(promo.bannerText || promo.description) && (
                      <p className="text-xs text-slate-600">
                        {promo.bannerText || promo.description}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                      <span>
                        Target:{" "}
                        {promo.targetServices.length === 0
                          ? "All services"
                          : promo.targetServices.map((s) => s.name).join(", ")}
                      </span>
                      <span>
                        Uses: {promo.usedCount}
                        {promo.maxUses ? ` / ${promo.maxUses}` : ""}
                      </span>
                      {promo.minOrderAmount !== null && (
                        <span>Min: GHS {promo.minOrderAmount.toFixed(2)}</span>
                      )}
                      {promo.expiresAt && (
                        <span>
                          Expires: {new Date(promo.expiresAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleField(promo, "showAsBanner")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      {promo.showAsBanner ? <EyeOff size={14} /> : <Eye size={14} />}
                      {promo.showAsBanner ? "Hide Banner" : "Show Banner"}
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleField(promo, "isActive")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      {promo.isActive ? "Pause Code" : "Activate Code"}
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeletePromo(promo)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Referral Program Settings */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <div className="rounded-xl bg-blue-100 p-2.5 text-blue-800">
            <Settings2 size={20} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Referral Program Configuration
            </h2>
            <p className="text-xs text-slate-500">
              Control the friend discount and referrer GHS credit awarded when a referred customer completes their first booking.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveReferralPolicy} className="space-y-4">
          <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={referralEnabled}
              onChange={(e) => setReferralEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Enable customer referral invites &amp; automatic completion rewards
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Friend First-Booking Discount (%)
              </label>
              <input
                type="number"
                min="1"
                max="80"
                required
                value={friendDiscountPercent}
                onChange={(e) => setFriendDiscountPercent(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Referrer Reward Credit (GHS)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="5000"
                required
                value={rewardGhs}
                onChange={(e) => setRewardGhs(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPolicy}
            className="inline-flex items-center gap-2 rounded-xl bg-[#031c43] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-950 disabled:opacity-60"
          >
            {savingPolicy && <LoaderCircle size={15} className="animate-spin" />}
            Save Referral Settings
          </button>
        </form>
      </section>

      {/* Referral Activity Ledger */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-emerald-100 p-2 text-emerald-800">
            <Gift size={18} />
          </div>
          <h2 className="text-base font-bold text-slate-900">
            Recent Customer Referrals ({referrals.length})
          </h2>
        </div>

        {referrals.length === 0 ? (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Users size={15} />
            <span>No customer referrals recorded yet.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead>
                <tr className="text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4">Referrer</th>
                  <th className="py-2.5 pr-4">Invited Friend</th>
                  <th className="py-2.5 pr-4">Code</th>
                  <th className="py-2.5 pr-4">Reward</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {referrals.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-4 font-semibold text-slate-900">
                      {r.referrer.name}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-700">{r.referee.name}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">
                      {r.referralCodeUsed}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-700">
                      GHS {r.referrerRewardAmount.toFixed(2)}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          r.status === "REWARDED"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
