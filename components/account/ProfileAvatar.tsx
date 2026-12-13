"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import {
  getProfileAvatarUpdate,
  subscribeToProfileAvatar,
} from "@/lib/profile-avatar-store";
import {
  createBitmojiDataUri,
  getAvatarBgPreset,
  getInitials,
  isBitmojiValue,
} from "@/lib/avatar-presets";

export type ProfileAvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

type ProfileAvatarProps = {
  name: string;
  avatarUrl?: string | null;
  avatarEmoji?: string | null;
  avatarBg?: string | null;
  userId?: string;
  size?: ProfileAvatarSize;
  roundedClass?: string;
  className?: string;
};

const SIZE_CLASSES: Record<
  ProfileAvatarSize,
  { box: string; text: string; emoji: string; imageSizes: string }
> = {
  xs: {
    box: "h-8 w-8",
    text: "text-[11px]",
    emoji: "text-base",
    imageSizes: "32px",
  },
  sm: {
    box: "h-9 w-9",
    text: "text-xs",
    emoji: "text-lg",
    imageSizes: "36px",
  },
  md: {
    box: "h-10 w-10",
    text: "text-sm",
    emoji: "text-xl",
    imageSizes: "40px",
  },
  lg: {
    box: "h-14 w-14 sm:h-16 sm:w-16",
    text: "text-lg sm:text-xl",
    emoji: "text-3xl sm:text-4xl",
    imageSizes: "64px",
  },
  xl: {
    box: "h-20 w-20",
    text: "text-2xl",
    emoji: "text-4xl",
    imageSizes: "80px",
  },
};

function getServerAvatarSnapshot() {
  return null;
}

export default function ProfileAvatar({
  name,
  avatarUrl,
  avatarEmoji,
  avatarBg,
  userId,
  size = "lg",
  roundedClass = "rounded-2xl",
  className = "",
}: ProfileAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const subscribe = useCallback(
    (listener: () => void) =>
      userId ? subscribeToProfileAvatar(userId, listener) : () => {},
    [userId]
  );
  const getSnapshot = useCallback(
    () => (userId ? getProfileAvatarUpdate(userId) : null),
    [userId]
  );
  const syncedAvatar = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerAvatarSnapshot
  );
  const currentAvatar = syncedAvatar ?? { avatarUrl, avatarEmoji, avatarBg };
  const preset = getAvatarBgPreset(currentAvatar.avatarBg);
  const sizing = SIZE_CLASSES[size];
  const showImage =
    Boolean(currentAvatar.avatarUrl) && failedUrl !== currentAvatar.avatarUrl;

  return (
    <div
      className={`relative flex shrink-0 select-none items-center justify-center overflow-hidden shadow-sm ${sizing.box} ${roundedClass} ${
        showImage ? "bg-slate-100 ring-1 ring-slate-200" : preset.containerClass
      } ${className}`}
    >
      {showImage && currentAvatar.avatarUrl ? (
        <Image
          src={currentAvatar.avatarUrl}
          alt={`${name} profile avatar`}
          fill
          sizes={sizing.imageSizes}
          unoptimized
          className="object-cover"
          onError={() => setFailedUrl(currentAvatar.avatarUrl ?? null)}
        />
      ) : currentAvatar.avatarEmoji ? (
        isBitmojiValue(currentAvatar.avatarEmoji) ? (
          <Image
            src={createBitmojiDataUri(currentAvatar.avatarEmoji, {
              size:
                size === "xs"
                  ? 32
                  : size === "sm"
                    ? 36
                    : size === "md"
                      ? 40
                      : size === "lg"
                        ? 64
                        : 80,
            })}
            alt={`${name} Bitmoji-style avatar`}
            fill
            sizes={sizing.imageSizes}
            unoptimized
            className="object-contain p-[5%]"
          />
        ) : (
          <span
            role="img"
            aria-label={`${name} avatar emoji`}
            className={`leading-none ${sizing.emoji}`}
          >
            {currentAvatar.avatarEmoji}
          </span>
        )
      ) : (
        <span className={`font-black tracking-wide ${sizing.text}`}>
          {getInitials(name)}
        </span>
      )}
    </div>
  );
}
