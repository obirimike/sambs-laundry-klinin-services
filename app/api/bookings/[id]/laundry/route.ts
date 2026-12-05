import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { suspendedAccountResponse } from "@/lib/account-access";
import { writeAudit } from "@/lib/audit";
import {
  getLaundryStageMeta,
  parseLaundryItems,
  parseLaundryStageHistory,
  type LaundryStageHistoryEntry,
  type LaundryStageValue,
} from "@/lib/laundry-logistics";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const LAUNDRY_STAGE_VALUES = [
  "AWAITING_PICKUP",
  "PICKED_UP",
  "WASHING_TREATING",
  "IRONING_PACKAGING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
] as const;

const checklistItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(160),
  quantity: z.number().int().min(1).max(999),
  notes: z.string().trim().max(300).optional(),
  pickedUpVerified: z.boolean(),
  deliveredVerified: z.boolean(),
});

const patchLaundrySchema = z.object({
  laundryStage: z.enum(LAUNDRY_STAGE_VALUES).optional(),
  laundryBagCount: z.number().int().min(0).max(500).nullable().optional(),
  laundryTagCodes: z.string().trim().max(300).nullable().optional(),
  laundryItems: z.array(checklistItemSchema).max(100).optional(),
  note: z.string().trim().max(500).optional(),
});

async function loadBookingAccess(bookingId: string, userId: string, role?: string) {
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      bookingNumber: true,
      customerId: true,
      supervisorId: true,
      status: true,
      laundryStage: true,
      laundryBagCount: true,
      laundryTagCodes: true,
      laundryItems: true,
      laundryStageHistory: true,
      service: {
        select: {
          name: true,
          category: true,
        },
      },
      assignments: {
        where: { isActive: true },
        select: {
          staffId: true,
        },
      },
    },
  });

  if (!booking) return { booking: null, canRead: false, canWrite: false };

  const isAdmin = role === "ADMIN";
  const isAssignedSupervisor =
    role === "SUPERVISOR" && booking.supervisorId === userId;
  const isAssignedStaff =
    role === "STAFF" &&
    booking.assignments.some((a) => a.staffId === userId);
  const isCustomerOwner = booking.customerId === userId;

  return {
    booking,
    canRead: isAdmin || isAssignedSupervisor || isAssignedStaff || isCustomerOwner,
    canWrite: isAdmin || isAssignedSupervisor || isAssignedStaff,
  };
}

export async function GET(_request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { booking, canRead } = await loadBookingAccess(
    id,
    session.user.id,
    session.user.role
  );

  if (!booking) {
    return NextResponse.json({ message: "Booking not found." }, { status: 404 });
  }

  if (!canRead) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  if (booking.service.category !== "LAUNDRY") {
    return NextResponse.json(
      { message: "Laundry tracking applies only to laundry bookings." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    laundry: {
      laundryStage: booking.laundryStage ?? "AWAITING_PICKUP",
      laundryBagCount: booking.laundryBagCount,
      laundryTagCodes: booking.laundryTagCodes,
      laundryItems: parseLaundryItems(booking.laundryItems),
      laundryStageHistory: parseLaundryStageHistory(booking.laundryStageHistory),
    },
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const suspended = await suspendedAccountResponse(session.user.id);
    if (suspended) return suspended;

    const { id } = await context.params;
    const { booking, canWrite } = await loadBookingAccess(
      id,
      session.user.id,
      session.user.role
    );

    if (!booking) {
      return NextResponse.json({ message: "Booking not found." }, { status: 404 });
    }

    if (!canWrite) {
      return NextResponse.json(
        { message: "Only assigned staff, supervisor, or admin can update laundry logistics." },
        { status: 403 }
      );
    }

    if (booking.service.category !== "LAUNDRY") {
      return NextResponse.json(
        { message: "Laundry tracking applies only to laundry bookings." },
        { status: 400 }
      );
    }

    if (booking.status === "CANCELLED") {
      return NextResponse.json(
        { message: "Cancelled bookings cannot update laundry logistics." },
        { status: 409 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = patchLaundrySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Please check your laundry tracking entries.",
          errors: parsed.error.flatten().fieldErrors,
        },
        { status: 422 }
      );
    }

    const input = parsed.data;
    const actorName = session.user.name || session.user.email || "SAMB's Team";
    const existingHistory = parseLaundryStageHistory(booking.laundryStageHistory);
    const currentStage = (booking.laundryStage ?? "AWAITING_PICKUP") as LaundryStageValue;
    const nextStage = input.laundryStage ?? currentStage;
    const stageChanged =
      input.laundryStage !== undefined &&
      input.laundryStage !== booking.laundryStage;

    const updatedHistory: LaundryStageHistoryEntry[] = stageChanged
      ? [
          ...existingHistory,
          {
            stage: nextStage,
            changedAt: new Date().toISOString(),
            actorName,
            note: input.note?.trim() || undefined,
          },
        ]
      : existingHistory;

    const nextItems =
      input.laundryItems !== undefined
        ? input.laundryItems
        : parseLaundryItems(booking.laundryItems);

    const updated = await db.$transaction(async (tx) => {
      const saved = await tx.booking.update({
        where: { id },
        data: {
          ...(input.laundryStage !== undefined
            ? { laundryStage: input.laundryStage }
            : {}),
          ...(input.laundryBagCount !== undefined
            ? { laundryBagCount: input.laundryBagCount }
            : {}),
          ...(input.laundryTagCodes !== undefined
            ? { laundryTagCodes: input.laundryTagCodes?.trim() || null }
            : {}),
          ...(input.laundryItems !== undefined
            ? {
                laundryItems: input.laundryItems as unknown as Prisma.InputJsonValue,
              }
            : {}),
          ...(stageChanged
            ? {
                laundryStageHistory:
                  updatedHistory as unknown as Prisma.InputJsonValue,
              }
            : {}),
        },
        select: {
          laundryStage: true,
          laundryBagCount: true,
          laundryTagCodes: true,
          laundryItems: true,
          laundryStageHistory: true,
        },
      });

      await writeAudit(tx, {
        actorId: session.user.id,
        action: stageChanged
          ? "LAUNDRY_STAGE_UPDATED"
          : "LAUNDRY_CHECKLIST_UPDATED",
        entityType: "BOOKING",
        entityId: id,
        reason:
          input.note?.trim() ||
          (stageChanged
            ? `Laundry stage set to ${getLaundryStageMeta(nextStage).label}`
            : "Updated laundry bag tags or garment checklist"),
        changes: {
          before: {
            laundryStage: booking.laundryStage,
            laundryBagCount: booking.laundryBagCount,
            laundryTagCodes: booking.laundryTagCodes,
          },
          after: {
            laundryStage: saved.laundryStage,
            laundryBagCount: saved.laundryBagCount,
            laundryTagCodes: saved.laundryTagCodes,
            itemCount: nextItems.length,
          },
        },
      });

      return saved;
    });

    if (stageChanged) {
      const meta = getLaundryStageMeta(nextStage);
      try {
        await db.notification.create({
          data: {
            userId: booking.customerId,
            title: `Laundry Update: ${meta.label}`,
            message: `Your laundry booking #${booking.bookingNumber} is now "${meta.label}".${
              input.note?.trim() ? ` Note: ${input.note.trim()}` : ""
            }`,
            type: "BOOKING_UPDATE",
          },
        });
      } catch (err) {
        console.error("Failed to create laundry stage notification:", err);
      }
    }

    return NextResponse.json({
      message: stageChanged
        ? `Laundry stage updated to ${getLaundryStageMeta(nextStage).label}.`
        : "Laundry bag tags and garment checklist saved.",
      laundry: {
        laundryStage: updated.laundryStage ?? "AWAITING_PICKUP",
        laundryBagCount: updated.laundryBagCount,
        laundryTagCodes: updated.laundryTagCodes,
        laundryItems: parseLaundryItems(updated.laundryItems),
        laundryStageHistory: parseLaundryStageHistory(updated.laundryStageHistory),
      },
    });
  } catch (error) {
    console.error("Update laundry logistics error:", error);
    return NextResponse.json(
      { message: "Unable to save laundry tracking details." },
      { status: 500 }
    );
  }
}
