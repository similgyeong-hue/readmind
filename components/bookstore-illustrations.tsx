import React from "react";

export function EmptyBookshelfIllustration({
  className = "h-24 w-24",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 100"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="14"
        y="76"
        width="92"
        height="7"
        rx="3.5"
        fill="#DFCEB5"
        stroke="#8A7261"
        strokeWidth="1.5"
      />
      <rect
        x="24"
        y="34"
        width="16"
        height="42"
        rx="2"
        fill="#C0674A"
        fillOpacity="0.25"
        stroke="#6B4226"
        strokeWidth="1.5"
      />
      <rect
        x="43"
        y="42"
        width="14"
        height="34"
        rx="2"
        fill="#7C8F6B"
        fillOpacity="0.25"
        stroke="#6B4226"
        strokeWidth="1.5"
      />
      <path
        d="M62 46 L76 42 L84 74 L70 77 Z"
        fill="#D9A441"
        fillOpacity="0.25"
        stroke="#6B4226"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="94" cy="30" r="3" fill="#D9A441" fillOpacity="0.6" />
      <path
        d="M94 21v4M94 35v4M85 30h4M99 30h4"
        stroke="#C0674A"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SleepingBookIllustration({
  className = "h-24 w-24",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 100"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M24 34 C24 29 28 26 33 26 H86 C90 26 94 29 94 34 V70 C94 74 90 78 86 78 H33 C28 78 24 74 24 70 Z"
        fill="#FFFBF3"
        stroke="#6B4226"
        strokeWidth="1.6"
      />
      <path d="M34 26 V78" stroke="#EADBC4" strokeWidth="2" />
      <path
        d="M48 48 Q52 52 56 48 M68 48 Q72 52 76 48"
        stroke="#6B4226"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M59 57 Q62 60 65 57"
        stroke="#C0674A"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <text
        x="86"
        y="24"
        fill="#8A7261"
        fontSize="11"
        fontFamily="serif"
        fontStyle="italic"
      >
        z
      </text>
      <text
        x="94"
        y="16"
        fill="#C0674A"
        fontSize="9"
        fontFamily="serif"
        fontStyle="italic"
      >
        z
      </text>
    </svg>
  );
}

export function MagnifierBookIllustration({
  className = "h-24 w-24",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 100"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="26"
        y="26"
        width="52"
        height="56"
        rx="4"
        fill="#F3E9D8"
        stroke="#6B4226"
        strokeWidth="1.6"
      />
      <path
        d="M36 40 H64 M36 49 H58 M36 58 H52"
        stroke="#8A7261"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle
        cx="72"
        cy="56"
        r="16"
        fill="#FFFBF3"
        fillOpacity="0.9"
        stroke="#C0674A"
        strokeWidth="2"
      />
      <path
        d="M84 68 L96 80"
        stroke="#6B4226"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BookSectionDivider() {
  return (
    <div className="flex items-center gap-3 py-1">
      <div className="h-px flex-1 border-t border-dashed border-[#DFCEB5]" />
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-4 w-4 text-[#8A7261]/70"
        aria-hidden="true"
      >
        <path
          d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      <div className="h-px flex-1 border-t border-dashed border-[#DFCEB5]" />
    </div>
  );
}
