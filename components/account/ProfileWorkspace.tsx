"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Briefcase,
  CalendarDays,
  Camera,
  CheckCircle2,
  ClipboardList,
  Gift,
  ShieldCheck,
  User,
} from "lucide-react";
import ProfileForm from "@/components/account/ProfileForm";
import ChangePasswordForm from "@/components/account/ChangePasswordForm";
import SavedAddressesManager, {
  type SavedAddressDTO,
} from "@/components/account/SavedAddressesManager";
import ReferralProgramCard, {
  type ReferralHistoryItem,
} from "@/components/account/ReferralProgramCard";
import ProfileAvatar from "@/components/account/ProfileAvatar";
import AvatarCustomizerModal, {
  type AvatarState,
} from "@/components/account/AvatarCustomizerModal";
import { publishProfileAvatarUpdate } from "@/lib/profile-avatar-store";

type ProfileWorkspaceProps = {
  userId: string;
  user: {
    name: string;
    email: string;
    phone: string;
    role: string;
    createdAt: string;
    referralCode: string;
    referralCreditBalance: number;
    avatarUrl?: string | null;
    avatarEmoji?: string | null;
    avatarBg?: string | null;
  };
  isCustomer: boolean;
  totalBookings: number;
  savedAddresses: SavedAddressDTO[];
  referralConfig: {
    referralEnabled: boolean;
    referralFriendDiscountPercent: number;
    referralRewardGhs: number;
  } | null;
  referrals: ReferralHistoryItem[];
  dashboardHref: string;
  roleHighlights?: {
    statsText: string[];
    actionLabel: string;
    actionHref: string;
    roleNote: string;
  };
};

function formatRoleLabel(role: string): string {
  switch (role) {
    case "ADMIN":
      return "Administrator";
    case "SUPERVISOR":
      return "Field Supervisor";
    case "STAFF":
      return "Team Member";
    default:
      return "Customer Account";
  }
}

export default function ProfileWorkspace({
  userId,
  user,
  isCustomer,
  totalBookings,
  savedAddresses,
  referralConfig,
  referrals,
  dashboardHref,
  roleHighlights,
}: ProfileWorkspaceProps) {
  const router = useRouter();
  const [avatarState, setAvatarState] = useState<AvatarState>({
    avatarUrl: user.avatarUrl ?? null,
    avatarEmoji: user.avatarEmoji ?? null,
    avatarBg: user.avatarBg ?? null,
  });
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);

  const memberSince = new Date(user.createdAt).toLocaleDateString("en-GH", {
    month: "short",
    year: "numeric",
  });

  function handleAvatarSaved(nextAvatar: AvatarState) {
    setAvatarState(nextAvatar);
    publishProfileAvatarUpdate(userId, nextAvatar);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Light Editorial Profile Identity Card */}
      <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setIsAvatarModalOpen(true)}
              aria-label="Customize profile picture or emoji avatar"
              title="Customize profile picture or emoji avatar"
              className="group relative shrink-0 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#031c43] focus-visible:ring-offset-2"
            >
              <ProfileAvatar
                name={user.name}
                userId={userId}
                avatarUrl={avatarState.avatarUrl}
                avatarEmoji={avatarState.avatarEmoji}
                avatarBg={avatarState.avatarBg}
                size="lg"
                className="transition group-hover:scale-[1.03] group-hover:ring-2 group-hover:ring-[#031c43]/25"
              />
              <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#031c43] text-white shadow-xs transition group-hover:bg-blue-800">
                <Camera size={12} />
              </span>
            </button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                  {user.name}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-[#031c43] ring-1 ring-inset ring-blue-700/10">
                  <CheckCircle2 size={11} className="text-blue-700" />
                  {formatRoleLabel(user.role)}
                </span>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 sm:text-sm">
                <span className="truncate">{user.email}</span>
                <span className="text-slate-300">·</span>
                <span className="inline-flex items-center gap-1">
                  <CalendarDays size={13} className="text-slate-400" />
                  Joined {memberSince}
                </span>
                {isCustomer ? (
                  <>
                    <span className="text-slate-300">·</span>
                    <span>
                      {totalBookings} {totalBookings === 1 ? "booking" : "bookings"}
                    </span>
                  </>
                ) : (
                  roleHighlights?.statsText.map((stat) => (
                    <span key={stat} className="inline-flex items-center gap-3">
                      <span className="text-slate-300">·</span>
                      <span>{stat}</span>
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsAvatarModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 hover:text-[#031c43] sm:text-sm"
            >
              <Camera size={15} />
              <span>Edit Avatar</span>
            </button>
            {isCustomer ? (
              <Link
                href="/account/bookings"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 sm:text-sm"
              >
                <ClipboardList size={15} />
                <span>My Bookings</span>
              </Link>
            ) : (
              <Link
                href={roleHighlights?.actionHref || dashboardHref}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 sm:text-sm"
              >
                <ClipboardList size={15} />
                <span>{roleHighlights?.actionLabel || "Open Workspace"}</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {isAvatarModalOpen && (
        <AvatarCustomizerModal
          name={user.name}
          currentAvatar={avatarState}
          onClose={() => setIsAvatarModalOpen(false)}
          onSaved={handleAvatarSaved}
        />
      )}

      {/* Balanced 12-Column Bento Layout */}
      {isCustomer ? (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Primary Column (7 cols): Personal Details + Saved Addresses */}
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:p-7">
              <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#031c43]">
                  <User size={19} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                    Personal Information
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                    Contact details used by our team to coordinate service arrivals.
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <ProfileForm
                  name={user.name}
                  email={user.email}
                  phone={user.phone}
                />
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:p-7">
              <SavedAddressesManager initialAddresses={savedAddresses} />
            </section>
          </div>

          {/* Right Secondary Column (5 cols): Referrals & Credits + Password Security */}
          <div className="space-y-6 lg:col-span-5">
            {referralConfig && (
              <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:p-7">
                <div className="flex items-start gap-3 border-b border-slate-100 pb-4 mb-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                    <Gift size={19} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                      Referrals &amp; Rewards
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                      Invite friends and earn GHS booking credit.
                    </p>
                  </div>
                </div>

                <ReferralProgramCard
                  referralCode={user.referralCode}
                  creditBalance={user.referralCreditBalance}
                  friendDiscountPercent={
                    referralConfig.referralFriendDiscountPercent
                  }
                  rewardGhs={referralConfig.referralRewardGhs}
                  referralEnabled={referralConfig.referralEnabled}
                  referrals={referrals}
                />
              </section>
            )}

            <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:p-7">
              <div className="flex items-start gap-3 border-b border-slate-100 pb-4 mb-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <ShieldCheck size={19} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                    Password &amp; Security
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                    Keep your SAMB&apos;s account credentials protected.
                  </p>
                </div>
              </div>

              <ChangePasswordForm />
            </section>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:p-7">
              <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#031c43]">
                  <User size={19} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                    Personal Information
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                    Keep your contact details accurate for dispatch and team coordination.
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <ProfileForm
                  name={user.name}
                  email={user.email}
                  phone={user.phone}
                />
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:p-7">
              <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#031c43]">
                  <Briefcase size={19} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                    Role &amp; Workspace Shortcuts
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                    {roleHighlights?.roleNote ||
                      "Access your assigned operations console and alerts."}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href={roleHighlights?.actionHref || dashboardHref}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#031c43] px-4 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-blue-950 sm:text-sm"
                >
                  <ClipboardList size={15} />
                  <span>{roleHighlights?.actionLabel || "Open Dashboard"}</span>
                </Link>
                <Link
                  href="/account/notifications"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 sm:text-sm"
                >
                  <Bell size={15} />
                  <span>Notifications Inbox</span>
                </Link>
              </div>
            </section>
          </div>

          <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:p-7 lg:col-span-5">
            <div className="flex items-start gap-3 border-b border-slate-100 pb-4 mb-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <ShieldCheck size={19} />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                  Password &amp; Security
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  Keep your account credentials protected.
                </p>
              </div>
            </div>

            <ChangePasswordForm />
          </section>
        </div>
      )}
    </div>
  );
}
