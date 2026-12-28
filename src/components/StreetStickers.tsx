import React from "react";

/**
 * Character sticker wearing a green skater cap/beanie used inline in the Hero title,
 * inspired directly by the reference design.
 */
export function HeroSkaterFaceBadge({ className = "w-12 h-12 md:w-16 md:h-16" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center justify-center align-middle mx-1 select-none ${className}`}>
      <svg viewBox="0 0 80 80" className="w-full h-full drop-shadow-md" fill="none">
        {/* Face base */}
        <circle cx="40" cy="45" r="24" fill="#FFFDF9" stroke="#13293D" strokeWidth="3.5" />
        {/* Eyes */}
        <ellipse cx="33" cy="45" rx="4.5" ry="6.5" fill="#13293D" />
        <ellipse cx="47" cy="45" rx="4.5" ry="6.5" fill="#13293D" />
        <circle cx="34.5" cy="42.5" r="1.8" fill="#FFFFFF" />
        <circle cx="48.5" cy="42.5" r="1.8" fill="#FFFFFF" />
        {/* Cheek & grin */}
        <path d="M33 56C36 59 44 59 47 56" stroke="#13293D" strokeWidth="3" strokeLinecap="round" />
        {/* Green Skater Ribbed Beanie */}
        <path
          d="M15 36C16 20 26 12 40 12C54 12 64 20 65 36H15Z"
          fill="#2CE59B"
          stroke="#13293D"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Beanie Fold Cuff */}
        <rect
          x="13"
          y="29"
          width="54"
          height="10"
          rx="5"
          fill="#1FC784"
          stroke="#13293D"
          strokeWidth="3.2"
        />
        <line x1="24" y1="30" x2="24" y2="38" stroke="#13293D" strokeWidth="2.2" />
        <line x1="35" y1="30" x2="35" y2="38" stroke="#13293D" strokeWidth="2.2" />
        <line x1="46" y1="30" x2="46" y2="38" stroke="#13293D" strokeWidth="2.2" />
        <line x1="56" y1="30" x2="56" y2="38" stroke="#13293D" strokeWidth="2.2" />
        {/* Little woven tag on cuff */}
        <rect x="36" y="31" width="9" height="5" rx="1" fill="#FFFDF9" stroke="#13293D" strokeWidth="1.5" />
      </svg>
    </span>
  );
}

/**
 * Spiky comic burst speech bubble for top-left of the Blue Statement Banner.
 */
export function SpikySpeechBurst({ text }: { text: string }) {
  return (
    <div className="relative inline-block select-none">
      <svg
        viewBox="0 0 320 150"
        className="w-60 sm:w-72 md:w-80 h-auto drop-shadow-[0_6px_0_rgba(19,67,112,0.35)]"
        fill="none"
      >
        <polygon
          points="26,24 66,30 92,6 126,28 168,4 192,28 246,10 238,44 298,38 264,74 308,100 250,108 266,140 206,120 174,146 142,120 92,142 84,114 22,126 50,88 8,66 48,52"
          fill="#FFFFFF"
          stroke="#184C7E"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center px-12 text-center">
        <p className="font-display font-extrabold text-[10px] sm:text-xs leading-tight tracking-wide text-[#13293D] uppercase -rotate-6">
          {text}
        </p>
      </div>
    </div>
  );
}

/**
 * Playful street-art cat riding a green skateboard for top-right of the Statement Banner.
 */
export function SkaterCatSticker({ className = "w-32 md:w-40" }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 150" className={`select-none drop-shadow-md ${className}`} fill="none">
      {/* Skateboard angled */}
      <g transform="rotate(-24 98 102)">
        <rect
          x="32"
          y="96"
          width="132"
          height="24"
          rx="12"
          fill="#2CE59B"
          stroke="#13293D"
          strokeWidth="3.5"
        />
        <text
          x="98"
          y="112"
          textAnchor="middle"
          fill="#13293D"
          fontSize="9"
          fontWeight="900"
          letterSpacing="1.5"
        >
          SWITCH
        </text>
        {/* Wheels */}
        <circle cx="58" cy="124" r="6.5" fill="#FFFDF9" stroke="#13293D" strokeWidth="3" />
        <circle cx="136" cy="124" r="6.5" fill="#FFFDF9" stroke="#13293D" strokeWidth="3" />
      </g>
      {/* Cat body */}
      <g transform="translate(8, -4)">
        {/* Tail */}
        <path
          d="M52 84C36 78 32 62 42 56C50 52 54 64 60 72"
          stroke="#E5A96F"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M52 84C36 78 32 62 42 56"
          stroke="#13293D"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Torso & legs */}
        <ellipse cx="82" cy="78" rx="24" ry="18" fill="#E5A96F" stroke="#13293D" strokeWidth="3.2" />
        <path d="M68 92L64 108" stroke="#13293D" strokeWidth="6" strokeLinecap="round" />
        <path d="M96 86L104 98" stroke="#13293D" strokeWidth="6" strokeLinecap="round" />
        {/* Paws out for balance */}
        <path d="M62 72L44 68" stroke="#E5A96F" strokeWidth="8" strokeLinecap="round" />
        <path d="M62 72L44 68" stroke="#13293D" strokeWidth="3" strokeLinecap="round" />
        <path d="M100 68L118 58" stroke="#E5A96F" strokeWidth="8" strokeLinecap="round" />
        <path d="M100 68L118 58" stroke="#13293D" strokeWidth="3" strokeLinecap="round" />
        {/* Head */}
        <circle cx="84" cy="48" r="19" fill="#E5A96F" stroke="#13293D" strokeWidth="3.2" />
        {/* Ears */}
        <polygon points="67,37 68,18 80,31" fill="#E5A96F" stroke="#13293D" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="101,37 102,18 89,31" fill="#E5A96F" stroke="#13293D" strokeWidth="3" strokeLinejoin="round" />
        {/* Eyes & whiskers */}
        <circle cx="78" cy="47" r="2.6" fill="#13293D" />
        <circle cx="90" cy="47" r="2.6" fill="#13293D" />
        <path d="M81 53Q84 56 87 53" stroke="#13293D" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="60" y1="48" x2="70" y2="49" stroke="#13293D" strokeWidth="2" />
        <line x1="98" y1="49" x2="108" y2="47" stroke="#13293D" strokeWidth="2" />
      </g>
    </svg>
  );
}

/**
 * Peace hands doodle character peeking from bottom-left of Statement Banner.
 */
export function PeaceHandsSticker({ className = "w-24 md:w-28" }: { className?: string }) {
  return (
    <svg viewBox="0 0 130 120" className={`select-none ${className}`} fill="none">
      {/* Left arm + peace fingers */}
      <rect x="20" y="42" width="16" height="76" rx="8" fill="#53B7F4" stroke="#13293D" strokeWidth="3" />
      <rect x="18" y="16" width="8" height="28" rx="4" fill="#FFFDF9" stroke="#13293D" strokeWidth="2.8" />
      <rect x="29" y="16" width="8" height="28" rx="4" fill="#FFFDF9" stroke="#13293D" strokeWidth="2.8" />
      {/* Right arm + peace fingers */}
      <rect x="92" y="42" width="16" height="76" rx="8" fill="#53B7F4" stroke="#13293D" strokeWidth="3" />
      <rect x="90" y="16" width="8" height="28" rx="4" fill="#FFFDF9" stroke="#13293D" strokeWidth="2.8" />
      <rect x="101" y="16" width="8" height="28" rx="4" fill="#FFFDF9" stroke="#13293D" strokeWidth="2.8" />
      {/* Peeking skater head with orange beanie */}
      <circle cx="64" cy="96" r="22" fill="#53B7F4" stroke="#13293D" strokeWidth="3" />
      <path d="M43 92C45 77 53 71 64 71C75 71 83 77 85 92H43Z" fill="#F2994A" stroke="#13293D" strokeWidth="3" />
      <circle cx="57" cy="98" r="2.8" fill="#13293D" />
      <circle cx="71" cy="98" r="2.8" fill="#13293D" />
    </svg>
  );
}

/**
 * Playful Skater Beanie Sticker for bottom-right of Statement Banner.
 */
export function SkaterBeanieSticker({ className = "w-20 md:w-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 110 105" className={`select-none drop-shadow ${className}`} fill="none">
      <g transform="rotate(14 55 52)">
        <circle cx="55" cy="18" r="9" fill="#FFFDF9" stroke="#13293D" strokeWidth="3" />
        <path
          d="M22 66C24 38 36 24 55 24C74 24 86 38 88 66H22Z"
          fill="#EB5757"
          stroke="#13293D"
          strokeWidth="3.2"
        />
        {/* Pattern stripe */}
        <path d="M26 50H84" stroke="#2CE59B" strokeWidth="6" />
        {/* Ribbed cuff */}
        <rect x="18" y="60" width="74" height="18" rx="8" fill="#FFFDF9" stroke="#13293D" strokeWidth="3.2" />
        {/* Cute eyes on cuff */}
        <circle cx="45" cy="69" r="4.2" fill="#13293D" />
        <circle cx="65" cy="69" r="4.2" fill="#13293D" />
        <circle cx="46.2" cy="67.5" r="1.5" fill="#FFFFFF" />
        <circle cx="66.2" cy="67.5" r="1.5" fill="#FFFFFF" />
      </g>
    </svg>
  );
}
