import { cookies } from "next/headers";
import { AuthUser } from "./types";
import { createSupabaseServerClient, hasSupabaseServerEnv } from "./supabase/server";

export const DEMO_SESSION_COOKIE = "switch_skate_session";

export async function getSessionUser(): Promise<AuthUser | null> {
  const adminEmails = (process.env.ADMIN_EMAILS || "admin@switchskateshop.com")
    .split(",")
    .map((e) => e.trim().toLowerCase());

  if (hasSupabaseServerEnv()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user && user.email) {
        const isAppAdmin =
          user.app_metadata?.role === "admin" ||
          adminEmails.includes(user.email.toLowerCase());
        const provider =
          user.app_metadata?.provider === "google" ? "google" : "email";
        return {
          id: user.id,
          email: user.email,
          full_name:
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.email.split("@")[0],
          avatar_url: user.user_metadata?.avatar_url,
          provider,
          role: isAppAdmin ? "admin" : "customer",
        };
      }
    }
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
  if (!raw) return null;

  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as AuthUser;
    if (!parsed?.email) return null;
    const isAdmin =
      parsed.role === "admin" ||
      adminEmails.includes(parsed.email.toLowerCase());
    return {
      ...parsed,
      role: isAdmin ? "admin" : "customer",
    };
  } catch {
    return null;
  }
}
