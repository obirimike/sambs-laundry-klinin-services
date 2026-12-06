"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { LoaderCircle, LogOut } from "lucide-react";

type SignOutButtonProps = {
  className?: string;
  iconOnly?: boolean;
  compact?: boolean;
};

export default function SignOutButton({
  className,
  iconOnly = false,
  compact = false,
}: SignOutButtonProps) {
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);

    try {
      await signOut({
        redirectTo: "/?signedOut=1",
      });
    } catch {
      setIsSigningOut(false);
    }
  }

  const label = isSigningOut ? "Signing out..." : "Sign out";

  if (iconOnly) {
    return (
      <button
        type="button"
        onClick={handleSignOut}
        disabled={isSigningOut}
        aria-label={label}
        title={label}
        className={[
          `inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-60 ${
            compact ? "h-9 w-9" : "h-10 w-10"
          }`,
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {isSigningOut ? (
          <LoaderCircle size={compact ? 16 : 18} className="animate-spin" />
        ) : (
          <LogOut size={compact ? 16 : 18} />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={isSigningOut}
      aria-label={label}
      title={label}
      className={[
        "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {isSigningOut ? (
        <LoaderCircle size={15} className="animate-spin" />
      ) : (
        <LogOut size={15} />
      )}
      <span>{label}</span>
    </button>
  );
}
