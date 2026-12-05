import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(request: Request) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json(
      { message: "Please sign in to view notifications." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const summaryOnly = searchParams.get("summary") === "1";

  const [unreadCount, notifications] = await Promise.all([
    db.notification.count({
      where: {
        userId: session.user.id,
        isRead: false,
      },
    }),
    db.notification.findMany({
      where: {
        userId: session.user.id,
      },
      select: {
        id: true,
        title: true,
        message: true,
        type: true,
        isRead: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: summaryOnly ? 6 : 100,
    }),
  ]);

  return NextResponse.json({
    unreadCount,
    notifications,
  });
}

export async function DELETE(request: Request) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json(
      { message: "Please sign in to clear notifications." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope"); // 'all' or 'read-only'

  const whereClause: { userId: string; isRead?: boolean } = {
    userId: session.user.id,
  };

  if (scope === "read-only") {
    whereClause.isRead = true;
  }

  const result = await db.notification.deleteMany({
    where: whereClause,
  });

  return NextResponse.json({
    success: true,
    deletedCount: result.count,
  });
}