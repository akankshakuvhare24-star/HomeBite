import React from "react";

interface LogoProps {
  showText?: boolean;
  showTagline?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  isDarkBg?: boolean;
  useImage?: boolean;
}

export function Logo({
  showText = true,
  showTagline = false,
  size = "md",
  className = "",
  isDarkBg = true,
  useImage = false,
}: LogoProps) {
  // Determine sizing
  const dimensions = {
    sm: { logo: "w-8 h-8", text: "text-lg", tagline: "text-[9px]" },
    md: { logo: "w-12 h-12", text: "text-2xl", tagline: "text-[11px]" },
    lg: { logo: "w-20 h-20", text: "text-4xl", tagline: "text-sm" },
    xl: { logo: "w-32 h-32", text: "text-6xl", tagline: "text-lg" },
  }[size];

  // Colors from the brand logo
  const colors = {
    navy: "#1d4b73",       // Primary Navy/Blue
    orange: "#e96e26",     // Vivid Orange
    amber: "#f5af3f",      // Golden/Yellow face
    cream: "#FAF8F2",      // Logo's signature cream background
  };

  if (useImage) {
    return (
      <div className={`flex flex-col items-center justify-center select-none ${className}`}>
        <img
          src="/logo.png"
          alt="HomeBite Logo"
          className={`${
            size === "sm" ? "h-10" :
            size === "md" ? "h-16" :
            size === "lg" ? "h-32" :
            "h-52"
          } w-auto object-contain transition-transform duration-300 hover:scale-102`}
        />
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Scalable Vector Brand Logo */}
      <svg
        viewBox="0 0 100 100"
        className={`${dimensions.logo} flex-shrink-0 transition-transform duration-300 hover:scale-105`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Mask to take a clean scalloped 'bite' out of the house body and roof */}
          <mask id="bite-mask">
            <rect x="0" y="0" width="100" height="100" fill="white" />
            {/* Overlapping circles to create an organic triple-scallop bite mark */}
            <circle cx="71" cy="35" r="11" fill="black" />
            <circle cx="77" cy="45" r="10" fill="black" />
            <circle cx="63" cy="48" r="9" fill="black" />
          </mask>
        </defs>

        {/* Roof Chimney (Left - Solid Rectangle blending into roof) */}
        <rect
          x="28"
          y="18"
          width="8"
          height="14"
          fill={colors.navy}
        />

        {/* House Body (Warm Amber with Bite Mask) */}
        <rect
          x="26"
          y="37"
          width="48"
          height="45"
          rx="10"
          fill={colors.amber}
          mask="url(#bite-mask)"
        />

        {/* Smiley Eyes (Smiling Arches ⌒ ⌒) */}
        {/* Left Eye */}
        <path
          d="M 39,56 C 40,53 44,53 45,56"
          stroke="white"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />
        {/* Right Eye (placed to avoid the bite) */}
        <path
          d="M 53,56 C 54,53 58,53 59,56"
          stroke="white"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />

        {/* Happy Smiling Mouth (U-shape ◡) */}
        <path
          d="M 43,65 Q 49,72 55,65"
          stroke="white"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />

        {/* House Roof (Deep Navy with Bite Mask) */}
        <path
          d="M 12,48 L 50,18 L 88,48"
          stroke={colors.navy}
          strokeWidth="8.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          mask="url(#bite-mask)"
        />
      </svg>

      {/* Brand Text & Tagline */}
      {showText && (
        <div className="flex flex-col justify-center select-none">
          <div className={`font-display font-extrabold tracking-tight ${dimensions.text}`}>
            <span className={isDarkBg ? "text-white" : "text-[#1d4b73]"}>Home</span>
            <span className="text-[#e96e26]">Bite</span>
          </div>
          {showTagline && (
            <span
              className={`font-semibold tracking-wide mt-0.5 ${dimensions.tagline} ${
                isDarkBg ? "text-stone-400" : "text-[#1d4b73]/80"
              }`}
            >
              Home-Cooked Goodness
            </span>
          )}
        </div>
      )}
    </div>
  );
}
