import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { DEMO_SESSION_COOKIE, getSessionUser } from "@/lib/session";
import { authenticateOrRegisterDemoUser, upsertCustomerRecord } from "@/lib/store";
import { createSupabaseServerClient, hasSupabaseServerEnv } from "@/lib/supabase/server";

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({
    user,
    supabaseEnabled: hasSupabaseServerEnv(),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { action, email, password, fullName } = body as {
    action: "login" | "signup" | "google" | "logout";
    email?: string;
    password?: string;
    fullName?: string;
  };

  const cookieStore = await cookies();

  if (action === "logout") {
    if (hasSupabaseServerEnv()) {
      const supabase = await createSupabaseServerClient();
      if (supabase) await supabase.auth.signOut();
    }
    cookieStore.delete(DEMO_SESSION_COOKIE);
    return NextResponse.json({ ok: true, user: null });
  }

  // If Supabase is configured and login/signup via email-password:
  if (hasSupabaseServerEnv() && (action === "login" || action === "signup")) {
    const supabase = await createSupabaseServerClient();
    if (supabase && email && password) {
      if (action === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) {
          return NextResponse.json({ error: error.message }, { status: 400 });
        }
      } else {
        const origin = req.nextUrl.origin;
        const { data: signUpData, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${origin}/auth/callback`,
            data: { full_name: fullName || email.split("@")[0] },
          },
        });
        if (error) {
          return NextResponse.json({ error: error.message }, { status: 400 });
        }
        const user = await getSessionUser();
        if (!user && signUpData.user) {
          return NextResponse.json({
            needsEmailConfirmation: true,
            message:
              "¡Cuenta creada! Te enviamos un correo de confirmación desde Supabase. Confírmalo y luego pulsa Iniciar sesión.",
          });
        }
      }
      const user = await getSessionUser();
      if (user) {
        await upsertCustomerRecord({
          user_id: user.id,
          email: user.email,
          full_name: user.full_name,
        });
      }
      return NextResponse.json({ user });
    }
  }

  // Demo / Sandbox Auth (also supports 1-click Google Sign-In when Supabase OAuth isn't configured yet)
  const targetEmail =
    email?.trim() ||
    (action === "google" ? "rider.google@gmail.com" : "");

  if (!targetEmail) {
    return NextResponse.json(
      { error: "Por favor ingresa un correo electrónico válido." },
      { status: 400 }
    );
  }

  const result = authenticateOrRegisterDemoUser({
    mode: action,
    email: targetEmail,
    password,
    fullName,
  });

  if (result.error || !result.user) {
    return NextResponse.json(
      { error: result.error || "No se pudo iniciar sesión." },
      { status: 400 }
    );
  }

  cookieStore.set(
    DEMO_SESSION_COOKIE,
    encodeURIComponent(JSON.stringify(result.user)),
    {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    }
  );

  return NextResponse.json({ user: result.user });
}
