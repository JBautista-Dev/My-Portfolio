import { createBlogSession, googleAdminEnabled, verifyAdminSignIn } from "@/lib/admin-auth";

function callbackRedirect(location: string) {
  return new Response(null, {
    status: 303,
    headers: { Location: location, "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
  });
}

export async function GET(request: Request) {
  if (!googleAdminEnabled) return callbackRedirect("/admin/login");

  const params = new URL(request.url).searchParams;
  if (params.get("error") === "access_denied") return callbackRedirect("/admin/login?google=cancelled");
  const code = params.get("code");
  if (!code || params.has("error")) return callbackRedirect("/admin/login?google=failed");

  const client = await createBlogSession();
  if (!client) return callbackRedirect("/admin/login?google=failed");

  const { data, error } = await client.auth.exchangeCodeForSession(code);
  if (error || !data.user) return callbackRedirect("/admin/login?google=failed");

  const access = await verifyAdminSignIn(client);
  if (access === "admin") return callbackRedirect("/admin");
  if (access === "setup-required" || access === "setup-unconfigured") return callbackRedirect("/admin/login");
  return callbackRedirect(`/admin/login?google=${access}`);
}
