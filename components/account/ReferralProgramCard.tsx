"use client";

import { useState } from "react";
import { Check, Copy, Share2, Sparkles, Users, Wallet } from "lucide-react";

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
    <div className="space-y-5">
      {/* Sleek Referral Pass / Credit Wallet */}
      <div className="relative overflow-hidden rounded-2xl bg-[#031c43] p-5 text-white shadow-sm">
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-200">
              <Wallet size={13} />
              <span>Available Credit</span>
            </p>
            <p className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">
              GHS {creditBalance.toFixed(2)}
            </p>
          </div>

          {referralEnabled ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-amber-400/15 px-2.5 py-1 text-[11px] font-bold text-amber-200">
              <Sparkles size={11} />
              Earn GHS {rewardGhs.toFixed(0)} / friend
            </span>
          ) : (
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-blue-200">
              Program paused
            </span>
          )}
        </div>

        <p className="relative mt-2.5 text-xs leading-relaxed text-blue-100/90">
          {referralEnabled
            ? `Friends save ${friendDiscountPercent}% on their first service. Once completed, GHS ${rewardGhs.toFixed(2)} credit unlocks automatically for your next quote.`
            : "New referral rewards are paused right now, but existing credit remains usable at checkout."}
        </p>

        {/* Shareable Invite Code Bar */}
        <div className="relative mt-4 rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                Your Invite Code
              </p>
              <p className="font-mono text-base font-black tracking-wider text-white">
                {referralCode}
              </p>
            </div>

            <button
              type="button"
              onClick={copyCode}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#031c43] transition hover:bg-blue-50"
            >
              {copiedCode ? <Check size={13} /> : <Copy size={13} />}
              {copiedCode ? "Copied" : "Copy"}
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
            >
              {copiedLink ? <Check size={13} /> : <Share2 size={13} />}
              <span>{copiedLink ? "Link Copied" : "Copy Link"}</span>
            </button>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-2.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-400"
            >
              Share on WhatsApp
            </a>
          </div>
        </div>
      </div>

      {/* Referral Activity */}
      <div>
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
            <Users size={14} className="text-slate-400" />
            <span>
              Invited Friends ({referrals.length})
            </span>
          </h3>
          {rewardedCount > 0 && (
            <span className="text-xs font-semibold text-emerald-700">
              {rewardedCount} rewarded
            </span>
          )}
        </div>

        {referrals.length === 0 ? (
          <p className="mt-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-3 text-xs text-slate-500">
            No friends have joined with your link yet. Share your code above to earn credit.
          </p>
        ) : (
          <div className="mt-2.5 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {referrals.map((ref) => (
              <div
                key={ref.id}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs sm:text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">
                    {ref.refereeName}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Joined {new Date(ref.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    ref.status === "REWARDED"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {ref.status === "REWARDED"
                    ? `+GHS ${Number(ref.referrerRewardAmount).toFixed(0)}`
                    : "Pending"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
