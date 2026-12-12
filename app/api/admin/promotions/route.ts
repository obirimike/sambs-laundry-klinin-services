import { z } from "zod";
import { assertAdmin } from "@/lib/admin-guard";
import { apiError, apiSuccess } from "@/lib/api-response";
import { writeAudit } from "@/lib/audit";
import { db } from "@/lib/db";
import { getReferralConfig } from "@/lib/promotions";

const promoSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "Promo code must be at least 3 characters.")
    .max(40)
    .transform((v) => v.toUpperCase().replace(/\s+/g, "")),
  description: z.string().trim().max(300).optional().nullable(),
  discountType: z.enum(["PERCENTAGE", "FIXED_GHS"]),
  discountValue: z.coerce.number().positive("Discount value must be greater than zero."),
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

export async function GET(request: Request) {
  const guard = await assertAdmin(request);
  if (guard.response) return guard.response;

  try {
    const [promos, services, referrals, referralConfig] = await Promise.all([
      db.promoCode.findMany({
        orderBy: [{ createdAt: "desc" }],
        include: {
          services: {
            include: {
              service: {
                select: { id: true, name: true, slug: true, category: true },
              },
            },
          },
          _count: {
            select: { bookings: true, quotes: true },
          },
        },
      }),
      db.service.findMany({
        where: { status: "ACTIVE" },
        select: { id: true, name: true, slug: true, category: true },
        orderBy: [{ category: "asc" }, { name: "asc" }],
      }),
      db.referral.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
        include: {
          referrer: { select: { id: true, name: true, email: true } },
          referee: { select: { id: true, name: true, email: true } },
        },
      }),
      getReferralConfig(),
    ]);

    return apiSuccess("Promotions loaded.", {
      promotions: promos.map((p) => ({
        ...p,
        discountValue: Number(p.discountValue),
        minOrderAmount: p.minOrderAmount ? Number(p.minOrderAmount) : null,
        startsAt: p.startsAt ? p.startsAt.toISOString() : null,
        expiresAt: p.expiresAt ? p.expiresAt.toISOString() : null,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
        targetServices: p.services.map((s) => s.service),
      })),
      services,
      referrals: referrals.map((r) => ({
        ...r,
        friendDiscountPercent: Number(r.friendDiscountPercent),
        referrerRewardAmount: Number(r.referrerRewardAmount),
        createdAt: r.createdAt.toISOString(),
        rewardedAt: r.rewardedAt ? r.rewardedAt.toISOString() : null,
      })),
      referralConfig,
    });
  } catch (error) {
    console.error("Failed to fetch promotions:", error);
    return apiError(500, "SERVER_ERROR", "Unable to load promotions right now.");
  }
}

export async function POST(request: Request) {
  const guard = await assertAdmin(request);
  if (guard.response) return guard.response;

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiError(400, "INVALID_JSON", "Invalid JSON payload.");
    }

    const parsed = promoSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        "Please check the promotion fields.",
        parsed.error.flatten().fieldErrors
      );
    }

    const data = parsed.data;
    if (data.discountType === "PERCENTAGE" && data.discountValue > 100) {
      return apiError(
        400,
        "INVALID_DISCOUNT",
        "Percentage discounts cannot exceed 100%."
      );
    }

    const existing = await db.promoCode.findUnique({
      where: { code: data.code },
      select: { id: true },
    });

    if (existing) {
      return apiError(
        409,
        "DUPLICATE_CODE",
        `Promo code ${data.code} already exists.`
      );
    }

    const serviceIds = Array.from(new Set(data.serviceIds ?? []));

    const created = await db.$transaction(async (tx) => {
      const promo = await tx.promoCode.create({
        data: {
          code: data.code,
          description: data.description || null,
          discountType: data.discountType,
          discountValue: data.discountValue,
          minOrderAmount: data.minOrderAmount ?? null,
          maxUses: data.maxUses ?? null,
          firstTimeOnly: data.firstTimeOnly ?? false,
          isActive: data.isActive ?? true,
          startsAt: data.startsAt ? new Date(data.startsAt) : null,
          expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
          showAsBanner: data.showAsBanner ?? false,
          bannerTitle: data.bannerTitle || null,
          bannerText: data.bannerText || null,
          createdById: guard.session.user.id,
          services:
            serviceIds.length > 0
              ? {
                  create: serviceIds.map((serviceId) => ({ serviceId })),
                }
              : undefined,
        },
      });

      await writeAudit(tx, {
        actorId: guard.session.user.id,
        action: "PROMO_CODE_CREATED",
        entityType: "PROMO_CODE",
        entityId: promo.id,
        reason: `Created promo code ${promo.code}`,
        changes: {
          after: {
            code: promo.code,
            discountType: promo.discountType,
            discountValue: promo.discountValue.toString(),
            showAsBanner: promo.showAsBanner,
            targetServiceCount: serviceIds.length,
          },
        },
      });

      return promo;
    });

    return apiSuccess(
      `Promo code ${created.code} created successfully.`,
      { promotion: created },
      201
    );
  } catch (error) {
    console.error("Failed to create promo code:", error);
    return apiError(500, "SERVER_ERROR", "Unable to create this promo code.");
  }
}
