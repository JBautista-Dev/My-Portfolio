import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { adminIdleCookie, readAdminIdleDeadline } from "@/lib/admin-idle";
import { adminCookieOptions, supabaseAnonKey, supabaseUrl } from "@/lib/supabase-config";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const idleDeadline = readAdminIdleDeadline(request.cookies.get(adminIdleCookie)?.value);
  if (supabaseUrl && supabaseAnonKey && idleDeadline !== null && idleDeadline > Date.now()) {
    const client = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookieOptions: adminCookieOptions,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
        },
      },
    });
    // Refresh cookies here. The admin guard verifies claims and membership before granting access.
    await client.auth.getSession();
  }

  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: "/admin/:path*" };
