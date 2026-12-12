import { NextResponse } from "next/server";
import { z } from "zod";
import { suspendedAccountResponse } from "@/lib/account-access";
import { apiError, apiSuccess } from "@/lib/api-response";
import {
  isValidAvatarBg,
  isValidAvatarEmoji,
} from "@/lib/avatar-presets";
import {
  deleteStoredAvatarByUrl,
  MAX_AVATAR_FILE_SIZE,
  storeUserAvatar,
} from "@/lib/avatar-storage";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { limitRequest, rateLimitHeaders } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const emojiUpdateSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("emoji"),
    emoji: z
      .string()
      .trim()
      .refine((value) => isValidAvatarEmoji(value), "Select a valid emoji from the palette."),
    bg: z
      .string()
      .trim()
      .refine((value) => isValidAvatarBg(value), "Select a valid background color."),
  }),
  z.object({
    mode: z.literal("initials"),
    bg: z
      .string()
      .trim()
      .refine((value) => isValidAvatarBg(value), "Select a valid background color."),
  }),
]);

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return apiError(401, "UNAUTHORIZED", "Please sign in to update your avatar.");
    }

    const suspended = await suspendedAccountResponse(session.user.id);
    if (suspended) return suspended;

    const rateLimit = await limitRequest(request, "account", session.user.id);
    if (rateLimit && !rateLimit.success) {
      return apiError(
        429,
        "RATE_LIMITED",
        "Too many avatar updates. Please try again shortly.",
        undefined,
        rateLimitHeaders(rateLimit)
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof Blob)) {
      return apiError(400, "MISSING_FILE", "Please choose an image file to upload.");
    }

    if (file.size === 0) {
      return apiError(400, "EMPTY_FILE", "The selected image file is empty.");
    }

    if (file.size > MAX_AVATAR_FILE_SIZE) {
      return apiError(
        413,
        "FILE_TOO_LARGE",
        "Profile picture must be 4 MB or smaller."
      );
    }

    const existingUser = await db.user.findUnique({
      where: { id: session.user.id },
      select: { avatarUrl: true, avatarBg: true },
    });

    if (!existingUser) {
      return apiError(404, "USER_NOT_FOUND", "Account not found.");
    }

    const originalName = file instanceof File ? file.name : "avatar.jpg";
    const buffer = Buffer.from(await file.arrayBuffer());

    let stored: { key: string; url: string };
    try {
      stored = await storeUserAvatar(
        session.user.id,
        buffer,
        originalName,
        file.type || "image/jpeg"
      );
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Invalid image file. Upload a JPG, PNG, or WebP picture.";
      return apiError(400, "INVALID_AVATAR_IMAGE", msg);
    }

    const updated = await db.user.update({
      where: { id: session.user.id },
      data: {
        avatarUrl: stored.url,
        avatarEmoji: null,
      },
      select: {
        avatarUrl: true,
        avatarEmoji: true,
        avatarBg: true,
      },
    });

    if (existingUser.avatarUrl && existingUser.avatarUrl !== stored.url) {
      await deleteStoredAvatarByUrl(existingUser.avatarUrl);
    }

    return apiSuccess("Profile picture updated.", {
      avatarUrl: updated.avatarUrl,
      avatarEmoji: updated.avatarEmoji,
      avatarBg: updated.avatarBg,
    });
  } catch (error) {
    console.error("Avatar upload error:", error);
    return NextResponse.json(
      { message: "Unable to upload profile picture right now." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return apiError(401, "UNAUTHORIZED", "Please sign in to update your avatar.");
    }

    const suspended = await suspendedAccountResponse(session.user.id);
    if (suspended) return suspended;

    const rateLimit = await limitRequest(request, "account", session.user.id);
    if (rateLimit && !rateLimit.success) {
      return apiError(
        429,
        "RATE_LIMITED",
        "Too many avatar updates. Please try again shortly.",
        undefined,
        rateLimitHeaders(rateLimit)
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiError(400, "INVALID_JSON", "Please provide valid JSON.");
    }

    const parsed = emojiUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message || "Invalid avatar selection."
      );
    }

    const existingUser = await db.user.findUnique({
      where: { id: session.user.id },
      select: { avatarUrl: true },
    });

    if (!existingUser) {
      return apiError(404, "USER_NOT_FOUND", "Account not found.");
    }

    const nextEmoji = parsed.data.mode === "emoji" ? parsed.data.emoji : null;
    const nextBg = parsed.data.bg;

    const updated = await db.user.update({
      where: { id: session.user.id },
      data: {
        avatarUrl: null,
        avatarEmoji: nextEmoji,
        avatarBg: nextBg,
      },
      select: {
        avatarUrl: true,
        avatarEmoji: true,
        avatarBg: true,
      },
    });

    if (existingUser.avatarUrl) {
      await deleteStoredAvatarByUrl(existingUser.avatarUrl);
    }

    return apiSuccess(
      nextEmoji
        ? "Emoji avatar saved."
        : "Initials style updated.",
      {
        avatarUrl: updated.avatarUrl,
        avatarEmoji: updated.avatarEmoji,
        avatarBg: updated.avatarBg,
      }
    );
  } catch (error) {
    console.error("Avatar preset update error:", error);
    return NextResponse.json(
      { message: "Unable to save avatar selection right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return apiError(401, "UNAUTHORIZED", "Please sign in to reset your avatar.");
    }

    const suspended = await suspendedAccountResponse(session.user.id);
    if (suspended) return suspended;

    const rateLimit = await limitRequest(request, "account", session.user.id);
    if (rateLimit && !rateLimit.success) {
      return apiError(
        429,
        "RATE_LIMITED",
        "Too many avatar updates. Please try again shortly.",
        undefined,
        rateLimitHeaders(rateLimit)
      );
    }

    const existingUser = await db.user.findUnique({
      where: { id: session.user.id },
      select: { avatarUrl: true },
    });

    if (!existingUser) {
      return apiError(404, "USER_NOT_FOUND", "Account not found.");
    }

    await db.user.update({
      where: { id: session.user.id },
      data: {
        avatarUrl: null,
        avatarEmoji: null,
        avatarBg: null,
      },
    });

    if (existingUser.avatarUrl) {
      await deleteStoredAvatarByUrl(existingUser.avatarUrl);
    }

    return apiSuccess("Avatar reset to default initials.", {
      avatarUrl: null,
      avatarEmoji: null,
      avatarBg: null,
    });
  } catch (error) {
    console.error("Avatar reset error:", error);
    return NextResponse.json(
      { message: "Unable to reset avatar right now." },
      { status: 500 }
    );
  }
}
