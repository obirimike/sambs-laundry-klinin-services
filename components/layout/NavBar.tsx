import Link from "next/link";
import { UserRound } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import SignOutButton from "@/components/auth/SignOutButton";
import MobileNavigationMenu from "@/components/layout/MobileNavigationMenu";
import NotificationBell from "@/components/notifications/NotificationBell";
import ProfileAvatar from "@/components/account/ProfileAvatar";
import BrandLockup from "@/components/layout/BrandLockup";

const links = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Our Services" },
  { href: "/about", label: "About Us" },
  { href: "/careers", label: "Careers" },
  { href: "/contact", label: "Contact" },
];

export default async function NavBar() {
  const session = await auth();
  const user = session?.user;
  const isSignedIn = Boolean(user?.id);
  const isAdmin = user?.role === "ADMIN";
  const isStaff = user?.role === "STAFF";
  const isSupervisor = user?.role === "SUPERVISOR";

  const [unreadNotificationCount, userAvatar] = user?.id
    ? await Promise.all([
        db.notification
          .count({ where: { userId: user.id, isRead: false } })
          .catch(() => 0),
        db.user
          .findUnique({
            where: { id: user.id },
            select: {
              avatarUrl: true,
              avatarEmoji: true,
              avatarBg: true,
            },
          })
          .catch(() => null),
      ])
    : [0, null];

  const dashboardHref = isAdmin
    ? "/admin"
    : isSupervisor
      ? "/supervisor"
      : isStaff
        ? "/staff"
        : "/account";
  const dashboardLabel = isAdmin
    ? "Admin Dashboard"
    : isSupervisor
      ? "Supervisor Portal"
      : isStaff
        ? "Staff Dashboard"
        : "My Account";
  const bookingHref = isSignedIn ? "/book" : "/login";
  const bookingLabel = isSignedIn ? "Book a Service" : "Sign In to Book";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
        <BrandLockup
          href="/"
          size="md"
          priority
          className="flex min-w-0"
        />

        <nav
          className="hidden items-center gap-7 md:flex"
          aria-label="Main navigation"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-slate-600 transition hover:text-blue-700"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {isStaff || isSupervisor ? (
            <>
              <Link
                href={dashboardHref}
                aria-label={dashboardLabel}
                title={dashboardLabel}
                className="inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 hover:text-[#031c43]"
              >
                {userAvatar?.avatarUrl || userAvatar?.avatarEmoji ? (
                  <ProfileAvatar
                    name={user?.name || dashboardLabel}
                    avatarUrl={userAvatar.avatarUrl}
                    avatarEmoji={userAvatar.avatarEmoji}
                    avatarBg={userAvatar.avatarBg}
                    size="md"
                    roundedClass="rounded-xl"
                  />
                ) : (
                  <UserRound size={18} />
                )}
              </Link>
              <NotificationBell initialUnreadCount={unreadNotificationCount} />
              <SignOutButton iconOnly />
            </>
          ) : isSignedIn ? (
            <>
              <Link
                href={bookingHref}
                className="rounded-xl bg-[#031c43] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                {bookingLabel}
              </Link>
              <Link
                href={dashboardHref}
                aria-label={dashboardLabel}
                title={dashboardLabel}
                className="inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 hover:text-[#031c43]"
              >
                {userAvatar?.avatarUrl || userAvatar?.avatarEmoji ? (
                  <ProfileAvatar
                    name={user?.name || dashboardLabel}
                    avatarUrl={userAvatar.avatarUrl}
                    avatarEmoji={userAvatar.avatarEmoji}
                    avatarBg={userAvatar.avatarBg}
                    size="md"
                    roundedClass="rounded-xl"
                  />
                ) : (
                  <UserRound size={18} />
                )}
              </Link>
              <NotificationBell initialUnreadCount={unreadNotificationCount} />
              {!isAdmin && <SignOutButton iconOnly />}
            </>
          ) : (
            <>
              <Link
                href="/register"
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Create Account
              </Link>
              <Link
                href={bookingHref}
                className="rounded-xl bg-[#031c43] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                {bookingLabel}
              </Link>
            </>
          )}
        </div>

        <MobileNavigationMenu
          links={links}
          isSignedIn={isSignedIn}
          isStaff={isStaff}
          isAdmin={isAdmin}
          userName={user?.name || dashboardLabel}
          userAvatar={userAvatar}
          dashboardHref={dashboardHref}
          dashboardLabel={dashboardLabel}
          bookingHref={bookingHref}
          bookingLabel={bookingLabel}
          unreadNotificationCount={unreadNotificationCount}
        />
      </div>
    </header>
  );
}