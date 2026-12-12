import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { suspendedAccountResponse } from "@/lib/account-access";
import { validatePromoOrReferralCode } from "@/lib/promotions";

const validateSchema = z.object({
  code: z.string().trim().min(1).max(60),
  serviceId: z.string().uuid().optional(),
});

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { message: "Please sign in to apply a promo or referral code." },
        { status: 401 }
      );
    }

    const suspended = await suspendedAccountResponse(session.user.id);
    if (suspended) return suspended;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
    }

    const parsed = validateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: "Please enter a valid promo or referral code." },
        { status: 400 }
      );
    }

    const result = await validatePromoOrReferralCode({
      rawCode: parsed.data.code,
      userId: session.user.id,
      serviceId: parsed.data.serviceId,
    });

    if (!result.valid) {
      return NextResponse.json({ message: result.message }, { status: 400 });
    }

    return NextResponse.json({ valid: true, promo: result });
  } catch (error) {
    console.error("Promo validation error:", error);
    return NextResponse.json(
      { message: "Unable to validate this code right now." },
      { status: 500 }
    );
  }
}
