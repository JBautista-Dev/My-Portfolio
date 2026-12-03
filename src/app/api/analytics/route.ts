import { createClient } from "@supabase/supabase-js";
import { analyticsPath } from "@/lib/portfolio-analytics";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase-config";

const analytics = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } }) : null;

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host || request.headers.get("sec-fetch-site") === "cross-site") {
    return new Response(null, { status: 403 });
  }

  const path = analyticsPath(new URL(request.url).searchParams.get("path") ?? "");
  if (!path) return new Response(null, { status: 400 });

  const userAgent = request.headers.get("user-agent");
  if (!analytics || !userAgent || /bot\b|crawler|spider|headless|preview/i.test(userAgent) ||
    request.headers.get("dnt") === "1" || request.headers.get("sec-gpc") === "1") {
    return new Response(null, { status: 204 });
  }

  const { error } = await analytics.rpc("record_portfolio_page_view", { page_path: path });
  if (error) {
    console.error("Could not record portfolio page view:", error.code);
    return new Response(null, { status: 503 });
  }
  return new Response(null, { status: 204 });
}
