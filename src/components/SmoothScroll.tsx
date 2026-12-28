"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { useShop } from "@/context/ShopContext";

export function SmoothScroll() {
  const lenisRef = useRef<Lenis | null>(null);
  const pathname = usePathname();
  const { isCheckoutOpen, isAuthModalOpen } = useShop();

  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.08, // Exact high-end inertia curve from parliamociao.com
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
    });

    lenisRef.current = lenis;

    let rafId = 0;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    // Smooth anchor navigation (e.g. #lookbook) with -80px navbar offset
    function handleAnchorClick(e: MouseEvent) {
      const target = (e.target as HTMLElement | null)?.closest(
        'a[href^="#"]'
      ) as HTMLAnchorElement | null;
      if (!target) return;

      const href = target.getAttribute("href");
      if (!href || href === "#") return;

      const el = document.querySelector(href) as HTMLElement | null;
      if (el) {
        e.preventDefault();
        lenis.scrollTo(el, { offset: -80 });
      }
    }

    document.addEventListener("click", handleAnchorClick);

    return () => {
      document.removeEventListener("click", handleAnchorClick);
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Pause main-window Lenis while full-screen checkout or auth modal is open
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (isCheckoutOpen || isAuthModalOpen) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [isCheckoutOpen, isAuthModalOpen]);

  // Scroll smoothly/cleanly to top on page navigation
  useEffect(() => {
    lenisRef.current?.scrollTo(0, { immediate: true });
  }, [pathname]);

  return null;
}
