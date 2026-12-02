import { NextResponse } from "next/server";
import { getBlogAdmin } from "@/lib/admin-auth";
import { maxPortfolioImageBytes, portfolioMediaBucket } from "@/lib/portfolio-media";

function imageExtension(bytes: Buffer) {
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "jpg";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) {
    return NextResponse.json({ error: "Upload from the portfolio dashboard." }, { status: 403 });
  }

  const admin = await getBlogAdmin();
  if (admin.state !== "admin") return NextResponse.json({ error: "Sign in to upload images." }, { status: 403 });

  if (Number(request.headers.get("content-length")) > maxPortfolioImageBytes + 65536) {
    return NextResponse.json({ error: "Choose an image up to 4 MB." }, { status: 413 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("image");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
  }
  if (file.size > maxPortfolioImageBytes) {
    return NextResponse.json({ error: "Choose an image up to 4 MB." }, { status: 413 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const extension = imageExtension(bytes);
  if (!extension) return NextResponse.json({ error: "Choose a JPEG, PNG, or WebP image." }, { status: 415 });

  const bucket = admin.client.storage.from(portfolioMediaBucket);
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await bucket.upload(path, bytes, {
    contentType: extension === "jpg" ? "image/jpeg" : `image/${extension}`,
    cacheControl: "31536000",
  });

  if (error) {
    console.error("Portfolio image upload failed:", error.name);
    return NextResponse.json({ error: "The image could not be uploaded. Check the Storage setup or try again." }, { status: 502 });
  }

  return NextResponse.json({ url: bucket.getPublicUrl(path).data.publicUrl });
}
