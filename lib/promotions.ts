import "server-only";
import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/audit";

const REFERRAL_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateRandomCode(length = 6): string {
  const bytes = randomBytes(length);
  let code = "";
  for (let i = 0; i < length; i += 1) {
    code += REFERRAL_ALPHABET[bytes[i] % REFERRAL_ALPHABET.length];
  }
  return `SAMB-${code}`;
}

export async function ensureUserReferralCode(userId: string): Promise<string> {
  const existing = await db.user.findUnique({
    where: { id: userId },
    select: { referralCode: true },
  });

  if (existing?.referralCode) {
    return existing.referralCode;
  }

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = generateRandomCode(6);
    try {
      const updated = await db.user.update({
        where: { id: userId },
        data: { referralCode: candidate },
        select: { referralCode: true },
      });
      if (updated.referralCode) return updated.referralCode;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        continue;
      }
      throw error;
    }
  }

  const fallback = `SAMB-${randomBytes(4).toString("hex").toUpperCase()}`;
  const updated = await db.user.update({
    where: { id: userId },
    data: { referralCode: fallback },
    select: { referralCode: true },
  });
  return updated.referralCode ?? fallback;
}

export type ReferralConfig = {
  referralEnabled: boolean;
  referralFriendDiscountPercent: number;
  referralRewardGhs: number;
};

export async function getReferralConfig(): Promise<ReferralConfig> {
  try {
    const policy = await db.bookingPolicy.findUnique({
      where: { id: "default" },
      select: {
        referralEnabled: true,
        referralFriendDiscountPercent: true,
        referralRewardGhs: true,
      },
    });

    if (!policy) {
      return {
        referralEnabled: true,
        referralFriendDiscountPercent: 10,
        referralRewardGhs: 20,
      };
    }

    return {
      referralEnabled: policy.referralEnabled,
      referralFriendDiscountPercent: policy.referralFriendDiscountPercent,
      referralRewardGhs: Number(policy.referralRewardGhs),
    };
  } catch {
    return {
      referralEnabled: true,
      referralFriendDiscountPercent: 10,
      referralRewardGhs: 20,
    };
  }
}

export function formatPromoDiscountBadge(
  discountType: "PERCENTAGE" | "FIXED_GHS",
  discountValue: number | string
): string {
  const numeric = Number(discountValue);
  if (discountType === "PERCENTAGE") {
    return `${numeric % 1 === 0 ? numeric.toFixed(0) : numeric.toFixed(2)}% OFF`;
  }
  return `GHS ${numeric.toFixed(2)} OFF`;
}

export type ActiveServiceBanner = {
  id: string;
  code: string;
  discountType: "PERCENTAGE" | "FIXED_GHS";
  discountValue: number;
  discountBadge: string;
  bannerTitle: string;
  bannerText: string;
  firstTimeOnly: boolean;
  expiresAt: string | null;
  targetServices: Array<{
    id: string;
    name: string;
    slug: string;
    category: string;
  }>;
};

export async function getActiveServiceBanners(
  serviceId?: string
): Promise<ActiveServiceBanner[]> {
  try {
    const now = new Date();
    const promos = await db.promoCode.findMany({
      where: {
        isActive: true,
        showAsBanner: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        ],
        ...(serviceId
          ? {
              OR: [
                { services: { some: { serviceId } } },
                { services: { none: {} } },
              ],
            }
          : {}),
      },
      include: {
        services: {
          include: {
            service: {
              select: {
                id: true,
                name: true,
                slug: true,
                category: true,
                status: true,
              },
            },
          },
        },
      },
      orderBy: [{ updatedAt: "desc" }],
    });

    return promos
      .filter((promo) => promo.maxUses === null || promo.usedCount < promo.maxUses)
      .map((promo) => {
        const discountValue = Number(promo.discountValue);
        const discountBadge = formatPromoDiscountBadge(
          promo.discountType,
          discountValue
        );
        const activeTargetServices = promo.services
          .map((link) => link.service)
          .filter((svc) => svc.status === "ACTIVE")
          .map(({ id, name, slug, category }) => ({ id, name, slug, category }));

        return {
          id: promo.id,
          code: promo.code,
          discountType: promo.discountType,
          discountValue,
          discountBadge,
          bannerTitle:
            promo.bannerTitle?.trim() || `${discountBadge} Special Offer`,
          bannerText:
            promo.bannerText?.trim() ||
            promo.description?.trim() ||
            `Use code ${promo.code} when booking${
              activeTargetServices.length === 1
                ? ` ${activeTargetServices[0].name}`
                : ""
            } to claim ${discountBadge.toLowerCase()}.`,
          firstTimeOnly: promo.firstTimeOnly,
          expiresAt: promo.expiresAt ? promo.expiresAt.toISOString() : null,
          targetServices: activeTargetServices,
        };
      })
      .filter((banner) => {
        if (!serviceId) return true;
        return (
          banner.targetServices.length === 0 ||
          banner.targetServices.some((s) => s.id === serviceId)
        );
      });
  } catch (error) {
    console.warn("Unable to load active promo banners:", error);
    return [];
  }
}

export type PromoValidationResult =
  | {
      valid: true;
      kind: "PROMO";
      promoCodeId: string;
      code: string;
      discountType: "PERCENTAGE" | "FIXED_GHS";
      discountValue: number;
      discountLabel: string;
      minOrderAmount: number | null;
      description: string | null;
    }
  | {
      valid: true;
      kind: "REFERRAL";
      referrerId: string;
      referrerName: string;
      code: string;
      discountPercent: number;
      discountLabel: string;
      description: string;
    }
  | {
      valid: false;
      message: string;
    };

export async function validatePromoOrReferralCode({
  rawCode,
  userId,
  serviceId,
}: {
  rawCode: string;
  userId: string;
  serviceId?: string;
}): Promise<PromoValidationResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { valid: false, message: "Please enter a promo or referral code." };
  }

  const now = new Date();
  const promo = await db.promoCode.findUnique({
    where: { code },
    include: {
      services: {
        include: {
          service: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (promo) {
    if (!promo.isActive) {
      return { valid: false, message: "This promo code is currently inactive." };
    }
    if (promo.startsAt && promo.startsAt > now) {
      return {
        valid: false,
        message: "This promo code is not active yet.",
      };
    }
    if (promo.expiresAt && promo.expiresAt <= now) {
      return { valid: false, message: "This promo code has expired." };
    }
    if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) {
      return {
        valid: false,
        message: "This promo code has reached its redemption limit.",
      };
    }

    if (promo.services.length > 0 && serviceId) {
      const allowedIds = promo.services.map((s) => s.serviceId);
      if (!allowedIds.includes(serviceId)) {
        const names = promo.services.map((s) => s.service.name).join(", ");
        return {
          valid: false,
          message: `Code ${promo.code} applies only to: ${names}.`,
        };
      }
    }

    if (promo.firstTimeOnly) {
      const priorBookings = await db.booking.count({
        where: {
          customerId: userId,
          status: { not: "CANCELLED" },
        },
      });
      if (priorBookings > 0) {
        return {
          valid: false,
          message: `Code ${promo.code} is valid only for first-time bookings.`,
        };
      }
    }

    const discountValue = Number(promo.discountValue);
    const minOrderAmount = promo.minOrderAmount
      ? Number(promo.minOrderAmount)
      : null;
    const discountLabel = formatPromoDiscountBadge(
      promo.discountType,
      discountValue
    );

    return {
      valid: true,
      kind: "PROMO",
      promoCodeId: promo.id,
      code: promo.code,
      discountType: promo.discountType,
      discountValue,
      discountLabel,
      minOrderAmount,
      description: promo.description || discountLabel,
    };
  }

  // Otherwise check if code is a referral code
  const referralConfig = await getReferralConfig();
  if (!referralConfig.referralEnabled) {
    return {
      valid: false,
      message: "Invalid or unrecognized promo code.",
    };
  }

  const referrer = await db.user.findUnique({
    where: { referralCode: code },
    select: { id: true, name: true, accountStatus: true },
  });

  if (!referrer || referrer.accountStatus !== "ACTIVE") {
    return {
      valid: false,
      message: "Promo or referral code not found.",
    };
  }

  if (referrer.id === userId) {
    return {
      valid: false,
      message: "You cannot apply your own referral code.",
    };
  }

  const customerPriorBookings = await db.booking.count({
    where: {
      customerId: userId,
      status: { not: "CANCELLED" },
    },
  });

  if (customerPriorBookings > 0) {
    return {
      valid: false,
      message: "Referral friend discounts are only available on a first booking.",
    };
  }

  const existingReferral = await db.referral.findUnique({
    where: { refereeId: userId },
    select: { referrerId: true },
  });

  if (existingReferral && existingReferral.referrerId !== referrer.id) {
    return {
      valid: false,
      message: "Another referral invite is already linked to your account.",
    };
  }

  return {
    valid: true,
    kind: "REFERRAL",
    referrerId: referrer.id,
    referrerName: referrer.name,
    code,
    discountPercent: referralConfig.referralFriendDiscountPercent,
    discountLabel: `${referralConfig.referralFriendDiscountPercent}% OFF (Referral from ${referrer.name.split(" ")[0]})`,
    description: `${referralConfig.referralFriendDiscountPercent}% friend discount applied to your first booking quote.`,
  };
}

export async function computeQuoteDiscounts({
  bookingId,
  subtotalPesewas,
}: {
  bookingId: string;
  subtotalPesewas: number;
}): Promise<{
  subtotalAmount: string;
  discountAmount: string;
  finalAmount: string;
  discountDescription: string | null;
  appliedPromoCodeId: string | null;
  appliedReferralCredit: string;
}> {
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      customerId: true,
      serviceId: true,
      promoCodeId: true,
      promoCodeUsed: true,
      useReferralCredit: true,
      customer: {
        select: {
          referralCreditBalance: true,
          referralRecord: {
            select: {
              id: true,
              status: true,
              friendDiscountPercent: true,
              referralCodeUsed: true,
            },
          },
        },
      },
      promoCode: {
        include: {
          services: { select: { serviceId: true } },
        },
      },
    },
  });

  const subtotalGhs = (subtotalPesewas / 100).toFixed(2);
  if (!booking || subtotalPesewas <= 0) {
    return {
      subtotalAmount: subtotalGhs,
      discountAmount: "0.00",
      finalAmount: subtotalGhs,
      discountDescription: null,
      appliedPromoCodeId: null,
      appliedReferralCredit: "0.00",
    };
  }

  let totalDiscountPesewas = 0;
  const descriptionParts: string[] = [];
  let appliedPromoCodeId: string | null = null;
  let appliedReferralCreditPesewas = 0;

  // 1. Check promo code attached to booking
  if (booking.promoCode && booking.promoCode.isActive) {
    const minPesewas = booking.promoCode.minOrderAmount
      ? Math.round(Number(booking.promoCode.minOrderAmount) * 100)
      : 0;
    const serviceAllowed =
      booking.promoCode.services.length === 0 ||
      booking.promoCode.services.some((s) => s.serviceId === booking.serviceId);

    if (serviceAllowed && subtotalPesewas >= minPesewas) {
      const value = Number(booking.promoCode.discountValue);
      const promoDiscountPesewas =
        booking.promoCode.discountType === "PERCENTAGE"
          ? Math.round((subtotalPesewas * Math.min(value, 100)) / 100)
          : Math.min(Math.round(value * 100), subtotalPesewas);

      if (promoDiscountPesewas > 0) {
        totalDiscountPesewas += promoDiscountPesewas;
        appliedPromoCodeId = booking.promoCode.id;
        descriptionParts.push(
          `Promo ${booking.promoCode.code} (-GHS ${(promoDiscountPesewas / 100).toFixed(2)})`
        );
      }
    }
  } else if (
    booking.customer.referralRecord &&
    booking.customer.referralRecord.status === "PENDING"
  ) {
    // Check if this is their first non-cancelled booking (or matches this booking)
    const priorCompletedOrAccepted = await db.booking.count({
      where: {
        customerId: booking.customerId,
        id: { not: booking.id },
        status: { not: "CANCELLED" },
      },
    });

    if (priorCompletedOrAccepted === 0) {
      const percent = Number(
        booking.customer.referralRecord.friendDiscountPercent
      );
      const friendDiscountPesewas = Math.round(
        (subtotalPesewas * Math.min(percent, 100)) / 100
      );
      if (friendDiscountPesewas > 0) {
        totalDiscountPesewas += friendDiscountPesewas;
        descriptionParts.push(
          `Referral Friend Discount (${percent}% off: -GHS ${(
            friendDiscountPesewas / 100
          ).toFixed(2)})`
        );
      }
    }
  }

  // 2. Apply available referral credit if requested by customer
  if (booking.useReferralCredit) {
    const remainingPesewas = Math.max(0, subtotalPesewas - totalDiscountPesewas);
    const availableCreditPesewas = Math.round(
      Number(booking.customer.referralCreditBalance) * 100
    );

    appliedReferralCreditPesewas = Math.min(
      remainingPesewas,
      availableCreditPesewas
    );

    if (appliedReferralCreditPesewas > 0) {
      totalDiscountPesewas += appliedReferralCreditPesewas;
      descriptionParts.push(
        `Referral Credit (-GHS ${(appliedReferralCreditPesewas / 100).toFixed(
          2
        )})`
      );
    }
  }

  const finalPesewas = Math.max(0, subtotalPesewas - totalDiscountPesewas);

  return {
    subtotalAmount: subtotalGhs,
    discountAmount: (totalDiscountPesewas / 100).toFixed(2),
    finalAmount: (finalPesewas / 100).toFixed(2),
    discountDescription:
      descriptionParts.length > 0 ? descriptionParts.join(" + ") : null,
    appliedPromoCodeId,
    appliedReferralCredit: (appliedReferralCreditPesewas / 100).toFixed(2),
  };
}

/**
 * Idempotently rewards a referrer when the referred friend completes their first booking.
 * Safe to invoke from multiple completion endpoints inside the same database transaction.
 */
export async function grantReferralRewardOnCompletion(
  tx: Prisma.TransactionClient,
  bookingId: string,
  actorId: string
): Promise<void> {
  const booking = await tx.booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      bookingNumber: true,
      customerId: true,
      customer: {
        select: { name: true },
      },
    },
  });

  if (!booking) return;

  const referral = await tx.referral.findUnique({
    where: { refereeId: booking.customerId },
    select: {
      id: true,
      referrerId: true,
      status: true,
      referrerRewardAmount: true,
    },
  });

  if (!referral || referral.status !== "PENDING") {
    return;
  }

  const claimed = await tx.referral.updateMany({
    where: {
      id: referral.id,
      status: "PENDING",
    },
    data: {
      status: "REWARDED",
      rewardedBookingId: booking.id,
      rewardedAt: new Date(),
    },
  });

  if (claimed.count !== 1) {
    return;
  }

  const rewardAmount = Number(referral.referrerRewardAmount);

  await tx.user.update({
    where: { id: referral.referrerId },
    data: {
      referralCreditBalance: {
        increment: rewardAmount,
      },
    },
  });

  await tx.notification.create({
    data: {
      userId: referral.referrerId,
      title: "Referral credit earned!",
      message: `${booking.customer.name} completed their first SAMB's booking (${booking.bookingNumber}). You earned GHS ${rewardAmount.toFixed(
        2
      )} referral credit for your next booking!`,
      type: "REFERRAL_REWARD",
    },
  });

  await writeAudit(tx, {
    actorId,
    action: "REFERRAL_REWARD_CREDITED",
    entityType: "REFERRAL",
    entityId: referral.id,
    reason: `Credited GHS ${rewardAmount.toFixed(2)} upon completion of booking ${booking.bookingNumber}`,
    changes: {
      after: {
        referrerId: referral.referrerId,
        refereeId: booking.customerId,
        rewardAmount: rewardAmount.toFixed(2),
        bookingId: booking.id,
      },
    },
  });
}
