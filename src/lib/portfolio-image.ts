import "server-only";
import { createHash } from "node:crypto";
import { StorageApiError, type SupabaseClient } from "@supabase/supabase-js";
import { isLegacyPortfolioMediaPath, maxPortfolioImageBytes, portfolioMediaBucket } from "./portfolio-media";

type MediaBucket = ReturnType<SupabaseClient["storage"]["from"]>;

function imageExtension(bytes: Buffer) {
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "jpg";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

async function findLegacyImage(bucket: MediaBucket, bytes: Buffer, extension: string) {
  const pageSize = 100;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await bucket.list("", {
      limit: pageSize, offset, sortBy: { column: "name", order: "asc" },
    });
    if (error) return null;

    for (const { name, metadata } of data) {
      if (!isLegacyPortfolioMediaPath(name) || !name.endsWith(`.${extension}`)) continue;
      if (typeof metadata?.size === "number" && metadata.size !== bytes.length) continue;

      const { data: image } = await bucket.download(name);
      if (image && bytes.equals(Buffer.from(await image.arrayBuffer()))) return name;
    }

    if (data.length < pageSize) return null;
  }
}

export async function storePortfolioImage(client: SupabaseClient, bytes: Buffer) {
  if (bytes.length > maxPortfolioImageBytes) return { error: "Choose an image up to 4 MB.", status: 413 };

  const extension = imageExtension(bytes);
  if (!extension) return { error: "Choose a JPEG, PNG, or WebP image.", status: 415 };

  const bucket = client.storage.from(portfolioMediaBucket);
  const hash = createHash("sha256").update(bytes).digest("hex");
  const path = `sha256-${hash}.${extension}`;
  const publicUrl = bucket.getPublicUrl(path).data.publicUrl;
  const { data: exists } = await bucket.exists(path);
  if (exists) return { url: publicUrl, reused: true };

  const legacyPath = await findLegacyImage(bucket, bytes, extension);
  if (legacyPath) return { url: bucket.getPublicUrl(legacyPath).data.publicUrl, reused: true };

  const { error } = await bucket.upload(path, bytes, {
    contentType: extension === "jpg" ? "image/jpeg" : `image/${extension}`,
    cacheControl: "31536000",
    upsert: false,
  });

  if (error) {
    // An identical upload may have finished after the existence check.
    if (error.statusCode === "409" || error.status === 409 ||
      (error instanceof StorageApiError && ["ResourceAlreadyExists", "KeyAlreadyExists"].includes(error.code ?? "")) ||
      (error.status === 400 && (await bucket.exists(path)).data)) {
      return { url: publicUrl, reused: true };
    }
    console.error("Portfolio image upload failed:", error.name);
    return { error: "The image could not be uploaded. Check the Storage setup or try again.", status: 502 };
  }

  return { url: publicUrl, reused: false };
}
