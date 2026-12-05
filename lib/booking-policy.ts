import "server-only";
import { db } from "@/lib/db";
import {
  DEFAULT_BOOKING_POLICY,
  type BookingPolicyDTO,
} from "@/lib/booking-policy-shared";

export async function getBookingPolicy(): Promise<BookingPolicyDTO> {
  try {
    const row = await db.bookingPolicy.findUnique({
      where: { id: "default" },
      include: {
        updatedBy: { select: { name: true } },
      },
    });

    if (!row) {
      return DEFAULT_BOOKING_POLICY;
    }

    return {
      allowCustomerReschedule: row.allowCustomerReschedule,
      rescheduleCutoffHours: row.rescheduleCutoffHours,
      allowCustomerCancel: row.allowCustomerCancel,
      cancellationCutoffHours: row.cancellationCutoffHours,
      updatedAt: row.updatedAt.toISOString(),
      updatedByName: row.updatedBy?.name ?? null,
    };
  } catch (error) {
    console.warn("Unable to load booking policy, using defaults:", error);
    return DEFAULT_BOOKING_POLICY;
  }
}
