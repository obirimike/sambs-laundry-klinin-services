import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { limitRequest, rateLimitHeaders } from "@/lib/rate-limit";
import { ensureUserReferralCode, getReferralConfig } from "@/lib/promotions";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(72),
  phone: z.string().trim().max(30).optional(),
  referralCode: z.string().trim().max(40).optional(),
});

export async function POST(request: Request) {
  try {
    const rateLimit = await limitRequest(request, "registration");

    if (rateLimit && !rateLimit.success) {
      return NextResponse.json(
        { message: "Too many registration attempts. Please try again later." },
        { status: 429, headers: rateLimitHeaders(rateLimit) }
      );
    }

    const body: unknown = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message:
            "Please provide a valid name, email, and password of at least 8 characters.",
        },
        { status: 400 }
      );
    }

    const { name, password, phone } = parsed.data;
    const email = parsed.data.email.toLowerCase();
    const cleanReferralCode =
      parsed.data.referralCode?.trim().toUpperCase() || "";

    const existingUser = await db.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json(
        { message: "An account with this email already exists." },
        { status: 409 }
      );
    }

    let referrer: { id: string; name: string } | null = null;
    const referralConfig = cleanReferralCode ? await getReferralConfig() : null;

    if (cleanReferralCode) {
      if (!referralConfig?.referralEnabled) {
        return NextResponse.json(
          {
            message:
              "Referral invites are currently paused. Please clear the referral code field to continue.",
          },
          { status: 400 }
        );
      }

      const foundReferrer = await db.user.findUnique({
        where: { referralCode: cleanReferralCode },
        select: { id: true, name: true, accountStatus: true },
      });

      if (!foundReferrer || foundReferrer.accountStatus !== "ACTIVE") {
        return NextResponse.json(
          {
            message:
              "Invalid referral code. Please verify the code or leave it blank.",
          },
          { status: 400 }
        );
      }

      referrer = { id: foundReferrer.id, name: foundReferrer.name };
    }

    const passwordHash = await hash(password, 12);

    const createdUser = await db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          phone: phone || null,
          role: "CUSTOMER",
          referredById: referrer?.id ?? null,
        },
        select: { id: true },
      });

      if (referrer && referralConfig) {
        await tx.referral.create({
          data: {
            referrerId: referrer.id,
            refereeId: user.id,
            referralCodeUsed: cleanReferralCode,
            friendDiscountPercent:
              referralConfig.referralFriendDiscountPercent,
            referrerRewardAmount: referralConfig.referralRewardGhs,
            status: "PENDING",
          },
        });

        await tx.notification.create({
          data: {
            userId: referrer.id,
            title: "Friend joined with your referral!",
            message: `${name} created an account using your referral code (${cleanReferralCode}). You will earn GHS ${referralConfig.referralRewardGhs.toFixed(
              2
            )} credit once they complete their first booking.`,
            type: "REFERRAL_JOINED",
          },
        });
      }

      return user;
    });

    await ensureUserReferralCode(createdUser.id);

    return NextResponse.json(
      { message: "Account created successfully. You can now log in." },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);

    return NextResponse.json(
      { message: "Unable to create your account right now." },
      { status: 500 }
    );
  }
}
