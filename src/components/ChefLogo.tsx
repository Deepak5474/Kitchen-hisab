"use client";

import React from "react";

export function ChefLogo({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="var(--kh-accent)" />
      {/* Chef Hat */}
      <path
        d="M18 30c-3.5 0-6-2.7-6-6 0-3.2 2.4-5.8 5.5-6C18.8 13.5 23 10 28 10c2.2 0 4.3.7 6 2 1.7-1.3 3.8-2 6-2 5 0 9.2 3.5 10.5 8 3.1.2 5.5 2.8 5.5 6 0 3.3-2.5 6-6 6H18z"
        fill="var(--kh-accent-fg)"
      />
      <rect
        x="19"
        y="31.5"
        width="26"
        height="6.5"
        rx="2.5"
        fill="var(--kh-accent-fg)"
        opacity="0.88"
      />
      {/* Spoon */}
      <ellipse cx="22" cy="48" rx="6" ry="4" fill="var(--kh-accent-fg)" />
      <rect x="27" y="46.5" width="22" height="3" rx="1.5" fill="var(--kh-accent-fg)" />
    </svg>
  );
}
