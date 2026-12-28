import { cookies } from "next/headers";
import { AuthUser } from "./types";
import {
  createSupabaseServerClient,
  hasSupabaseServerEnv,
} from "./supabase/server";

export const DEMO_SESSION_COOKIE = "switch_skate_session";
export const SOLE_ADMIN_EMAIL = "webswitchskateshop@gmail.com";

export function isAuthorizedAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === SOLE_ADMIN_EMAIL);
}

export function isStrictAdminUser(user: AuthUser | null): boolean {
  return Boolean(
    user && user.role === "admin" && isAuthorizedAdminEmail(user.email)
  );
}

export async function getSessionUser(): Promise<AuthUser | null> {
  if (hasSupabaseServerEnv()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user && user.email) {
        const isAdmin = isAuthorizedAdminEmail(user.email);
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
          role: isAdmin ? "admin" : "customer",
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
    const isAdmin = isAuthorizedAdminEmail(parsed.email);
    return {
      ...parsed,
      role: isAdmin ? "admin" : "customer",
    };
  } catch {
    return null;
  }
}
