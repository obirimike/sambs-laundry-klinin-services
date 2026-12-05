export type BookingPolicyDTO = {
  allowCustomerReschedule: boolean;
  rescheduleCutoffHours: number;
  allowCustomerCancel: boolean;
  cancellationCutoffHours: number;
  updatedAt?: string;
  updatedByName?: string | null;
};

export const DEFAULT_BOOKING_POLICY: BookingPolicyDTO = {
  allowCustomerReschedule: true,
  rescheduleCutoffHours: 24,
  allowCustomerCancel: true,
  cancellationCutoffHours: 24,
};

/**
 * Computes the scheduled start timestamp in UTC (Ghana is UTC+0 year-round)
 * from preferredDate (Date or ISO) and preferredTime ("HH:MM").
 */
export function getScheduledStartUtc(
  preferredDate: Date | string,
  preferredTime: string
): Date | null {
  const baseDate =
    typeof preferredDate === "string" ? new Date(preferredDate) : preferredDate;
  if (Number.isNaN(baseDate.getTime())) return null;

  const match = preferredTime?.match(/^(\d{2}):(\d{2})$/);
  const hours = match ? Number(match[1]) : 9;
  const minutes = match ? Number(match[2]) : 0;

  return new Date(
    Date.UTC(
      baseDate.getUTCFullYear(),
      baseDate.getUTCMonth(),
      baseDate.getUTCDate(),
      hours,
      minutes,
      0
    )
  );
}

export type PolicyEvaluationResult = {
  hoursUntilStart: number | null;
  canReschedule: boolean;
  rescheduleBlockedReason: string | null;
  canCancel: boolean;
  cancelBlockedReason: string | null;
};

export function evaluateCustomerBookingPolicy({
  status,
  preferredDate,
  preferredTime,
  policy,
  now = new Date(),
}: {
  status: string;
  preferredDate: Date | string;
  preferredTime: string;
  policy: BookingPolicyDTO;
  now?: Date;
}): PolicyEvaluationResult {
  const scheduledStart = getScheduledStartUtc(preferredDate, preferredTime);
  const hoursUntilStart = scheduledStart
    ? (scheduledStart.getTime() - now.getTime()) / (1000 * 60 * 60)
    : null;

  const statusEditable = status === "PENDING" || status === "CONFIRMED";

  let canReschedule = statusEditable && policy.allowCustomerReschedule;
  let rescheduleBlockedReason: string | null = null;

  if (!statusEditable) {
    rescheduleBlockedReason =
      "Rescheduling is only available before service work starts.";
  } else if (!policy.allowCustomerReschedule) {
    rescheduleBlockedReason =
      "Self-service rescheduling is currently disabled by administrator policy. Please message our team for assistance.";
  } else if (
    policy.rescheduleCutoffHours > 0 &&
    hoursUntilStart !== null &&
    hoursUntilStart < policy.rescheduleCutoffHours
  ) {
    canReschedule = false;
    rescheduleBlockedReason = `Rescheduling closes ${policy.rescheduleCutoffHours} hour${
      policy.rescheduleCutoffHours === 1 ? "" : "s"
    } before the scheduled start time. Please send us a message below to request an urgent change.`;
  }

  let canCancel = statusEditable && policy.allowCustomerCancel;
  let cancelBlockedReason: string | null = null;

  if (!statusEditable) {
    cancelBlockedReason =
      "Cancellation is only available before service work starts.";
  } else if (!policy.allowCustomerCancel) {
    cancelBlockedReason =
      "Self-service cancellation is currently disabled by administrator policy. Please message our team for assistance.";
  } else if (
    policy.cancellationCutoffHours > 0 &&
    hoursUntilStart !== null &&
    hoursUntilStart < policy.cancellationCutoffHours
  ) {
    canCancel = false;
    cancelBlockedReason = `Self-service cancellation closes ${policy.cancellationCutoffHours} hour${
      policy.cancellationCutoffHours === 1 ? "" : "s"
    } before the scheduled start time. Please message our team to request assistance.`;
  }

  return {
    hoursUntilStart,
    canReschedule,
    rescheduleBlockedReason,
    canCancel,
    cancelBlockedReason,
  };
}
