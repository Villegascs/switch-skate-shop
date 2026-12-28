"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { AuthFormCard } from "./AuthFormCard";
import { AuthUser } from "@/lib/types";
import { useShop } from "@/context/ShopContext";

export function AdminAuthGate({ currentUser }: { currentUser: AuthUser | null }) {
  const router = useRouter();
  const { logout } = useShop();

  if (currentUser && currentUser.role !== "admin") {
    return (
      <div className="max-w-md mx-auto py-16 px-5 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="font-display font-black text-xl uppercase text-[#181F26]">
          Acceso restringido a Administradores
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          Iniciaste sesión con <strong>{currentUser.email}</strong>, que es una
          cuenta de cliente. Cierra sesión e ingresa con tu correo de
          administrador.
        </p>
        <button
          type="button"
          onClick={async () => {
            await logout();
            router.refresh();
          }}
          className="px-6 py-3 rounded-full bg-[#181F26] text-brand-mint font-display font-bold text-xs uppercase tracking-wider"
        >
          Cambiar a cuenta Admin
        </button>
      </div>
    );
  }

  return (
    <div className="py-12 px-5">
      <AuthFormCard
        title="Panel de Admin · Switch Skate"
        subtitle="Inicia sesión o crea tu cuenta con tu correo autorizado de administrador (webswitchskateshop@gmail.com o ftsaevc@gmail.com) para gestionar productos, fotos, órdenes y promociones en vivo."
        onSuccess={() => {
          router.refresh();
        }}
      />
    </div>
  );
}
