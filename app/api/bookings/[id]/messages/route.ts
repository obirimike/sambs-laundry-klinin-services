import { NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { suspendedAccountResponse } from "@/lib/account-access";
import { writeAudit } from "@/lib/audit";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const messageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Please enter a message.")
    .max(2000, "Message cannot exceed 2000 characters."),
});

async function loadThreadAccess(bookingId: string, userId: string, role?: string) {
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      bookingNumber: true,
      customerId: true,
      supervisorId: true,
      service: {
        select: { name: true },
      },
      customer: {
        select: { name: true },
      },
    },
  });

  if (!booking) return { booking: null, allowed: false };

  const isAdmin = role === "ADMIN";
  const isCustomerOwner = role === "CUSTOMER" && booking.customerId === userId;
  const isAssignedSupervisor =
    role === "SUPERVISOR" && booking.supervisorId === userId;

  return {
    booking,
    allowed: isAdmin || isCustomerOwner || isAssignedSupervisor,
  };
}

export async function GET(_request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { booking, allowed } = await loadThreadAccess(
    id,
    session.user.id,
    session.user.role
  );

  if (!booking) {
    return NextResponse.json({ message: "Booking not found." }, { status: 404 });
  }

  if (!allowed) {
    return NextResponse.json(
      { message: "You do not have access to this booking conversation." },
      { status: 403 }
    );
  }

  const messages = await db.bookingMessage.findMany({
    where: { bookingId: id },
    orderBy: { createdAt: "asc" },
    take: 200,
    include: {
      sender: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  return NextResponse.json({
    messages: messages.map((m) => ({
      id: m.id,
      bookingId: m.bookingId,
      senderId: m.senderId,
      senderRole: m.senderRole,
      senderName: m.sender.name,
      body: m.body,
      createdAt: m.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const suspended = await suspendedAccountResponse(session.user.id);
    if (suspended) return suspended;

    const { id } = await context.params;
    const { booking, allowed } = await loadThreadAccess(
      id,
      session.user.id,
      session.user.role
    );

    if (!booking) {
      return NextResponse.json({ message: "Booking not found." }, { status: 404 });
    }

    if (!allowed) {
      return NextResponse.json(
        { message: "You do not have permission to send messages on this booking." },
        { status: 403 }
      );
    }

    const payload = await request.json().catch(() => null);
    const parsed = messageSchema.safeParse(payload);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message:
            parsed.error.flatten().fieldErrors.body?.[0] ||
            "Please enter a valid message.",
        },
        { status: 422 }
      );
    }

    const senderRole = session.user.role as UserRole;
    const senderName = session.user.name || "User";
    const text = parsed.data.body;

    const created = await db.$transaction(async (tx) => {
      const msg = await tx.bookingMessage.create({
        data: {
          bookingId: id,
          senderId: session.user.id,
          senderRole,
          body: text,
        },
        include: {
          sender: { select: { id: true, name: true } },
        },
      });

      await writeAudit(tx, {
        actorId: session.user.id,
        action: "BOOKING_MESSAGE_SENT",
        entityType: "BOOKING",
        entityId: id,
        reason: `In-app message sent by ${senderRole}`,
        changes: {
          messageId: msg.id,
          senderRole,
        },
      });

      return msg;
    });

    // Notify other thread participants
    try {
      const recipientIds = new Set<string>();
      if (senderRole === "CUSTOMER") {
        if (booking.supervisorId) {
          recipientIds.add(booking.supervisorId);
        }
        const admins = await db.user.findMany({
          where: { role: "ADMIN", accountStatus: "ACTIVE" },
          select: { id: true },
        });
        for (const a of admins) recipientIds.add(a.id);
      } else {
        recipientIds.add(booking.customerId);
        if (senderRole === "ADMIN" && booking.supervisorId) {
          recipientIds.add(booking.supervisorId);
        }
      }
      recipientIds.delete(session.user.id);

      const preview =
        text.length > 100 ? `${text.slice(0, 97)}...` : text;

      if (recipientIds.size > 0) {
        await db.notification.createMany({
          data: Array.from(recipientIds).map((userId) => ({
            userId,
            title: `New Message · #${booking.bookingNumber}`,
            message: `${senderName} (${senderRole.toLowerCase()}): "${preview}"`,
            type: "BOOKING_MESSAGE",
          })),
        });
      }
    } catch (notifErr) {
      console.error("Failed to create booking message notifications:", notifErr);
    }

    return NextResponse.json(
      {
        message: {
          id: created.id,
          bookingId: created.bookingId,
          senderId: created.senderId,
          senderRole: created.senderRole,
          senderName: created.sender.name,
          body: created.body,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create booking message error:", error);
    return NextResponse.json(
      { message: "Unable to send message right now. Please try again." },
      { status: 500 }
    );
  }
}
