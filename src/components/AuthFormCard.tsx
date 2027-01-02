"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Lock, Mail, User as UserIcon, Chrome } from "lucide-react";
import { useShop } from "@/context/ShopContext";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { AuthUser } from "@/lib/types";
import { SwitchLogo } from "./SwitchLogo";

export function AuthFormCard({
  onSuccess,
  title = "Inicia sesión o crea tu cuenta",
  subtitle = "Necesitamos tu cuenta únicamente para procesar tu pedido y enviarte la confirmación oficial a tu correo.",
}: {
  onSuccess?: (user: AuthUser) => void;
  title?: string;
  subtitle?: string;
}) {
  const { supabaseEnabled, setUser } = useShop();
  const [tab, setTab] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [googlePromptOpen, setGooglePromptOpen] = useState(false);
  const [googleEmail, setGoogleEmail] = useState("skater@gmail.com");
  const [googleName, setGoogleName] = useState("Rider Switch");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfoMsg("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: tab,
          email,
          password,
          fullName,
        }),
      });
      const data = (await res.json()) as {
        user?: AuthUser;
        error?: string;
        needsEmailConfirmation?: boolean;
        message?: string;
      };
      if (!res.ok) {
        setError(data.error || "No se pudo autenticar.");
      } else if (data.needsEmailConfirmation) {
        setInfoMsg(
          data.message ||
            "Revisa tu correo para confirmar tu cuenta y luego inicia sesión."
        );
        setTab("login");
      } else if (!data.user) {
        setError(data.error || "No se pudo autenticar.");
      } else {
        setUser(data.user);
        onSuccess?.(data.user);
      }
    } catch {
      setError("Error de conexión al autenticar.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleQuickClick() {
    setError("");
    setInfoMsg("");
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
                "Para usar Google Login en vivo, activa Google (Client ID y Secret) en Supabase → Authentication → Providers → Google. Mientras tanto puedes entrar con tu correo abajo."
              );
              return;
            }
          }
        } catch {
          // proceed to OAuth attempt
        }
      }

      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        setLoading(true);
        await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
              window.location.pathname
            )}`,
            queryParams: {
              prompt: "select_account",
            },
          },
        });
        return;
      }
    }
    // In local/sandbox mode without Supabase OAuth credentials yet, allow choosing Google email in 1 click
    setGooglePromptOpen(true);
  }

  async function confirmDemoGoogleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "google",
          email: googleEmail,
          fullName: googleName,
        }),
      });
      const data = (await res.json()) as { user?: AuthUser; error?: string };
      if (res.ok && data.user) {
        setUser(data.user);
        onSuccess?.(data.user);
      } else {
        setError(data.error || "No se pudo iniciar con Google.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 max-w-md w-full mx-auto">
      <div className="text-center mb-6">
        <SwitchLogo className="w-16 h-16 mx-auto mb-3" />
        <span className="inline-block px-3 py-1 rounded-full bg-neutral-100 text-[#111111] font-display font-bold text-[10px] uppercase tracking-widest mb-2">
          SWITCH SKATE ACCOUNT · BILBAO
        </span>
        <h3 className="font-display font-black text-lg sm:text-xl uppercase text-[#111111]">
          {title}
        </h3>
        <p className="text-xs text-neutral-500 mt-1.5 leading-relaxed">{subtitle}</p>
      </div>

      {/* Fast Google Sign-In Button */}
      {!googlePromptOpen ? (
        <button
          type="button"
          disabled={loading}
          onClick={() => void handleGoogleQuickClick()}
          className="w-full py-3.5 px-4 rounded-2xl border-2 border-slate-200 hover:border-brand-blue bg-white hover:bg-slate-50 transition-all flex items-center justify-center gap-3 font-bold text-sm text-[#181F26] shadow-sm"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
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
          <span>Continuar rápido con Google</span>
        </button>
      ) : (
        <form
          onSubmit={confirmDemoGoogleLogin}
          className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-3 mb-2"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-brand-blue">
            <Chrome className="w-4 h-4" />
            <span>Acceso rápido con cuenta Google</span>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Tu correo de Google (donde llegará la orden vía Resend)
            </label>
            <input
              type="email"
              required
              value={googleEmail}
              onChange={(e) => setGoogleEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Nombre en Google
            </label>
            <input
              type="text"
              required
              value={googleName}
              onChange={(e) => setGoogleName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 rounded-xl bg-brand-blue text-white text-xs font-bold uppercase tracking-wider"
            >
              {loading ? "Conectando..." : "Entrar con Google"}
            </button>
            <button
              type="button"
              onClick={() => setGooglePromptOpen(false)}
              className="px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-600"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="my-5 flex items-center gap-3">
        <div className="flex-1 border-t border-slate-200" />
        <span className="shrink-0 whitespace-nowrap text-[11px] uppercase tracking-widest text-slate-400 font-semibold">
          o con tu correo
        </span>
        <div className="flex-1 border-t border-slate-200" />
      </div>

      {/* Login / Sign Up Tabs with Sliding Pill */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-slate-100 mb-4">
        {(
          [
            { id: "login", label: "Iniciar sesión" },
            { id: "signup", label: "Crear cuenta" },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setError("");
              }}
              className={`relative py-2 rounded-full text-xs font-display font-bold uppercase tracking-wider transition-colors ${
                active
                  ? "text-[#181F26]"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {active ? (
                <motion.span
                  layoutId="auth-tab-active-pill"
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-white shadow-sm"
                />
              ) : null}
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleEmailSubmit} className="space-y-3.5">
        <AnimatePresence initial={false}>
          {tab === "signup" ? (
            <motion.div
              key="signup-fullname"
              initial={{ opacity: 0, height: 0, y: -6 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nombre completo
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej. Alex Martínez"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
                />
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Correo electrónico
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rider@correo.com"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Contraseña
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              minLength={4}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
            />
          </div>
        </div>

        {infoMsg ? (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
            {infoMsg}
          </div>
        ) : null}

        {error ? (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 rounded-full bg-[#111111] hover:bg-neutral-800 text-white font-display font-extrabold text-xs uppercase tracking-wider transition-all shadow-sm"
        >
          {loading
            ? "Procesando..."
            : tab === "login"
            ? "Iniciar sesión y continuar"
            : "Crear cuenta y continuar"}
        </button>
      </form>
    </div>
  );
}
