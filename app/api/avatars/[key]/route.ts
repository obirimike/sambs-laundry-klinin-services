import { NextResponse } from "next/server";
import { isValidAvatarKey, readStoredAvatar } from "@/lib/avatar-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string }> }
) {
  const { key } = await context.params;

  if (!isValidAvatarKey(key)) {
    return NextResponse.json({ message: "Avatar not found." }, { status: 404 });
  }

  const stored = await readStoredAvatar(key);
  if (!stored) {
    return NextResponse.json({ message: "Avatar not found." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(stored.buffer), {
    status: 200,
    headers: {
      "Content-Type": stored.mimeType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
