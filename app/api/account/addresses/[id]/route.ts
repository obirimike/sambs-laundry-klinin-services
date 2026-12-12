import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { suspendedAccountResponse } from "@/lib/account-access";

const updateAddressSchema = z
  .object({
    label: z.string().trim().min(1).max(50).optional(),
    address: z.string().trim().min(5).max(500).optional(),
    landmark: z.string().trim().max(200).nullable().optional(),
    isDefault: z.boolean().optional(),
  })
  .strict();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    const suspended = await suspendedAccountResponse(session.user.id);
    if (suspended) return suspended;

    const { id } = await context.params;

    const existing = await db.savedAddress.findFirst({
      where: { id, userId: session.user.id },
    });

    if (!existing) {
      return NextResponse.json({ message: "Saved address not found." }, { status: 404 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
    }

    const parsed = updateAddressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: "Please check the address details." },
        { status: 400 }
      );
    }

    const updated = await db.$transaction(async (tx) => {
      if (parsed.data.isDefault) {
        await tx.savedAddress.updateMany({
          where: { userId: session.user.id, isDefault: true, id: { not: id } },
          data: { isDefault: false },
        });
      }

      return tx.savedAddress.update({
        where: { id },
        data: {
          label: parsed.data.label ?? existing.label,
          address: parsed.data.address ?? existing.address,
          landmark:
            parsed.data.landmark !== undefined
              ? parsed.data.landmark || null
              : existing.landmark,
          isDefault: parsed.data.isDefault ?? existing.isDefault,
        },
      });
    });

    return NextResponse.json({
      message: "Address updated successfully.",
      address: updated,
    });
  } catch (error) {
    console.error("Failed to update saved address:", error);
    return NextResponse.json(
      { message: "Unable to update this address." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    const suspended = await suspendedAccountResponse(session.user.id);
    if (suspended) return suspended;

    const { id } = await context.params;

    const existing = await db.savedAddress.findFirst({
      where: { id, userId: session.user.id },
    });

    if (!existing) {
      return NextResponse.json({ message: "Saved address not found." }, { status: 404 });
    }

    await db.$transaction(async (tx) => {
      await tx.savedAddress.delete({ where: { id } });

      if (existing.isDefault) {
        const nextAddress = await tx.savedAddress.findFirst({
          where: { userId: session.user.id },
          orderBy: { updatedAt: "desc" },
        });

        if (nextAddress) {
          await tx.savedAddress.update({
            where: { id: nextAddress.id },
            data: { isDefault: true },
          });
        }
      }
    });

    return NextResponse.json({ message: "Saved address removed." });
  } catch (error) {
    console.error("Failed to delete saved address:", error);
    return NextResponse.json(
      { message: "Unable to delete this address." },
      { status: 500 }
    );
  }
}
