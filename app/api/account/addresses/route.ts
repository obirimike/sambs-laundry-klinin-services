import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { suspendedAccountResponse } from "@/lib/account-access";

const addressSchema = z
  .object({
    label: z.string().trim().min(1, "Please enter a label (e.g. Home or Office).").max(50),
    address: z.string().trim().min(5, "Address must be at least 5 characters.").max(500),
    landmark: z.string().trim().max(200).optional(),
    isDefault: z.boolean().optional(),
  })
  .strict();

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    const suspended = await suspendedAccountResponse(session.user.id);
    if (suspended) return suspended;

    const addresses = await db.savedAddress.findMany({
      where: { userId: session.user.id },
      orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
    });

    return NextResponse.json({ addresses });
  } catch (error) {
    console.error("Failed to fetch saved addresses:", error);
    return NextResponse.json(
      { message: "Unable to load saved addresses." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    if (session.user.role !== "CUSTOMER") {
      return NextResponse.json(
        { message: "Only customer accounts can save booking addresses." },
        { status: 403 }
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

    const parsed = addressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Please check the address details.",
          errors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const existingCount = await db.savedAddress.count({
      where: { userId: session.user.id },
    });

    if (existingCount >= 12) {
      return NextResponse.json(
        { message: "You can save up to 12 addresses. Please remove an old one first." },
        { status: 400 }
      );
    }

    const makeDefault = parsed.data.isDefault ?? existingCount === 0;

    const created = await db.$transaction(async (tx) => {
      if (makeDefault) {
        await tx.savedAddress.updateMany({
          where: { userId: session.user.id, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.savedAddress.create({
        data: {
          userId: session.user.id,
          label: parsed.data.label,
          address: parsed.data.address,
          landmark: parsed.data.landmark || null,
          isDefault: makeDefault,
        },
      });
    });

    return NextResponse.json(
      {
        message: "Address saved successfully.",
        address: created,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to create saved address:", error);
    return NextResponse.json(
      { message: "Unable to save this address right now." },
      { status: 500 }
    );
  }
}
