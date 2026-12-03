import { NextResponse } from "next/server";
import { getBlogAdmin } from "@/lib/admin-auth";
import { storePortfolioImage } from "@/lib/portfolio-image";
import { isPortfolioMediaUrl, maxPortfolioImageBytes, portfolioMediaBucket } from "@/lib/portfolio-media";

const mediaPageSize = 12;

export async function GET(request: Request) {
  const admin = await getBlogAdmin();
  if (admin.state !== "admin") return NextResponse.json({ error: "Sign in to view the media library." }, { status: 403 });

  const offset = Number(new URL(request.url).searchParams.get("offset") ?? 0);
  if (!Number.isSafeInteger(offset) || offset < 0) return NextResponse.json({ error: "Invalid media page." }, { status: 400 });

  const bucket = admin.client.storage.from(portfolioMediaBucket);
  const { data, error } = await bucket.list("", {
    limit: mediaPageSize + 1, offset, sortBy: { column: "created_at", order: "desc" },
  });
  if (error) {
    console.error("Portfolio media listing failed:", error.name);
    return NextResponse.json({ error: "The media library could not be loaded. Try again." }, { status: 502 });
  }

  const images = data.slice(0, mediaPageSize).flatMap(({ id, name, created_at }) => {
    if (!id || !created_at || !Number.isFinite(Date.parse(created_at))) return [];
    const { publicUrl } = bucket.getPublicUrl(name).data;
    return isPortfolioMediaUrl(publicUrl) ? [{ url: publicUrl, createdAt: created_at }] : [];
  });
  return NextResponse.json({ images, nextOffset: data.length > mediaPageSize ? offset + mediaPageSize : null });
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

  const result = await storePortfolioImage(admin.client, Buffer.from(await file.arrayBuffer()));
  if (result.error) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ url: result.url, reused: result.reused });
}
