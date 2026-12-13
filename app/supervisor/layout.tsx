import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import SupervisorNavigation from "@/components/supervisor/SupervisorNavigation";
import { getSupervisorBadges } from "@/lib/supervisor-data";

export const dynamic = "force-dynamic";

export default async function SupervisorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=%2Fsupervisor");
  }

  if (session.user.role === "ADMIN") {
    redirect("/admin");
  }

  if (session.user.role === "STAFF") {
    redirect("/staff");
  }

  if (session.user.role !== "SUPERVISOR") {
    redirect("/account");
  }

  const [badges, supervisorProfile] = await Promise.all([
    getSupervisorBadges(session.user.id),
    db.user.findUnique({
      where: { id: session.user.id },
      select: {
        avatarUrl: true,
        avatarEmoji: true,
        avatarBg: true,
      },
    }),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 lg:h-screen lg:flex-row lg:overflow-hidden">
      <SupervisorNavigation
        supervisorName={session.user.name || "Lead Supervisor"}
        supervisorId={session.user.id}
        supervisorAvatar={{
          avatarUrl: supervisorProfile?.avatarUrl ?? null,
          avatarEmoji: supervisorProfile?.avatarEmoji ?? null,
          avatarBg: supervisorProfile?.avatarBg ?? null,
        }}
        badges={badges}
      />
      <div
        id="supervisor-main-content"
        className="flex min-h-0 flex-1 flex-col lg:overflow-y-auto"
      >
        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
