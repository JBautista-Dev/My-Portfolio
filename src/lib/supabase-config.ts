export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const adminCookieOptions = {
  path: "/admin",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
};
