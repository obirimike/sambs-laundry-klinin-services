"use client";

import { useState } from "react";
import { Check, Copy, Gift, Share2, Users, Wallet } from "lucide-react";

export type ReferralHistoryItem = {
  id: string;
  refereeName: string;
  status: "PENDING" | "QUALIFIED" | "REWARDED";
  referrerRewardAmount: string;
  createdAt: string;
  rewardedAt: string | null;
};

export default function ReferralProgramCard({
  referralCode,
  creditBalance,
  friendDiscountPercent,
  rewardGhs,
  referralEnabled,
  referrals,
}: {
  referralCode: string;
  creditBalance: number;
  friendDiscountPercent: number;
  rewardGhs: number;
  referralEnabled: boolean;
  referrals: ReferralHistoryItem[];
}) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/register?ref=${encodeURIComponent(referralCode)}`
      : `/register?ref=${encodeURIComponent(referralCode)}`;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(referralCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `Book laundry, home cleaning, or pest control with SAMB's and get ${friendDiscountPercent}% off your first service using my code ${referralCode}: ${shareUrl}`
  )}`;

  const rewardedCount = referrals.filter((r) => r.status === "REWARDED").length;

  return (
    <div className="mt-5 space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800">
            <Wallet size={15} />
            <span>Available Referral Credit</span>
          </div>
          <p className="mt-2 text-2xl font-black text-emerald-950">
            GHS {creditBalance.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-emerald-800">
            Apply your credit directly during checkout/booking to reduce your next quote.
          </p>
        </div>

        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-900">
            <Gift size={15} />
            <span>How It Works</span>
          </div>
          {referralEnabled ? (
            <p className="mt-2 text-sm leading-relaxed text-blue-950">
              Share your code so friends save{" "}
              <span className="font-bold">{friendDiscountPercent}%</span> on their
              first booking. Once their first service is completed, you earn{" "}
              <span className="font-bold">GHS {rewardGhs.toFixed(2)}</span> credit.
            </p>
          ) : (
            <p className="mt-2 text-sm text-slate-600">
              New referral rewards are currently paused by the administrator, though existing credit remains usable.
            </p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
          Your Personal Referral Code
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-2.5">
          <span className="rounded-xl border border-slate-300 bg-white px-4 py-2 font-mono text-base font-black tracking-wider text-[#031c43]">
            {referralCode}
          </span>

          <button
            type="button"
            onClick={copyCode}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#031c43] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-950"
          >
            {copiedCode ? <Check size={14} /> : <Copy size={14} />}
            {copiedCode ? "Copied Code" : "Copy Code"}
          </button>

          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
          >
            {copiedLink ? <Check size={14} /> : <Share2 size={14} />}
            {copiedLink ? "Invite Link Copied" : "Copy Invite Link"}
          </button>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
          >
            Share on WhatsApp
          </a>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <Users size={15} className="text-blue-700" />
            Invited Friends ({referrals.length} total, {rewardedCount} rewarded)
          </h3>
        </div>

        {referrals.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            No friends have signed up with your code yet. Send them your invite link to start earning credit!
          </p>
        ) : (
          <div className="mt-2.5 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {referrals.map((ref) => (
              <div
                key={ref.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">{ref.refereeName}</p>
                  <p className="text-xs text-slate-500">
                    Joined {new Date(ref.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      ref.status === "REWARDED"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {ref.status === "REWARDED"
                      ? `+GHS ${Number(ref.referrerRewardAmount).toFixed(2)} Earned`
                      : "Awaiting First Completed Booking"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
