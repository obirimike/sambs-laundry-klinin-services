import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import ProfileWorkspace from "@/components/account/ProfileWorkspace";
import NotificationBell from "@/components/notifications/NotificationBell";
import SignOutButton from "@/components/auth/SignOutButton";
import BrandLockup from "@/components/layout/BrandLockup";

export const dynamic = "force-dynamic";

export default async function StaffProfilePage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=%2Fstaff%2Fprofile");
  }

  if (session.user.role === "ADMIN") {
    redirect("/account/profile");
  }

  if (session.user.role === "SUPERVISOR") {
    redirect("/supervisor/profile");
  }

  if (session.user.role !== "STAFF") {
    redirect("/account/profile");
  }

  const [user, activeCount, approvedCount, unreadNotifications] =
    await Promise.all([
      db.user.findUnique({
        where: { id: session.user.id },
        select: {
          name: true,
          email: true,
          phone: true,
          createdAt: true,
          avatarUrl: true,
          avatarEmoji: true,
          avatarBg: true,
        },
      }),
      db.bookingAssignment.count({
        where: {
          staffId: session.user.id,
          isActive: true,
          status: { in: ["PENDING", "IN_PROGRESS", "CHANGES_REQUESTED"] },
        },
      }),
      db.bookingAssignment.count({
        where: {
          staffId: session.user.id,
          isActive: true,
          status: "APPROVED",
        },
      }),
      db.notification.count({
        where: {
          userId: session.user.id,
          isRead: false,
        },
      }),
    ]);

  if (!user) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-[#f6f8fb] pb-16">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/staff"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 hover:text-[#031c43] sm:text-sm"
            >
              <ArrowLeft size={15} />
              <span>Staff Workspace</span>
            </Link>

            <div className="hidden h-4 w-px bg-slate-200 sm:block" />

            <BrandLockup
              href="/staff"
              size="xs"
              contextLabel="Staff Profile"
              className="hidden sm:inline-flex"
            />
          </div>

          <div className="flex items-center gap-2">
            <NotificationBell
              initialUnreadCount={unreadNotifications}
              compact
            />
            <SignOutButton iconOnly compact />
          </div>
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
            referralCode: "",
            referralCreditBalance: 0,
            avatarUrl: user.avatarUrl,
            avatarEmoji: user.avatarEmoji,
            avatarBg: user.avatarBg,
          }}
          isCustomer={false}
          totalBookings={0}
          savedAddresses={[]}
          referralConfig={null}
          referrals={[]}
          dashboardHref="/staff"
          roleHighlights={{
            statsText: [
              `${activeCount} active ${activeCount === 1 ? "job" : "jobs"}`,
              `${approvedCount} approved`,
            ],
            actionLabel: "Assigned Jobs",
            actionHref: "/staff",
            roleNote:
              "Manage your assigned service jobs, laundry garment checklists, and completion evidence.",
          }}
        />
      </div>
    </main>
  );
}
