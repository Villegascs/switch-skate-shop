"use client";

import React, { useEffect, useState } from "react";
import { Product, getProductGallery } from "@/lib/types";

/**
 * Renders studio-grade product visuals matching the reference image aesthetic:
 * - If admin uploaded 1 or multiple custom photos: renders smooth crossfade gallery
 *   (hover reveals 2nd photo on desktop; tapping/clicking cycles through all photos on mobile & desktop!)
 * - Otherwise renders studio vector visuals (Dual Decks, Skater Beanies, Hardware).
 */
export function SkateProductVisual({
  product,
  className = "w-full h-64",
  externalHover = false,
  interactive = false,
}: {
  product: Product;
  className?: string;
  externalHover?: boolean;
  interactive?: boolean;
}) {
  const gallery = getProductGallery(product);
  const [manualIdx, setManualIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!externalHover) {
      setManualIdx(null);
    }
  }, [externalHover]);

  if (gallery.length > 0) {
    const hasMultiple = gallery.length > 1;
    const activeIdx =
      !interactive || !hasMultiple
        ? 0
        : manualIdx !== null
        ? manualIdx % gallery.length
        : externalHover
        ? 1
        : 0;

    return (
      <div
        onClick={
          interactive && hasMultiple
            ? () => {
                setManualIdx((activeIdx + 1) % gallery.length);
              }
            : undefined
        }
        className={`relative flex items-center justify-center p-4 select-none ${
          interactive && hasMultiple ? "cursor-pointer" : ""
        } ${className}`}
      >
        {gallery.map((url, idx) => {
          const isShown = idx === activeIdx;
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={`${url}-${idx}`}
              src={url}
              alt={`${product.name} - vista ${idx + 1}`}
              className={`absolute inset-0 m-auto max-h-[calc(100%-1.75rem)] max-w-[calc(100%-1.75rem)] object-contain transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isShown
                  ? "opacity-100 scale-100 group-hover:scale-[1.04]"
                  : "opacity-0 scale-95 pointer-events-none"
              }`}
            />
          );
        })}

        {interactive && hasMultiple ? (
          <div className="absolute bottom-1 inset-x-0 flex items-center justify-center gap-1.5 z-10">
            {gallery.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Ver foto ${idx + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setManualIdx(idx);
                }}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === activeIdx
                    ? "w-4 bg-[#181F26]"
                    : "w-1.5 bg-slate-300 hover:bg-slate-400"
                }`}
              />
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  const v = product.deck_variant || product.category;

  // GORROS SKATER (Fisherman & Dock Beanies)
  if (product.category === "gorros" || v.startsWith("beanie")) {
    const palette =
      v === "beanie-mint"
        ? { main: "#24C987", cuff: "#1BA86F", rib: "#138053", patchBg: "#0F172A", patchTxt: "#2CE59B" }
        : v === "beanie-navy"
        ? { main: "#1D5E9A", cuff: "#15497A", rib: "#0F355A", patchBg: "#FFFDF9", patchTxt: "#13293D" }
        : v === "beanie-rust"
        ? { main: "#C85A32", cuff: "#AC4824", rib: "#853518", patchBg: "#FFFDF9", patchTxt: "#181F26" }
        : { main: "#222933", cuff: "#161B22", rib: "#0D1117", patchBg: "#2CE59B", patchTxt: "#0F172A" };

    return (
      <div className={`flex items-center justify-center p-4 select-none ${className}`}>
        <svg
          viewBox="0 0 220 220"
          className="w-48 h-48 drop-shadow-[0_14px_18px_rgba(15,23,42,0.12)] transition-transform duration-500 group-hover:scale-105"
          fill="none"
        >
          {/* Crown of Fisherman Beanie */}
          <path
            d="M42 138C45 68 70 36 110 36C150 36 175 68 178 138H42Z"
            fill={palette.main}
          />
          {/* Top crown seams */}
          <path d="M110 36V122" stroke={palette.rib} strokeWidth="2.5" strokeOpacity="0.45" />
          <path d="M84 42C78 72 76 96 75 122" stroke={palette.rib} strokeWidth="2.2" strokeOpacity="0.4" />
          <path d="M136 42C142 72 144 96 145 122" stroke={palette.rib} strokeWidth="2.2" strokeOpacity="0.4" />
          <path d="M62 62C56 84 54 104 54 122" stroke={palette.rib} strokeWidth="2" strokeOpacity="0.35" />
          <path d="M158 62C164 84 166 104 166 122" stroke={palette.rib} strokeWidth="2" strokeOpacity="0.35" />

          {/* Thick Folded Ribbed Skater Cuff */}
          <rect x="34" y="116" width="152" height="54" rx="20" fill={palette.cuff} />
          {Array.from({ length: 13 }).map((_, idx) => {
            const x = 48 + idx * 10.5;
            return (
              <line
                key={idx}
                x1={x}
                y1="119"
                x2={x}
                y2="167"
                stroke={palette.rib}
                strokeWidth="2.2"
                strokeOpacity="0.45"
              />
            );
          })}

          {/* Woven Skate Brand Label Patch */}
          <rect
            x="84"
            y="132"
            width="52"
            height="22"
            rx="3"
            fill={palette.patchBg}
          />
          <text
            x="110"
            y="146"
            textAnchor="middle"
            fill={palette.patchTxt}
            fontSize="8.5"
            fontWeight="900"
            letterSpacing="1.6"
          >
            SWITCH
          </text>
        </svg>
      </div>
    );
  }

  // ACCESORIOS (Wheels & Trucks)
  if (v === "wheels-mint") {
    return (
      <div className={`flex items-center justify-center p-4 select-none ${className}`}>
        <svg
          viewBox="0 0 220 220"
          className="w-48 h-48 drop-shadow-[0_12px_16px_rgba(15,23,42,0.12)] transition-transform duration-500 group-hover:scale-105"
          fill="none"
        >
          {[
            { cx: 76, cy: 78 },
            { cx: 144, cy: 78 },
            { cx: 76, cy: 146 },
            { cx: 144, cy: 146 },
          ].map((pos, i) => (
            <g key={i}>
              <circle cx={pos.cx} cy={pos.cy} r="30" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="4" />
              <circle cx={pos.cx} cy={pos.cy} r="21" fill="none" stroke="#1D5E9A" strokeWidth="3" strokeDasharray="8 4" />
              <circle cx={pos.cx} cy={pos.cy} r="13" fill="#2CE59B" />
              <circle cx={pos.cx} cy={pos.cy} r="6" fill="#181F26" />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  if (v === "trucks-raw") {
    return (
      <div className={`flex items-center justify-center p-4 select-none ${className}`}>
        <svg
          viewBox="0 0 220 220"
          className="w-48 h-48 drop-shadow-[0_12px_16px_rgba(15,23,42,0.14)] transition-transform duration-500 group-hover:scale-105"
          fill="none"
        >
          {/* Baseplate */}
          <rect x="76" y="138" width="68" height="18" rx="4" fill="#64748B" />
          {/* Bushings */}
          <rect x="98" y="108" width="24" height="14" rx="4" fill="#2CE59B" />
          {/* Hanger T-shape */}
          <rect x="30" y="76" width="160" height="16" rx="8" fill="#CBD5E1" stroke="#475569" strokeWidth="2.5" />
          <path d="M74 92L94 138H126L146 92H74Z" fill="#94A3B8" stroke="#475569" strokeWidth="2.5" />
          {/* Axle tips */}
          <rect x="18" y="79" width="14" height="10" rx="3" fill="#334155" />
          <rect x="188" y="79" width="14" height="10" rx="3" fill="#334155" />
          {/* Hollow Kingpin */}
          <circle cx="110" cy="115" r="5" fill="#181F26" />
        </svg>
      </div>
    );
  }

  // SKATEBOARDS & COMPLETOS — DUAL DECK DISPLAY (Top Griptape + Bottom Art) LIKE REFERENCE!
  const deckStyles: Record<
    string,
    {
      gripTop: string;
      gripAccent: string;
      bottomBase: string;
      bottomAccent1: string;
      bottomAccent2: string;
      label: string;
      hasWheels?: boolean;
    }
  > = {
    "kind-chaos": {
      gripTop: "#6D93AA",
      gripAccent: "#D8E6EE",
      bottomBase: "#1B5286",
      bottomAccent1: "#2CE59B",
      bottomAccent2: "#FFFDF9",
      label: "CHAOS",
    },
    atelier: {
      gripTop: "#1E95D6",
      gripAccent: "#FF6B5B",
      bottomBase: "#121A24",
      bottomAccent1: "#18A4E0",
      bottomAccent2: "#FF4D4D",
      label: "ATELIER",
    },
    "this-is-base": {
      gripTop: "#222830",
      gripAccent: "#F1F5F9",
      bottomBase: "#8CE0C5",
      bottomAccent1: "#181F26",
      bottomAccent2: "#FFFFFF",
      label: "SWITCH",
    },
    happy: {
      gripTop: "#262D35",
      gripAccent: "#FF7A2F",
      bottomBase: "#FF6B2B",
      bottomAccent1: "#181F26",
      bottomAccent2: "#FFE066",
      label: "RIOT",
    },
    "complete-pro": {
      gripTop: "#181F26",
      gripAccent: "#2CE59B",
      bottomBase: "#1D5E9A",
      bottomAccent1: "#2CE59B",
      bottomAccent2: "#FFFFFF",
      label: "TEAM",
      hasWheels: true,
    },
    "cruiser-mint": {
      gripTop: "#1D5E9A",
      gripAccent: "#BAE6FD",
      bottomBase: "#2CE59B",
      bottomAccent1: "#134370",
      bottomAccent2: "#FFFDF9",
      label: "SURF",
      hasWheels: true,
    },
  };

  const theme = deckStyles[v] || deckStyles["kind-chaos"];

  return (
    <div className={`flex items-center justify-center p-3 select-none ${className}`}>
      <svg
        viewBox="0 0 180 260"
        className="h-full max-h-64 w-auto drop-shadow-[0_12px_16px_rgba(15,23,42,0.13)] transition-transform duration-500 group-hover:scale-105"
        fill="none"
      >
        {/* LEFT BOARD: Top Griptape / Wood Split View */}
        <g transform="translate(24, 12)">
          <rect
            x="0"
            y="0"
            width="54"
            height="234"
            rx="27"
            fill={theme.gripTop}
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />
          {/* Griptape laser cut stripe */}
          <rect x="0" y="135" width="54" height="16" fill={theme.gripAccent} fillOpacity="0.88" />
          {/* Hardware 4 bolts top & bottom */}
          <circle cx="22" cy="54" r="1.5" fill="#E2E8F0" />
          <circle cx="32" cy="54" r="1.5" fill="#E2E8F0" />
          <circle cx="22" cy="64" r="1.5" fill="#E2E8F0" />
          <circle cx="32" cy="64" r="1.5" fill="#E2E8F0" />

          <circle cx="22" cy="172" r="1.5" fill="#E2E8F0" />
          <circle cx="32" cy="172" r="1.5" fill="#E2E8F0" />
          <circle cx="22" cy="182" r="1.5" fill="#E2E8F0" />
          <circle cx="32" cy="182" r="1.5" fill="#E2E8F0" />

          {/* Small Nose Emblem */}
          <circle cx="27" cy="32" r="7" fill={theme.gripAccent} fillOpacity="0.25" />
        </g>

        {/* RIGHT BOARD: Bold Bottom Graphic Art View */}
        <g transform="translate(96, 12)">
          <clipPath id={`clip-${product.id}`}>
            <rect x="0" y="0" width="56" height="234" rx="28" />
          </clipPath>

          <g clipPath={`url(#clip-${product.id})`}>
            <rect x="0" y="0" width="56" height="234" fill={theme.bottomBase} />
            {/* Dynamic street-art geometric shapes */}
            <circle cx="46" cy="52" r="34" fill={theme.bottomAccent1} fillOpacity="0.9" />
            <path
              d="M-8 148L64 96V162L-8 206V148Z"
              fill={theme.bottomAccent2}
              fillOpacity="0.92"
            />
            <circle cx="14" cy="196" r="24" fill={theme.bottomAccent1} />
            {/* Bold vertical skate typography */}
            <text
              x="29"
              y="124"
              textAnchor="middle"
              transform="rotate(-90 29 124)"
              fill={theme.bottomBase === "#121A24" ? "#FFFFFF" : "#13293D"}
              fontSize="20"
              fontWeight="900"
              letterSpacing="2"
            >
              {theme.label}
            </text>
          </g>
          <rect
            x="0"
            y="0"
            width="56"
            height="234"
            rx="28"
            stroke="#1E293B"
            strokeOpacity="0.15"
            strokeWidth="1.5"
          />

          {/* Trucks & Wheels if Complete Skateboard */}
          {theme.hasWheels ? (
            <>
              <rect x="-5" y="50" width="66" height="12" rx="4" fill="#E2E8F0" stroke="#334155" strokeWidth="1.5" />
              <rect x="-7" y="47" width="10" height="18" rx="3" fill="#2CE59B" stroke="#181F26" strokeWidth="1.5" />
              <rect x="53" y="47" width="10" height="18" rx="3" fill="#2CE59B" stroke="#181F26" strokeWidth="1.5" />

              <rect x="-5" y="172" width="66" height="12" rx="4" fill="#E2E8F0" stroke="#334155" strokeWidth="1.5" />
              <rect x="-7" y="169" width="10" height="18" rx="3" fill="#2CE59B" stroke="#181F26" strokeWidth="1.5" />
              <rect x="53" y="169" width="10" height="18" rx="3" fill="#2CE59B" stroke="#181F26" strokeWidth="1.5" />
            </>
          ) : null}
        </g>
      </svg>
    </div>
  );
}
