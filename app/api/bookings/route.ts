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

    const booking = await db.booking.create({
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
      },
      select: {
        id: true,
        bookingNumber: true,
        status: true,
        preferredDate: true,
        preferredEndDate: true,
        preferredTime: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        message: "Your service request has been submitted successfully.",
        booking,
      },
      { status: 201 }
    );
  } catch (error) {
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
