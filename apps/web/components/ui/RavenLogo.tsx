import React from "react";

export function RavenLogo({
  className = "h-7 w-7",
  color = "currentColor",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Sleek geometric Raven head & crest */}
      <path
        d="M16 2L8.5 13.5L16 10.5L23.5 13.5L16 2Z"
        fill={color}
      />
      {/* Left Wing */}
      <path
        d="M8.5 13.5L2 17.5L5.5 25L11.5 19.5L8.5 13.5Z"
        fill={color}
        fillOpacity="0.9"
      />
      {/* Right Wing */}
      <path
        d="M23.5 13.5L30 17.5L26.5 25L20.5 19.5L23.5 13.5Z"
        fill={color}
        fillOpacity="0.9"
      />
      {/* Center Tail & Keel */}
      <path
        d="M11.5 19.5L16 29L20.5 19.5L16 22.5L11.5 19.5Z"
        fill={color}
      />
      {/* Internal Negative Space Aperture */}
      <polygon
        points="16,12 13.5,17 16,19.5 18.5,17"
        fill="#07090E"
      />
    </svg>
  );
}

export default RavenLogo;
