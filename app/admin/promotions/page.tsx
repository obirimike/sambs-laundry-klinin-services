import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Tag } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getReferralConfig } from "@/lib/promotions";
import PromotionsManager from "@/components/admin/PromotionsManager";

export const dynamic = "force-dynamic";

export default async function AdminPromotionsPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login?callbackUrl=%2Fadmin%2Fpromotions");
  }

  if (session.user.role !== "ADMIN") {
    redirect("/account");
  }

  const [promos, services, referrals, referralConfig] = await Promise.all([
    db.promoCode.findMany({
      orderBy: [{ createdAt: "desc" }],
      include: {
        services: {
          include: {
            service: {
              select: { id: true, name: true, slug: true, category: true },
            },
          },
        },
        _count: { select: { bookings: true, quotes: true } },
      },
    }),
    db.service.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true, slug: true, category: true },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    }),
    db.referral.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: {
        referrer: { select: { id: true, name: true, email: true } },
        referee: { select: { id: true, name: true, email: true } },
      },
    }),
    getReferralConfig(),
  ]);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/admin"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-700"
      >
        <ArrowLeft size={17} /> Dashboard
      </Link>

      <div className="mt-6 flex items-center gap-4">
        <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
          <Tag size={26} />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Growth &amp; Marketing
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Promo Codes, Service Banners &amp; Referrals
          </h1>
        </div>
      </div>

      <div className="mt-8">
        <PromotionsManager
          initialPromotions={promos.map((p) => ({
            ...p,
            discountValue: Number(p.discountValue),
            minOrderAmount: p.minOrderAmount ? Number(p.minOrderAmount) : null,
            startsAt: p.startsAt ? p.startsAt.toISOString() : null,
            expiresAt: p.expiresAt ? p.expiresAt.toISOString() : null,
            targetServices: p.services.map((s) => s.service),
          }))}
          services={services}
          initialReferrals={referrals.map((r) => ({
            ...r,
            friendDiscountPercent: Number(r.friendDiscountPercent),
            referrerRewardAmount: Number(r.referrerRewardAmount),
            createdAt: r.createdAt.toISOString(),
            rewardedAt: r.rewardedAt ? r.rewardedAt.toISOString() : null,
          }))}
          initialReferralConfig={referralConfig}
        />
      </div>
    </main>
  );
}
