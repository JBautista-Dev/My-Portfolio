import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getBlogAdmin } from "@/lib/admin-auth";
import { storePortfolioImage } from "@/lib/portfolio-image";
import { isPortfolioMediaPath, maxPortfolioImageBytes, portfolioMediaBucket } from "@/lib/portfolio-media";
import { reviewMediaDeletion } from "@/lib/portfolio-media-usage";

const mediaPageSize = 12;

function isDashboardRequest(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  return Boolean(origin && URL.canParse(origin) && new URL(origin).host === host);
}

async function checkImageUsage(client: SupabaseClient, name: string) {
  try {
    return await reviewMediaDeletion(client, name);
  } catch (error) {
    console.error("Portfolio media usage check failed:", error instanceof Error ? error.name : "Database error");
    return null;
  }
}

function unavailableUsage() {
  return NextResponse.json({ error: "Image usage could not be checked. Try again before deleting it." }, { status: 502 });
}

export async function GET(request: Request) {
  const admin = await getBlogAdmin();
  if (admin.state !== "admin") return NextResponse.json({ error: "Sign in to view the media library." }, { status: 403 });

  const params = new URL(request.url).searchParams;
  const name = params.get("image");
  if (name !== null) {
    if (!isPortfolioMediaPath(name)) return NextResponse.json({ error: "Choose an image from Media." }, { status: 400 });
    const review = await checkImageUsage(admin.client, name);
    return review ? NextResponse.json(review) : unavailableUsage();
  }

  const offset = Number(params.get("offset") ?? 0);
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
    if (!id || !created_at || !Number.isFinite(Date.parse(created_at)) || !isPortfolioMediaPath(name)) return [];
    const { publicUrl } = bucket.getPublicUrl(name).data;
    return [{ name, url: publicUrl, createdAt: created_at }];
  });
  return NextResponse.json({ images, nextOffset: data.length > mediaPageSize ? offset + mediaPageSize : null });
}

export async function POST(request: Request) {
  if (!isDashboardRequest(request)) {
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

export async function DELETE(request: Request) {
  if (!isDashboardRequest(request)) return NextResponse.json({ error: "Delete images from the portfolio dashboard." }, { status: 403 });

  const admin = await getBlogAdmin();
  if (admin.state !== "admin") return NextResponse.json({ error: "Sign in to delete images." }, { status: 403 });

  const params = new URL(request.url).searchParams;
  const name = params.get("image") ?? "";
  const confirmation = params.get("confirmation") ?? "";
  if (!isPortfolioMediaPath(name) || !/^[a-f0-9]{64}$/.test(confirmation)) {
    return NextResponse.json({ error: "Review where the image is used before deleting it." }, { status: 400 });
  }

  const review = await checkImageUsage(admin.client, name);
  if (!review) return unavailableUsage();
  if (confirmation !== review.confirmation) {
    return NextResponse.json({ ...review, error: "Image usage changed. Review the list and confirm again." }, { status: 409 });
  }

  const bucket = admin.client.storage.from(portfolioMediaBucket);
  const { data, error } = await bucket.remove([name]);
  if (!error) {
    if (data.some((image) => image.name === name)) return new Response(null, { status: 204 });
    const existence = await bucket.exists(name).catch(() => null);
    if (existence && !existence.data && (!existence.error || existence.error.status === 404)) {
      return new Response(null, { status: 204 });
    }
  } else {
    console.error("Portfolio media deletion failed:", error.name);
  }

  return NextResponse.json({ error: "The image could not be deleted. Check the Media delete migration in Supabase or try again." }, { status: 502 });
}
