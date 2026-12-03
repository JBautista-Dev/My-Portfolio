import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { maxPortfolioImageBytes, portfolioMediaBucket } from "./portfolio-media";

function imageExtension(bytes: Buffer) {
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "jpg";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

export async function storePortfolioImage(client: SupabaseClient, bytes: Buffer) {
  if (bytes.length > maxPortfolioImageBytes) return { error: "Choose an image up to 4 MB.", status: 413 };

  const extension = imageExtension(bytes);
  if (!extension) return { error: "Choose a JPEG, PNG, or WebP image.", status: 415 };

  const bucket = client.storage.from(portfolioMediaBucket);
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await bucket.upload(path, bytes, {
    contentType: extension === "jpg" ? "image/jpeg" : `image/${extension}`,
    cacheControl: "31536000",
  });

  if (error) {
    console.error("Portfolio image upload failed:", error.name);
    return { error: "The image could not be uploaded. Check the Storage setup or try again.", status: 502 };
  }

  return { url: bucket.getPublicUrl(path).data.publicUrl };
}
