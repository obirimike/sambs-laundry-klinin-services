import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { suspendedAccountResponse } from "@/lib/account-access";
import { limitRequest, rateLimitHeaders } from "@/lib/rate-limit";
import {
  getBookingDurationDays,
  parseUtcNoonDate,
} from "@/lib/booking-schedule";
import {
  getReferralConfig,
  validatePromoOrReferralCode,
} from "@/lib/promotions";
import { Prisma } from "@prisma/client";

const MAX_BOOKING_DURATION_DAYS = 365;

const bookingSchema = z
  .object({
    serviceId: z.string().uuid(),
    preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    preferredEndDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
    preferredTime: z.string().regex(/^\d{2}:\d{2}$/),
    address: z.string().trim().min(5).max(500),
    propertyType: z.string().trim().max(100).optional(),
    numberOfRooms: z.number().int().min(1).max(500).optional(),
    estimatedSize: z.string().trim().max(100).optional(),
    specialInstructions: z.string().trim().max(2000).optional(),
    serviceDetails: z.record(z.string(), z.unknown()).optional(),
    promoCode: z.string().trim().max(60).optional(),
    useReferralCredit: z.boolean().optional(),
    saveAddress: z
      .object({
        label: z.string().trim().min(1).max(50),
      })
      .optional(),
  })
  .strict();

function getTodayInGhana(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Accra",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

export async function POST(request: Request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { message: "Please sign in before requesting a service." },
        { status: 401 }
      );
    }

    if (session.user.role !== "CUSTOMER") {
      return NextResponse.json(
        { message: "Only customer accounts can submit service requests." },
        { status: 403 }
      );
    }

    const suspended = await suspendedAccountResponse(session.user.id);
    if (suspended) return suspended;

    const rateLimit = await limitRequest(
      request,
      "booking",
      session.user.id
    );

    if (rateLimit && !rateLimit.success) {
      return NextResponse.json(
        { message: "Too many booking requests. Please try again later." },
        { status: 429, headers: rateLimitHeaders(rateLimit) }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "The request body must contain valid JSON." },
        { status: 400 }
      );
    }

    const parsed = bookingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Please check your booking details and try again.",
          errors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;

    const [hours, minutes] = input.preferredTime.split(":").map(Number);

    // Validate the actual calendar date and 24-hour time.
    const preferredDate = parseUtcNoonDate(input.preferredDate);

    const timeIsValid =
      hours >= 0 &&
      hours <= 23 &&
      minutes >= 0 &&
      minutes <= 59;

    if (!preferredDate || !timeIsValid) {
      return NextResponse.json(
        { message: "Please provide a valid preferred date and time." },
        { status: 400 }
      );
    }

    // Compare date-only values using the business's local calendar date.
    if (input.preferredDate < getTodayInGhana()) {
      return NextResponse.json(
        { message: "The preferred start date cannot be in the past." },
        { status: 400 }
      );
    }

    let preferredEndDate: Date | null = null;
    if (input.preferredEndDate && input.preferredEndDate !== input.preferredDate) {
      const parsedEndDate = parseUtcNoonDate(input.preferredEndDate);
      if (!parsedEndDate) {
        return NextResponse.json(
          { message: "Please provide a valid service end date." },
          { status: 400 }
        );
      }

      if (input.preferredEndDate < input.preferredDate) {
        return NextResponse.json(
          { message: "The service end date cannot be earlier than the start date." },
          { status: 400 }
        );
      }

      const durationDays = getBookingDurationDays(preferredDate, parsedEndDate);
      if (durationDays > MAX_BOOKING_DURATION_DAYS) {
        return NextResponse.json(
          {
            message: `Booking duration cannot exceed ${MAX_BOOKING_DURATION_DAYS} days.`,
          },
          { status: 400 }
        );
      }

      preferredEndDate = parsedEndDate;
    }

    // Never trust service availability based only on the frontend.
    const service = await db.service.findFirst({
      where: {
        id: input.serviceId,
        status: "ACTIVE",
      },
      select: {
        id: true,
        category: true,
      },
    });

    if (!service) {
      return NextResponse.json(
        {
          message: "This service is unavailable. Please choose another.",
        },
        { status: 404 }
      );
    }

    const bookingNumber = `SAMB-${Date.now()}-${randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    let promoValidation: Awaited<ReturnType<typeof validatePromoOrReferralCode>> | null =
      null;

    if (input.promoCode) {
      promoValidation = await validatePromoOrReferralCode({
        rawCode: input.promoCode,
        userId: session.user.id,
        serviceId: service.id,
      });

      if (!promoValidation.valid) {
        return NextResponse.json(
          { message: promoValidation.message },
          { status: 400 }
        );
      }
    }

    const referralConfig =
      promoValidation?.valid && promoValidation.kind === "REFERRAL"
        ? await getReferralConfig()
        : null;

    const booking = await db.$transaction(async (tx) => {
      let resolvedPromoCodeId: string | null = null;
      let resolvedPromoCodeUsed: string | null = null;
      let resolvedDiscountLabel: string | null = null;

      if (promoValidation?.valid) {
        resolvedPromoCodeUsed = promoValidation.code;
        resolvedDiscountLabel = promoValidation.discountLabel;

        if (promoValidation.kind === "PROMO") {
          const promoRow = await tx.promoCode.findUnique({
            where: { id: promoValidation.promoCodeId },
            select: { id: true, maxUses: true, usedCount: true },
          });

          if (
            promoRow &&
            promoRow.maxUses !== null &&
            promoRow.usedCount >= promoRow.maxUses
          ) {
            throw new Error("PROMO_LIMIT_REACHED");
          }

          await tx.promoCode.update({
            where: { id: promoValidation.promoCodeId },
            data: { usedCount: { increment: 1 } },
          });
          resolvedPromoCodeId = promoValidation.promoCodeId;
        } else if (promoValidation.kind === "REFERRAL" && referralConfig) {
          const existingReferral = await tx.referral.findUnique({
            where: { refereeId: session.user.id },
          });
          if (!existingReferral) {
            await tx.referral.create({
              data: {
                referrerId: promoValidation.referrerId,
                refereeId: session.user.id,
                referralCodeUsed: promoValidation.code,
                friendDiscountPercent:
                  referralConfig.referralFriendDiscountPercent,
                referrerRewardAmount: referralConfig.referralRewardGhs,
                status: "PENDING",
              },
            });
            await tx.user.update({
              where: { id: session.user.id },
              data: { referredById: promoValidation.referrerId },
            });
          }
        }
      }

      if (input.saveAddress) {
        const count = await tx.savedAddress.count({
          where: { userId: session.user.id },
        });
        if (count < 12) {
          await tx.savedAddress.create({
            data: {
              userId: session.user.id,
              label: input.saveAddress.label,
              address: input.address,
              isDefault: count === 0,
            },
          });
        }
      }

      return tx.booking.create({
        data: {
          bookingNumber,
          customerId: session.user.id,
          serviceId: service.id,
          preferredDate,
          preferredEndDate,
          preferredTime: input.preferredTime,
          address: input.address,
          propertyType: input.propertyType || null,
          numberOfRooms: input.numberOfRooms ?? null,
          estimatedSize: input.estimatedSize || null,
          specialInstructions: input.specialInstructions || null,
          serviceDetails: (input.serviceDetails as Prisma.JsonObject) ?? undefined,
          status: "PENDING",
          laundryStage:
            service.category === "LAUNDRY" ? "AWAITING_PICKUP" : null,
          promoCodeId: resolvedPromoCodeId,
          promoCodeUsed: resolvedPromoCodeUsed,
          discountLabel: resolvedDiscountLabel,
          useReferralCredit: Boolean(input.useReferralCredit),
        },
        select: {
          id: true,
          bookingNumber: true,
          status: true,
          preferredDate: true,
          preferredEndDate: true,
          preferredTime: true,
          promoCodeUsed: true,
          discountLabel: true,
          createdAt: true,
        },
      });
    });

    return NextResponse.json(
      {
        message: "Your service request has been submitted successfully.",
        booking,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error && error.message === "PROMO_LIMIT_REACHED") {
      return NextResponse.json(
        { message: "This promo code has reached its redemption limit." },
        { status: 400 }
      );
    }
    console.error("Create booking error:", error);

    return NextResponse.json(
      {
        message:
          "Unable to submit your request right now. Please try again.",
      },
      { status: 500 }
    );
  }
}
