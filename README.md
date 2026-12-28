# 🛹 Switch Skate Shop — E-Commerce & Admin Backoffice

E-commerce completo de venta de **Skateboards, Gorros Skater (Fisherman / Dock Beanies), Setups Completos y Hardware**, construido con **Next.js (App Router), TypeScript, Tailwind CSS, Supabase (PostgreSQL + Google Auth), Stripe, PayPal, Resend y Bot de Telegram**.

## 🚀 Inicio rápido

```bash
npm install
npm run dev
```

Abre `http://localhost:3000` en tu navegador.

> **Modo Demo / Sandbox activo de serie:** Si aún no has configurado `.env.local`, toda la aplicación funciona al 100% con persistencia local (`data/store.local.json`), acceso rápido con Google simulado, pasarela Sandbox para Stripe/PayPal/Efectivo, vista previa real del HTML enviado por Resend y feed en vivo del Bot de Telegram en `/admin`.

---

## ⚙️ Conectar tus servicios reales (`.env.local`)

1. Copia `.env.example` a `.env.local`.
2. **Supabase (Base de datos + Login con Google)**:
   - Ejecuta la migración SQL ubicada en `supabase/migrations/20261228000000_switch_skate_shop_schema.sql` en el SQL Editor de tu proyecto Supabase (incluye políticas RLS seguras con `app_metadata`).
   - En *Authentication → Providers → Google*, activa Google OAuth y configura el callback `http://localhost:3000/auth/callback`.
   - Rellena `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y `SUPABASE_SERVICE_ROLE_KEY`.
3. **Stripe & PayPal (en EUR `€`)**:
   - Configura `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` y `STRIPE_SECRET_KEY`.
   - Configura `NEXT_PUBLIC_PAYPAL_CLIENT_ID` y `PAYPAL_CLIENT_SECRET`.
4. **Resend (Correos automatizados de orden + Promociones a clientes)**:
   - Configura `RESEND_API_KEY` y `RESEND_FROM_EMAIL`.
5. **Bot de Telegram (Avisos instantáneos al Admin)**:
   - Crea un bot con `@BotFather` en Telegram y copia `TELEGRAM_BOT_TOKEN`.
   - Obtén tu ID de chat y colócalo en `TELEGRAM_ADMIN_CHAT_ID`.
