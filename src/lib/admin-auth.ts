import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { adminExpiredLogin, adminIdleCookie, adminIdleDuration, readAdminIdleDeadline } from "./admin-idle";
import { adminCookieOptions, supabaseAnonKey, supabaseUrl } from "./supabase-config";

export const googleAdminEnabled = process.env.ADMIN_GOOGLE_AUTH_ENABLED === "true";

export async function createBlogSession() {
  if (!supabaseUrl || !supabaseAnonKey) return null;

  const cookieStore = await cookies();
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookieOptions: adminCookieOptions,
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // The proxy handles cookie writes during Server Component renders.
        }
      },
    },
  });
}

type BlogSession = NonNullable<Awaited<ReturnType<typeof createBlogSession>>>;
type BlogAdminAccess =
  | { state: "admin" | "setup-required" | "setup-unconfigured"; client: BlogSession; remainingMs: number }
  | { state: "unconfigured" | "signed-out" | "expired" | "unavailable" | "denied" };

const idleCookieOptions = { ...adminCookieOptions, sameSite: "lax" as const };

export async function renewAdminIdleSession() {
  const cookieStore = await cookies();
  const deadline = Date.now() + adminIdleDuration;
  cookieStore.set(adminIdleCookie, String(deadline), idleCookieOptions);
  return deadline;
}

export async function endAdminSession(client: BlogSession | null) {
  const cookieStore = await cookies();
  cookieStore.set(adminIdleCookie, "", { ...idleCookieOptions, maxAge: 0 });
  await client?.auth.signOut({ scope: "local" });
}

async function lookupBlogAdmin(client: BlogSession) {
  const { data, error } = await client.rpc("portfolio_admin_access");
  if (error) return "unavailable";
  if (data === "admin" || data === "setup-required" || data === "setup-unconfigured" || data === "denied") return data;
  return "unavailable";
}

export async function verifyAdminSignIn(client: BlogSession) {
  const state = await lookupBlogAdmin(client);
  if (state === "unavailable" || state === "denied") await endAdminSession(client);
  else await renewAdminIdleSession();
  return state;
}

export const getBlogAdmin = cache(async (): Promise<BlogAdminAccess> => {
  const client = await createBlogSession();
  if (!client) return { state: "unconfigured" };

  const cookieStore = await cookies();
  const idleDeadline = readAdminIdleDeadline(cookieStore.get(adminIdleCookie)?.value);
  if (idleDeadline === null) return { state: "signed-out" };
  if (idleDeadline <= Date.now()) return { state: "expired" };

  const { data: token } = await client.auth.getClaims();
  if (!token?.claims.sub) return { state: "signed-out" };

  const state = await lookupBlogAdmin(client);
  if (state === "denied" || state === "unavailable") return { state };

  const remainingMs = idleDeadline - Date.now();
  if (remainingMs <= 0) return { state: "expired" };

  return { state, client, remainingMs };
});

export async function requireBlogAdmin() {
  const admin = await getBlogAdmin();
  if (admin.state !== "admin") redirect(admin.state === "expired" ? adminExpiredLogin : "/admin/login");
  return admin.client;
}
