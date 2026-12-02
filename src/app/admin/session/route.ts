import { createBlogSession, endAdminSession, getBlogAdmin, renewAdminIdleSession } from "@/lib/admin-auth";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) {
    return new Response(null, { status: 403 });
  }

  const intent = await request.text();
  if (intent !== "activity" && intent !== "check") return new Response(null, { status: 400 });

  const admin = await getBlogAdmin();
  if (!("remainingMs" in admin)) {
    if (admin.state === "expired") await endAdminSession(await createBlogSession());
    return new Response(null, { status: admin.state === "unavailable" ? 503 : 401 });
  }

  const remainingMs = intent === "activity" ? await renewAdminIdleSession() - Date.now() : admin.remainingMs;
  return Response.json({ remainingMs });
}
