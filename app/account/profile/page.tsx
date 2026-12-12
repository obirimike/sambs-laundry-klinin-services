import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Sparkles } from "lucide-react";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import ProfileWorkspace from "@/components/account/ProfileWorkspace";
import { ensureUserReferralCode, getReferralConfig } from "@/lib/promotions";
import BrandLockup from "@/components/layout/BrandLockup";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.role === "STAFF") {
    redirect("/staff/profile");
  }

  if (session.user.role === "SUPERVISOR") {
    redirect("/supervisor/profile");
  }

  const isCustomer = session.user.role === "CUSTOMER";

  const dashboardHref = session.user.role === "ADMIN" ? "/admin" : "/account";

  const [user, savedAddresses, referralsMade, referralConfig, totalBookings] =
    await Promise.all([
      db.user.findUnique({
        where: {
          id: session.user.id,
        },
        select: {
          name: true,
          email: true,
          phone: true,
          createdAt: true,
          referralCode: true,
          referralCreditBalance: true,
          avatarUrl: true,
          avatarEmoji: true,
          avatarBg: true,
        },
      }),
      isCustomer
        ? db.savedAddress.findMany({
            where: { userId: session.user.id },
            orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
            select: {
              id: true,
              label: true,
              address: true,
              landmark: true,
              isDefault: true,
            },
          })
        : Promise.resolve([]),
      isCustomer
        ? db.referral.findMany({
            where: { referrerId: session.user.id },
            orderBy: { createdAt: "desc" },
            include: {
              referee: {
                select: { name: true },
              },
            },
          })
        : Promise.resolve([]),
      isCustomer ? getReferralConfig() : Promise.resolve(null),
      isCustomer
        ? db.booking.count({
            where: { customerId: session.user.id },
          })
        : Promise.resolve(0),
    ]);

  if (!user) {
    redirect("/login");
  }

  const referralCode = isCustomer
    ? user.referralCode || (await ensureUserReferralCode(session.user.id))
    : "";

  return (
    <main className="min-h-screen bg-[#f6f8fb] pb-16">
      {/* Minimal Sticky Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href={dashboardHref}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 hover:text-[#031c43] sm:text-sm"
            >
              <ArrowLeft size={15} />
              <span>Dashboard</span>
            </Link>

            <div className="hidden h-4 w-px bg-slate-200 sm:block" />

            <BrandLockup
              href="/"
              size="xs"
              contextLabel="Profile & Preferences"
              className="hidden sm:inline-flex"
            />
          </div>

          {isCustomer && (
            <Link
              href="/book"
              className="hidden items-center gap-1.5 rounded-xl bg-[#031c43] px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-blue-950 sm:text-sm md:inline-flex"
            >
              <Sparkles size={14} />
              <span>Book a Service</span>
            </Link>
          )}
        </div>
      </header>

      <div className="px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <ProfileWorkspace
          user={{
            name: user.name,
            email: user.email,
            phone: user.phone ?? "",
            role: session.user.role,
            createdAt: user.createdAt.toISOString(),
            referralCode,
            referralCreditBalance: Number(user.referralCreditBalance),
            avatarUrl: user.avatarUrl,
            avatarEmoji: user.avatarEmoji,
            avatarBg: user.avatarBg,
          }}
          isCustomer={isCustomer}
          totalBookings={totalBookings}
          savedAddresses={savedAddresses}
          referralConfig={referralConfig}
          referrals={referralsMade.map((r) => ({
            id: r.id,
            refereeName: r.referee.name,
            status: r.status,
            referrerRewardAmount: Number(r.referrerRewardAmount).toFixed(2),
            createdAt: r.createdAt.toISOString(),
            rewardedAt: r.rewardedAt ? r.rewardedAt.toISOString() : null,
          }))}
          dashboardHref={dashboardHref}
        />
      </div>
    </main>
  );
}
