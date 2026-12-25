"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

interface CustomSelectProps {
  id: string;
  name: string;
  options: readonly string[];
  defaultValue?: string;
}

export function CustomSelect({
  id,
  name,
  options,
  defaultValue,
}: CustomSelectProps) {
  const [selected, setSelected] = useState(defaultValue ?? options[0] ?? "");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  return (
    <div ref={containerRef} className="relative mt-1.5">
      <input type="hidden" name={name} value={selected} />
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-11 w-full items-center justify-between rounded-lg border border-sand bg-photo-tile/50 px-3 text-left font-sans text-sm text-forest transition-colors focus:border-forest focus:outline-none"
      >
        <span className="truncate">{selected}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-forest transition-transform ${
            open ? "rotate-180" : ""
          }`}
          strokeWidth={1.8}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-lg border border-sand bg-ivory py-1 font-sans text-sm shadow-lg"
        >
          {options.map((opt) => {
            const isSelected = opt === selected;
            return (
              <li
                key={opt}
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  setSelected(opt);
                  setOpen(false);
                }}
                className={`cursor-pointer px-3.5 py-2 transition-colors ${
                  isSelected
                    ? "bg-forest font-medium text-cream"
                    : "text-forest hover:bg-photo-tile"
                }`}
              >
                {opt}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
