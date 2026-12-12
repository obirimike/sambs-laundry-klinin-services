import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  ALLOWED_IMAGE_EXTENSIONS,
  ALLOWED_IMAGE_MIME_TYPES,
  validateImageMagicBytes,
} from "@/lib/evidence-storage";
import { getSupabaseAdmin } from "@/lib/supabase";

export const AVATAR_BUCKET = "samb-profile-avatars";
export const MAX_AVATAR_FILE_SIZE = 4 * 1024 * 1024; // 4 MB
export const AVATAR_API_PREFIX = "/api/avatars/";
const LOCAL_AVATAR_DIR = path.join(process.cwd(), "storage", "avatars");
const SAFE_KEY_PATTERN = /^[a-zA-Z0-9_-]+\.(jpg|png|webp)$/;

function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SECRET_KEY?.trim()
  );
}

let avatarBucketChecked = false;
async function ensureAvatarBucketExists(): Promise<void> {
  if (avatarBucketChecked) return;
  const supabaseAdmin = getSupabaseAdmin();
  const { data: buckets, error } = await supabaseAdmin.storage.listBuckets();
  if (error) {
    throw error;
  }
  const exists = buckets?.some((bucket) => bucket.name === AVATAR_BUCKET);
  if (!exists) {
    const { error: createError } = await supabaseAdmin.storage.createBucket(
      AVATAR_BUCKET,
      {
        public: false,
        fileSizeLimit: MAX_AVATAR_FILE_SIZE,
        allowedMimeTypes: Array.from(ALLOWED_IMAGE_MIME_TYPES),
      }
    );
    if (createError) {
      throw createError;
    }
  }
  avatarBucketChecked = true;
}

export function isValidAvatarKey(key: string): boolean {
  return SAFE_KEY_PATTERN.test(key);
}

export function extractAvatarKeyFromUrl(url?: string | null): string | null {
  if (!url || !url.startsWith(AVATAR_API_PREFIX)) return null;
  const key = url.slice(AVATAR_API_PREFIX.length);
  return isValidAvatarKey(key) ? key : null;
}

export async function storeUserAvatar(
  userId: string,
  buffer: Buffer,
  originalName: string,
  declaredMimeType: string
): Promise<{ key: string; url: string }> {
  if (buffer.length > MAX_AVATAR_FILE_SIZE) {
    throw new Error("Profile picture must be 4 MB or smaller.");
  }

  const ext = path.extname(originalName).toLowerCase();
  if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    throw new Error("Profile pictures must be JPG, PNG, or WebP images.");
  }

  let mimeType = declaredMimeType;
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    if (ext === ".jpg" || ext === ".jpeg") mimeType = "image/jpeg";
    else if (ext === ".png") mimeType = "image/png";
    else if (ext === ".webp") mimeType = "image/webp";
    else throw new Error("Unsupported image format.");
  }

  if (!validateImageMagicBytes(buffer, mimeType)) {
    throw new Error("The selected file does not match a valid image header.");
  }

  const normalizedExt = ext === ".jpeg" ? ".jpg" : ext;
  const safeUserFragment = userId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 12);
  const key = `u-${safeUserFragment}-${Date.now()}-${randomUUID().slice(0, 8)}${normalizedExt}`;

  let storedInSupabase = false;
  if (isSupabaseConfigured()) {
    try {
      await ensureAvatarBucketExists();
      const supabaseAdmin = getSupabaseAdmin();
      const { error } = await supabaseAdmin.storage
        .from(AVATAR_BUCKET)
        .upload(key, buffer, {
          contentType: mimeType,
          upsert: false,
        });
      if (!error) {
        storedInSupabase = true;
      } else {
        console.warn("Supabase avatar upload fallback to local disk:", error.message);
      }
    } catch (error) {
      console.warn("Supabase avatar storage unavailable, saving locally:", error);
    }
  }

  if (!storedInSupabase) {
    await mkdir(LOCAL_AVATAR_DIR, { recursive: true });
    await writeFile(path.join(LOCAL_AVATAR_DIR, key), buffer);
  }

  return {
    key,
    url: `${AVATAR_API_PREFIX}${key}`,
  };
}

export async function deleteStoredAvatarByUrl(
  url?: string | null
): Promise<void> {
  const key = extractAvatarKeyFromUrl(url);
  if (!key) return;

  try {
    await unlink(path.join(LOCAL_AVATAR_DIR, key));
  } catch {
    // Ignore missing local file
  }

  if (isSupabaseConfigured()) {
    try {
      const supabaseAdmin = getSupabaseAdmin();
      await supabaseAdmin.storage.from(AVATAR_BUCKET).remove([key]);
    } catch {
      // Ignore cleanup failures
    }
  }
}

function getMimeFromKey(key: string): string {
  const ext = path.extname(key).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  return "image/jpeg";
}

export async function readStoredAvatar(key: string): Promise<{
  buffer: Buffer;
  mimeType: string;
} | null> {
  if (!isValidAvatarKey(key)) return null;

  try {
    const localBytes = await readFile(path.join(LOCAL_AVATAR_DIR, key));
    return {
      buffer: localBytes,
      mimeType: getMimeFromKey(key),
    };
  } catch {
    // Not on local disk; try Supabase
  }

  if (!isSupabaseConfigured()) {
    return null;
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin.storage
      .from(AVATAR_BUCKET)
      .download(key);

    if (error || !data) return null;

    const arrayBuffer = await data.arrayBuffer();
    return {
      buffer: Buffer.from(arrayBuffer),
      mimeType: data.type || getMimeFromKey(key),
    };
  } catch (error) {
    console.error("Failed to load avatar from Supabase:", error);
    return null;
  }
}
