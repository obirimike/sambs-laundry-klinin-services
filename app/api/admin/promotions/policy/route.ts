import { z } from "zod";
import { assertAdmin } from "@/lib/admin-guard";
import { apiError, apiSuccess } from "@/lib/api-response";
import { writeAudit } from "@/lib/audit";
import { db } from "@/lib/db";

const policySchema = z.object({
  referralEnabled: z.boolean(),
  referralFriendDiscountPercent: z.coerce.number().int().min(1).max(80),
  referralRewardGhs: z.coerce.number().min(0).max(5000),
});

export async function PATCH(request: Request) {
  const guard = await assertAdmin(request);
  if (guard.response) return guard.response;

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiError(400, "INVALID_JSON", "Invalid JSON body.");
    }

    const parsed = policySchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        "Please check the referral program settings.",
        parsed.error.flatten().fieldErrors
      );
    }

    const updated = await db.$transaction(async (tx) => {
      const policy = await tx.bookingPolicy.upsert({
        where: { id: "default" },
        create: {
          id: "default",
          referralEnabled: parsed.data.referralEnabled,
          referralFriendDiscountPercent: parsed.data.referralFriendDiscountPercent,
          referralRewardGhs: parsed.data.referralRewardGhs,
          updatedById: guard.session.user.id,
        },
        update: {
          referralEnabled: parsed.data.referralEnabled,
          referralFriendDiscountPercent: parsed.data.referralFriendDiscountPercent,
          referralRewardGhs: parsed.data.referralRewardGhs,
          updatedById: guard.session.user.id,
        },
      });

      await writeAudit(tx, {
        actorId: guard.session.user.id,
        action: "REFERRAL_POLICY_UPDATED",
        entityType: "BOOKING_POLICY",
        entityId: "default",
        reason: "Updated referral discount and credit settings",
        changes: {
          after: parsed.data,
        },
      });

      return policy;
    });

    return apiSuccess("Referral program settings saved.", {
      referralConfig: {
        referralEnabled: updated.referralEnabled,
        referralFriendDiscountPercent: updated.referralFriendDiscountPercent,
        referralRewardGhs: Number(updated.referralRewardGhs),
      },
    });
  } catch (error) {
    console.error("Failed to update referral policy:", error);
    return apiError(500, "SERVER_ERROR", "Unable to save referral settings.");
  }
}
