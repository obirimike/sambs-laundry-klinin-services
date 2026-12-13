import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import ProfileWorkspace from "@/components/account/ProfileWorkspace";

export const dynamic = "force-dynamic";

export default async function SupervisorProfilePage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=%2Fsupervisor%2Fprofile");
  }

  if (session.user.role !== "SUPERVISOR") {
    redirect("/account/profile");
  }

  const [user, pendingReviewsCount, approvedCount] = await Promise.all([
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
    db.booking.count({
      where: {
        supervisorId: session.user.id,
        supervisionStatus: {
          in: [
            "ASSIGNED",
            "IN_PROGRESS",
            "AWAITING_SUPERVISOR_REVIEW",
            "CHANGES_REQUESTED",
            "RETURNED_BY_ADMIN",
          ],
        },
      },
    }),
    db.booking.count({
      where: {
        supervisorId: session.user.id,
        supervisionStatus: "SUPERVISOR_APPROVED",
      },
    }),
  ]);

  if (!user) {
    redirect("/login");
  }

  return (
    <main className="min-h-full bg-[#f6f8fb] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <ProfileWorkspace
        userId={session.user.id}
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
        dashboardHref="/supervisor"
        roleHighlights={{
          statsText: [
            `${pendingReviewsCount} active supervised`,
            `${approvedCount} approved`,
          ],
          actionLabel: "Review Queue",
          actionHref: "/supervisor",
          roleNote:
            "Inspect field staff submissions, verify service standards, and clear completed jobs for final sign-off.",
        }}
      />
    </main>
  );
}
