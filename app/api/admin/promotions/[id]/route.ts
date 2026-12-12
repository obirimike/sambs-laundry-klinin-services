import { z } from "zod";
import { assertAdmin } from "@/lib/admin-guard";
import { apiError, apiSuccess } from "@/lib/api-response";
import { writeAudit } from "@/lib/audit";
import { db } from "@/lib/db";

const updatePromoSchema = z.object({
  description: z.string().trim().max(300).optional().nullable(),
  discountType: z.enum(["PERCENTAGE", "FIXED_GHS"]).optional(),
  discountValue: z.coerce.number().positive().optional(),
  minOrderAmount: z.coerce.number().nonnegative().optional().nullable(),
  maxUses: z.coerce.number().int().positive().optional().nullable(),
  firstTimeOnly: z.boolean().optional(),
  isActive: z.boolean().optional(),
  startsAt: z.string().datetime().optional().nullable(),
  expiresAt: z.string().datetime().optional().nullable(),
  showAsBanner: z.boolean().optional(),
  bannerTitle: z.string().trim().max(120).optional().nullable(),
  bannerText: z.string().trim().max(500).optional().nullable(),
  serviceIds: z.array(z.string().uuid()).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await assertAdmin(request);
  if (guard.response) return guard.response;

  try {
    const { id } = await context.params;
    const existing = await db.promoCode.findUnique({ where: { id } });
    if (!existing) {
      return apiError(404, "NOT_FOUND", "Promo code not found.");
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiError(400, "INVALID_JSON", "Invalid JSON payload.");
    }

    const parsed = updatePromoSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        "Please check the promo update values.",
        parsed.error.flatten().fieldErrors
      );
    }

    const d = parsed.data;
    const nextType = d.discountType ?? existing.discountType;
    const nextVal = d.discountValue ?? Number(existing.discountValue);
    if (nextType === "PERCENTAGE" && nextVal > 100) {
      return apiError(
        400,
        "INVALID_DISCOUNT",
        "Percentage discounts cannot exceed 100%."
      );
    }

    const updated = await db.$transaction(async (tx) => {
      if (d.serviceIds !== undefined) {
        await tx.promoCodeService.deleteMany({ where: { promoCodeId: id } });
        const uniqueIds = Array.from(new Set(d.serviceIds));
        if (uniqueIds.length > 0) {
          await tx.promoCodeService.createMany({
            data: uniqueIds.map((serviceId) => ({ promoCodeId: id, serviceId })),
          });
        }
      }

      const promo = await tx.promoCode.update({
        where: { id },
        data: {
          description:
            d.description !== undefined ? d.description || null : existing.description,
          discountType: d.discountType ?? existing.discountType,
          discountValue:
            d.discountValue !== undefined ? d.discountValue : existing.discountValue,
          minOrderAmount:
            d.minOrderAmount !== undefined ? d.minOrderAmount : existing.minOrderAmount,
          maxUses: d.maxUses !== undefined ? d.maxUses : existing.maxUses,
          firstTimeOnly: d.firstTimeOnly ?? existing.firstTimeOnly,
          isActive: d.isActive ?? existing.isActive,
          startsAt:
            d.startsAt !== undefined
              ? d.startsAt
                ? new Date(d.startsAt)
                : null
              : existing.startsAt,
          expiresAt:
            d.expiresAt !== undefined
              ? d.expiresAt
                ? new Date(d.expiresAt)
                : null
              : existing.expiresAt,
          showAsBanner: d.showAsBanner ?? existing.showAsBanner,
          bannerTitle:
            d.bannerTitle !== undefined ? d.bannerTitle || null : existing.bannerTitle,
          bannerText:
            d.bannerText !== undefined ? d.bannerText || null : existing.bannerText,
        },
      });

      await writeAudit(tx, {
        actorId: guard.session.user.id,
        action: "PROMO_CODE_UPDATED",
        entityType: "PROMO_CODE",
        entityId: id,
        reason: `Updated promo code ${promo.code}`,
        changes: {
          before: { isActive: existing.isActive, showAsBanner: existing.showAsBanner },
          after: { isActive: promo.isActive, showAsBanner: promo.showAsBanner },
        },
      });

      return promo;
    });

    return apiSuccess(`Promo code ${updated.code} updated.`, {
      promotion: updated,
    });
  } catch (error) {
    console.error("Failed to update promo code:", error);
    return apiError(500, "SERVER_ERROR", "Unable to update promo code.");
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await assertAdmin(request);
  if (guard.response) return guard.response;

  try {
    const { id } = await context.params;
    const existing = await db.promoCode.findUnique({ where: { id } });
    if (!existing) {
      return apiError(404, "NOT_FOUND", "Promo code not found.");
    }

    await db.$transaction(async (tx) => {
      await writeAudit(tx, {
        actorId: guard.session.user.id,
        action: "PROMO_CODE_DELETED",
        entityType: "PROMO_CODE",
        entityId: id,
        reason: `Deleted promo code ${existing.code}`,
        changes: {
          before: { code: existing.code },
        },
      });
      await tx.promoCode.delete({ where: { id } });
    });

    return apiSuccess(`Promo code ${existing.code} removed.`);
  } catch (error) {
    console.error("Failed to delete promo code:", error);
    return apiError(500, "SERVER_ERROR", "Unable to delete promo code.");
  }
}
