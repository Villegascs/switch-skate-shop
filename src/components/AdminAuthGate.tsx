"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import { AuthUser } from "@/lib/types";
import { useShop } from "@/context/ShopContext";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function AdminAuthGate({
  currentUser,
}: {
  currentUser: AuthUser | null;
}) {
  const router = useRouter();
  const { supabaseEnabled, logout, setUser } = useShop();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleGoogleAdminSignIn() {
    setError("");
    setLoading(true);

    if (supabaseEnabled) {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      if (supabaseUrl && supabaseKey) {
        try {
          const settingsRes = await fetch(`${supabaseUrl}/auth/v1/settings`, {
            headers: { apikey: supabaseKey },
          });
          if (settingsRes.ok) {
            const settings = (await settingsRes.json()) as {
              external?: { google?: boolean };
            };
            if (settings.external && settings.external.google === false) {
              setError(
                "Falta activar el interruptor de Google (Client ID y Secret de Google Cloud) en tu panel de Supabase → Authentication → Providers → Google."
              );
              setLoading(false);
              return;
            }
          }
        } catch {
          // proceed to OAuth attempt
        }
      }

      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        const { error: oauthErr } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${window.location.origin}/auth/callback?next=/admin`,
            queryParams: {
              prompt: "select_account",
            },
          },
        });
        if (oauthErr) {
          setError(oauthErr.message);
          setLoading(false);
        }
        return;
      }
    }

    // Local sandbox fallback when Supabase env vars are absent
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "google",
          email: "webswitchskateshop@gmail.com",
          fullName: "Switch Skate Admin",
        }),
      });
      const data = (await res.json()) as { user?: AuthUser; error?: string };
      if (res.ok && data.user) {
        setUser(data.user);
        router.refresh();
      } else {
        setError(data.error || "No se pudo iniciar sesión.");
      }
    } finally {
      setLoading(false);
    }
  }

  // Signed in with a non-authorized Google/email account
  if (currentUser && currentUser.role !== "admin") {
    return (
      <div className="max-w-md mx-auto py-16 px-5">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl border border-rose-200 shadow-xl p-8 text-center space-y-5"
        >
          <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-rose-50 text-rose-700 font-display font-bold text-[10px] uppercase tracking-widest mb-2">
              ACCESO DENEGADO
            </span>
            <h2 className="font-display font-black text-xl uppercase text-[#181F26]">
              Cuenta no autorizada
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed mt-2">
              Iniciaste sesión como <strong>{currentUser.email}</strong>. Esta
              cuenta no tiene privilegios de administrador en Switch Skate Shop.
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={async () => {
              setLoading(true);
              await logout();
              await handleGoogleAdminSignIn();
            }}
            className="w-full py-3.5 px-5 rounded-full bg-[#181F26] hover:bg-slate-800 text-brand-mint font-display font-bold text-xs uppercase tracking-wider transition-all"
          >
            {loading
              ? "Redirigiendo a Google..."
              : "Cambiar a la cuenta Google de Admin"}
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto py-14 px-5">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="bg-white rounded-3xl border border-slate-200 shadow-xl p-7 sm:p-9 text-center space-y-6"
      >
        <div className="w-14 h-14 rounded-2xl bg-brand-blue/10 text-brand-blue flex items-center justify-center mx-auto">
          <ShieldCheck className="w-7 h-7" />
        </div>

        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-brand-blue/10 text-brand-blue font-display font-bold text-[10px] uppercase tracking-widest mb-2">
            SWITCH SKATE SHOP · BACKOFFICE
          </span>
          <h1 className="font-display font-black text-xl sm:text-2xl uppercase text-[#181F26]">
            Acceso Administrador
          </h1>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            Inicia sesión con la cuenta oficial de Google de Switch Skate Shop
            para gestionar inventario, órdenes y campañas.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void handleGoogleAdminSignIn()}
          className="w-full py-4 px-5 rounded-2xl border-2 border-slate-200 hover:border-brand-blue bg-white hover:bg-slate-50 transition-all flex items-center justify-center gap-3 font-bold text-sm text-[#181F26] shadow-sm"
        >
          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.54-5.17 3.54-8.97z"
            />
            <path
              fill="#34A853"
              d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96h-4.01v3.14C3.515 21.3 7.565 24 12.255 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.535 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62h-4.01C.795 8.24.375 10.06.375 12s.42 3.76 1.15 5.38l4.01-3.14z"
            />
            <path
              fill="#EA4335"
              d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.73 6.62l4.01 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
            />
          </svg>
          <span>
            {loading ? "Conectando con Google..." : "Iniciar sesión con Google"}
          </span>
        </button>

        {error ? (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {error}
          </div>
        ) : null}

        <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-medium">
          <Lock className="w-3.5 h-3.5" />
          <span>Acceso exclusivo restringido a la cuenta propietaria</span>
        </div>
      </motion.div>
    </div>
  );
}
