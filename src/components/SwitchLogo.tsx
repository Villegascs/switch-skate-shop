import React from "react";

export function SwitchLogo({
  className = "w-11 h-11",
  ringClassName = "border border-black/15",
}: {
  className?: string;
  ringClassName?: string;
}) {
  return (
    <div
      className={`rounded-full overflow-hidden bg-white shrink-0 flex items-center justify-center shadow-sm ${ringClassName} ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/switch-logo.jpg"
        alt="Switch Skate Shop Bilbao"
        className="w-full h-full object-cover scale-[1.06]"
      />
    </div>
  );
}
