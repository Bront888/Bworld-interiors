// Image upload rules. Pure (no server-only imports) so they can be unit-tested.

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // after the browser has shrunk it
export const MAX_IMAGES_PER_PRODUCT = 8;

export type ImageType = "image/jpeg" | "image/png" | "image/webp";

/**
 * Identifies an image by its actual bytes, never by the filename or the
 * browser-declared type. Only JPEG, PNG and WebP are accepted: no SVG (it can
 * carry scripts) and no animated/exotic formats.
 */
export function sniffImageType(bytes: Uint8Array): ImageType | null {
  if (bytes.length < 12) return null;

  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";

  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (png.every((b, i) => bytes[i] === b)) return "image/png";

  const ascii = (start: number, text: string) => [...text].every((ch, i) => bytes[start + i] === ch.charCodeAt(0));
  if (ascii(0, "RIFF") && ascii(8, "WEBP")) return "image/webp";

  return null;
}
