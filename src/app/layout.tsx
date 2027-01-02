import type { Metadata } from "next";
import "./globals.css";
import { ShopProvider } from "@/context/ShopContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FullScreenCheckout } from "@/components/FullScreenCheckout";
import { AuthModal } from "@/components/AuthModal";
import { FloatingCartBar } from "@/components/FloatingCartBar";
import { SmoothScroll } from "@/components/SmoothScroll";

export const metadata: Metadata = {
  title: "Switch Skate Shop Bilbao | Skateboards, Gorros Skater & Hardware",
  description:
    "Switch Skate Shop Bilbao (Calle Esperanza · 617663599). Skateboards Pro de 7 láminas, Gorros Skater, Setups Completos y Hardware.",
  icons: {
    icon: "/images/switch-logo.jpg",
    apple: "/images/switch-logo.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Unbounded:wght@600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning className="min-h-screen flex flex-col">
        <ShopProvider>
          <SmoothScroll />
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <FloatingCartBar />
          <FullScreenCheckout />
          <AuthModal />
        </ShopProvider>
      </body>
    </html>
  );
}
