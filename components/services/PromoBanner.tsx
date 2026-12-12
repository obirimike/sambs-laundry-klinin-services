"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, Sparkles, Tag } from "lucide-react";
import type { ActiveServiceBanner } from "@/lib/promotions";

export default function PromoBanner({
  banners,
  focusedServiceSlug,
  compact = false,
}: {
  banners: ActiveServiceBanner[];
  focusedServiceSlug?: string;
  compact?: boolean;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (banners.length === 0) return null;

  const copyCode = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <section aria-label="Special offers and discounts" className="space-y-4">
      {banners.map((banner) => {
        const defaultService =
          banner.targetServices.find((s) => s.slug === focusedServiceSlug) ??
          (banner.targetServices.length === 1 ? banner.targetServices[0] : undefined);

        const bookHref = defaultService
          ? `/book?service=${encodeURIComponent(defaultService.slug)}&promo=${encodeURIComponent(banner.code)}`
          : `/book?promo=${encodeURIComponent(banner.code)}`;

        return (
          <div
            key={banner.id}
            className={`relative overflow-hidden rounded-2xl border border-amber-300/60 bg-gradient-to-r from-[#031c43] via-[#0a2d66] to-[#031c43] text-white shadow-md ${
              compact ? "p-4 sm:p-5" : "p-5 sm:p-6"
            }`}
          >
            <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full bg-amber-400/15 blur-2xl pointer-events-none" />
            <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-xs font-black uppercase tracking-wider text-slate-950">
                    <Sparkles size={13} />
                    {banner.discountBadge}
                  </span>
                  {banner.firstTimeOnly && (
                    <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-blue-100">
                      First-Time Customers
                    </span>
                  )}
                  {banner.expiresAt && (
                    <span className="text-xs font-medium text-blue-200">
                      Ends {new Date(banner.expiresAt).toLocaleDateString()}
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                  {banner.bannerTitle}
                </h3>
                <p className="max-w-2xl text-sm leading-relaxed text-blue-100">
                  {banner.bannerText}
                </p>

                {banner.targetServices.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-xs font-semibold text-blue-200">
                      Eligible services:
                    </span>
                    {banner.targetServices.map((svc) => (
                      <Link
                        key={svc.id}
                        href={`/book?service=${encodeURIComponent(svc.slug)}&promo=${encodeURIComponent(banner.code)}`}
                        className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-white transition hover:bg-white/20"
                      >
                        {svc.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => copyCode(banner.id, banner.code)}
                  className="inline-flex items-center gap-2 rounded-xl border border-amber-300/60 bg-white/10 px-4 py-2.5 font-mono text-sm font-black tracking-wider text-amber-200 transition hover:bg-white/20"
                  title="Copy promo code"
                >
                  <Tag size={14} />
                  <span>{banner.code}</span>
                  {copiedId === banner.id ? (
                    <Check size={14} className="text-emerald-300" />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>

                <Link
                  href={bookHref}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-black text-slate-950 transition hover:bg-amber-300"
                >
                  <span>Claim Offer</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
