import React from 'react';

interface TitleOverlayProps {
  onStart: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({ onStart }) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4 sm:p-10">
      {/* Top / Left Quiet Editorial Lockup over Calm Negative Space */}
      <div className="pointer-events-auto max-w-sm rounded-xl border border-[#1c1917]/12 bg-[#faf7f2]/92 p-5 shadow-xl sm:max-w-md sm:p-8">
        {/* Bespoke Museum Arch & Heart Crest SVG */}
        <svg
          viewBox="0 0 64 40"
          className="mb-3 h-8 w-12 text-[#9a7138] sm:mb-4 sm:h-9 sm:w-14"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M8 38V20C8 9.5 18.7 2 32 2C45.3 2 56 9.5 56 20V38"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <path
            d="M2 38H62"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M32 28C32 28 24 22.8 24 17.8C24 15.2 26.1 13.2 28.6 13.2C30.2 13.2 31.4 14 32 15.1C32.6 14 33.8 13.2 35.4 13.2C37.9 13.2 40 15.2 40 17.8C40 22.8 32 28 32 28Z"
            fill="#c66b6b"
          />
        </svg>

        <div className="text-[11px] font-semibold tracking-widest text-[#8b6b3e] uppercase sm:text-xs">
          Pre-Birthday Gift · By Kais
        </div>

        <h1 className="font-display mt-1 text-3xl leading-[1.08] font-semibold text-[#1c1917] sm:mt-1.5 sm:text-5xl">
          A World Made for Hiba
        </h1>

        <p className="mt-2.5 text-xs leading-relaxed text-[#574f47] sm:mt-3 sm:text-sm">
          Welcome to Your World, Hiba. Walk hand-in-hand through six sunlit gallery wings of your
          cherished photographs, videos, and a final surprise waiting at the end.
        </p>

        <div className="mt-4 flex items-center gap-3 sm:mt-6">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="min-h-11 cursor-pointer rounded-lg bg-[#1c1917] px-6 py-2.5 text-sm font-semibold tracking-wide text-[#faf7f2] transition-colors hover:bg-[#342e29] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a7138] sm:min-h-12 sm:py-3"
          >
            Enter Museum
          </button>
        </div>
      </div>

      {/* Bottom Safe Margin Flat Control Hint */}
      <div className="flex justify-center">
        <div className="rounded-lg bg-[#faf7f2]/88 px-4 py-2 text-center text-xs font-medium text-[#574f47] shadow-sm">
          Joystick or WASD to Walk Together · Drag Screen to Look · Tap Any Photo or Video to View
        </div>
      </div>
    </div>
  );
};
