import { randomBytes } from "node:crypto";

/**
 * Menghasilkan ID publik acak URL-safe (16 karakter, ~96 bit entropi)
 * agar resource tidak dapat dienumerasi secara berurutan lewat URL.
 */
export function generatePublicId(): string {
  return randomBytes(12).toString("base64url");
}

/**
 * Memastikan parameter URL adalah publicId yang valid (bukan angka integer berurutan).
 */
export function isValidPublicId(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (trimmed.length < 10 || trimmed.length > 40) return false;
  if (/^\d+$/.test(trimmed)) return false;
  return /^[A-Za-z0-9_-]+$/.test(trimmed);
}
