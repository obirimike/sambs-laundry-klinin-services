import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { assertAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { getBookingPolicy } from "@/lib/booking-policy";

const updatePolicySchema = z.object({
  allowCustomerReschedule: z.boolean(),
  rescheduleCutoffHours: z.number().int().min(0).max(720),
  allowCustomerCancel: z.boolean(),
  cancellationCutoffHours: z.number().int().min(0).max(720),
  reason: z.string().trim().max(500).optional(),
});

export async function GET(req: NextRequest) {
  const guard = await assertAdmin(req);
  if (guard.response) return guard.response;

  const policy = await getBookingPolicy();
  return NextResponse.json({ policy });
}

export async function PATCH(req: NextRequest) {
  const guard = await assertAdmin(req);
  if (guard.response) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = updatePolicySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Please provide valid booking policy values (0 to 720 hours).",
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 422 }
    );
  }

  const input = parsed.data;
  const previous = await getBookingPolicy();

  const updated = await db.$transaction(async (tx) => {
    const saved = await tx.bookingPolicy.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        allowCustomerReschedule: input.allowCustomerReschedule,
        rescheduleCutoffHours: input.rescheduleCutoffHours,
        allowCustomerCancel: input.allowCustomerCancel,
        cancellationCutoffHours: input.cancellationCutoffHours,
        updatedById: guard.session.user.id,
      },
      update: {
        allowCustomerReschedule: input.allowCustomerReschedule,
        rescheduleCutoffHours: input.rescheduleCutoffHours,
        allowCustomerCancel: input.allowCustomerCancel,
        cancellationCutoffHours: input.cancellationCutoffHours,
        updatedById: guard.session.user.id,
      },
      include: {
        updatedBy: { select: { name: true } },
      },
    });

    await writeAudit(tx, {
      actorId: guard.session.user.id,
      action: "UPDATE_BOOKING_POLICY",
      entityType: "BookingPolicy",
      entityId: "default",
      reason:
        input.reason ||
        `Reschedule=${input.allowCustomerReschedule} (${input.rescheduleCutoffHours}h), Cancel=${input.allowCustomerCancel} (${input.cancellationCutoffHours}h)`,
      changes: {
        before: previous,
        after: {
          allowCustomerReschedule: saved.allowCustomerReschedule,
          rescheduleCutoffHours: saved.rescheduleCutoffHours,
          allowCustomerCancel: saved.allowCustomerCancel,
          cancellationCutoffHours: saved.cancellationCutoffHours,
        },
      },
    });

    return saved;
  });

  return NextResponse.json({
    message: "Booking reschedule and cancellation policy updated.",
    policy: {
      allowCustomerReschedule: updated.allowCustomerReschedule,
      rescheduleCutoffHours: updated.rescheduleCutoffHours,
      allowCustomerCancel: updated.allowCustomerCancel,
      cancellationCutoffHours: updated.cancellationCutoffHours,
      updatedAt: updated.updatedAt.toISOString(),
      updatedByName: updated.updatedBy?.name ?? null,
    },
  });
}
