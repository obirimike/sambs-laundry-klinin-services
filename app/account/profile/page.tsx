
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import ProfileForm from "@/components/account/ProfileForm";
import ChangePasswordForm from "@/components/account/ChangePasswordForm";
import SavedAddressesManager from "@/components/account/SavedAddressesManager";
import ReferralProgramCard from "@/components/account/ReferralProgramCard";
import { ensureUserReferralCode, getReferralConfig } from "@/lib/promotions";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const isCustomer = session.user.role === "CUSTOMER";

  const [user, savedAddresses, referralsMade, referralConfig] = await Promise.all([
    db.user.findUnique({
      where: {
        id: session.user.id,
      },
      select: {
        name: true,
        email: true,
        phone: true,
        referralCode: true,
        referralCreditBalance: true,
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
  ]);

  if (!user) {
    redirect("/login");
  }

  const referralCode = isCustomer
    ? user.referralCode || (await ensureUserReferralCode(session.user.id))
    : "";

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <Link
          href={
            session.user.role === "ADMIN"
              ? "/admin"
              : session.user.role === "SUPERVISOR"
                ? "/supervisor"
                : session.user.role === "STAFF"
                  ? "/staff"
                  : "/account"
          }
          className="text-sm font-semibold text-blue-700 hover:underline"
        >
          ← Back to dashboard
        </Link>

        <div className="mt-6">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
            Account settings
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Profile settings
          </h1>
          <p className="mt-2 text-slate-600">
            Manage the personal information associated with your SAMB&apos;s account.
          </p>
        </div>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <h2 className="text-lg font-bold text-slate-900">
            Personal information
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Keep your contact details accurate so we can reach you about your
            services.
          </p>

          <div className="mt-7">
            <ProfileForm
              name={user.name}
              email={user.email}
              phone={user.phone ?? ""}
            />
          </div>
        </section>

        {isCustomer && (
          <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <h2 className="text-lg font-bold text-slate-900">
              Saved Service Addresses
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Save your Home, Office, or regular pickup locations so you can select them in one tap during booking.
            </p>
            <SavedAddressesManager initialAddresses={savedAddresses} />
          </section>
        )}

        {isCustomer && referralConfig && (
          <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <h2 className="text-lg font-bold text-slate-900">
              Referral Program &amp; Credits
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Invite friends to SAMB&apos;s and earn booking credits when they complete their first service.
            </p>
            <ReferralProgramCard
              referralCode={referralCode}
              creditBalance={Number(user.referralCreditBalance)}
              friendDiscountPercent={referralConfig.referralFriendDiscountPercent}
              rewardGhs={referralConfig.referralRewardGhs}
              referralEnabled={referralConfig.referralEnabled}
              referrals={referralsMade.map((r) => ({
                id: r.id,
                refereeName: r.referee.name,
                status: r.status,
                referrerRewardAmount: Number(r.referrerRewardAmount).toFixed(2),
                createdAt: r.createdAt.toISOString(),
                rewardedAt: r.rewardedAt ? r.rewardedAt.toISOString() : null,
              }))}
            />
          </section>
        )}

        <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
  <h2 className="text-lg font-bold text-slate-900">
    Security
  </h2>

  <p className="mt-1 text-sm text-slate-600">
    Protect your account by keeping your password private and changing
    it whenever necessary.
  </p>

  <ChangePasswordForm />
</section>
      </div>
    </main>
  );
}
