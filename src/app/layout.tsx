import type { Metadata } from "next";
import { Unbounded, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ShopProvider } from "@/context/ShopContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FullScreenCheckout } from "@/components/FullScreenCheckout";
import { AuthModal } from "@/components/AuthModal";
import { FloatingCartBar } from "@/components/FloatingCartBar";
import { SmoothScroll } from "@/components/SmoothScroll";

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-unbounded",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
});

export const metadata: Metadata = {
  title: "Switch Skate Shop | Skateboards, Gorros Skater & Hardware",
  description:
    "Tienda especializada en Skateboards Pro de 7 láminas, Gorros de Skater Fisherman, Setups Completos y Cultura Street.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${unbounded.variable} ${plusJakarta.variable}`}
    >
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
