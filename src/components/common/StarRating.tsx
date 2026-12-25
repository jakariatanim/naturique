"use client";

import { useState } from "react";
import { toBn } from "@/lib/format";

interface StarRatingDisplayProps {
  rating: number;
  size?: "sm" | "md" | "lg";
  showValue?: boolean;
}

const SIZE_CLASSES = {
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-6 w-6",
};

function StarGlyph({
  fillPercent,
  className,
  idSuffix,
}: {
  fillPercent: number;
  className: string;
  idSuffix: string;
}) {
  const clamped = Math.max(0, Math.min(100, fillPercent));
  const clipId = `star-clip-${idSuffix}`;

  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <rect x="0" y="0" width={`${clamped}%`} height="100%" />
        </clipPath>
      </defs>
      {/* Empty outline star */}
      <path
        d="M12 2.4l2.9 5.88 6.49.94-4.7 4.58 1.11 6.46L12 17.2l-5.8 3.06 1.11-6.46-4.7-4.58 6.49-.94L12 2.4z"
        fill="#E9DEC9"
        stroke="#C6B296"
        strokeWidth="1"
      />
      {/* Filled portion (0%, 50%, or 100%) */}
      {clamped > 0 && (
        <path
          d="M12 2.4l2.9 5.88 6.49.94-4.7 4.58 1.11 6.46L12 17.2l-5.8 3.06 1.11-6.46-4.7-4.58 6.49-.94L12 2.4z"
          fill="#D49A3A"
          clipPath={`url(#${clipId})`}
        />
      )}
    </svg>
  );
}

export function StarRatingDisplay({
  rating,
  size = "sm",
  showValue = false,
}: StarRatingDisplayProps) {
  const sizeCls = SIZE_CLASSES[size];
  const uid = `${Math.round(rating * 10)}-${size}`;

  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((starIndex) => {
        const diff = rating - (starIndex - 1);
        const fillPercent = diff >= 1 ? 100 : diff >= 0.5 ? 50 : 0;
        return (
          <StarGlyph
            key={starIndex}
            fillPercent={fillPercent}
            className={sizeCls}
            idSuffix={`${uid}-${starIndex}`}
          />
        );
      })}
      {showValue && (
        <span className="ml-1.5 text-xs font-semibold text-espresso-muted tabular-nums">
          {toBn(rating.toFixed(1))}
        </span>
      )}
    </span>
  );
}

interface StarRatingPickerProps {
  value: number;
  onChange: (value: number) => void;
}

export function StarRatingPicker({ value, onChange }: StarRatingPickerProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const displayValue = hovered ?? value;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        className="inline-flex items-center gap-1"
        onMouseLeave={() => setHovered(null)}
        role="radiogroup"
        aria-label="রেটিং বেছে নিন"
      >
        {[1, 2, 3, 4, 5].map((starIndex) => {
          const halfVal = starIndex - 0.5;
          const fullVal = starIndex;
          const diff = displayValue - (starIndex - 1);
          const fillPercent = diff >= 1 ? 100 : diff >= 0.5 ? 50 : 0;

          return (
            <div key={starIndex} className="relative h-8 w-8">
              <StarGlyph
                fillPercent={fillPercent}
                className="h-8 w-8 transition-transform"
                idSuffix={`pick-${starIndex}-${Math.round(displayValue * 10)}`}
              />
              {/* Left half click target */}
              <button
                type="button"
                aria-label={`${halfVal} স্টার`}
                onMouseEnter={() => setHovered(halfVal)}
                onClick={() => onChange(halfVal)}
                className="absolute inset-y-0 left-0 w-1/2 cursor-pointer"
              />
              {/* Right half click target */}
              <button
                type="button"
                aria-label={`${fullVal} স্টার`}
                onMouseEnter={() => setHovered(fullVal)}
                onClick={() => onChange(fullVal)}
                className="absolute inset-y-0 right-0 w-1/2 cursor-pointer"
              />
            </div>
          );
        })}
      </div>

      <span className="rounded-md bg-photo-tile px-2.5 py-1 text-xs font-semibold text-forest tabular-nums">
        {toBn(value.toFixed(1))} / ৫ স্টার
      </span>
    </div>
  );
}
