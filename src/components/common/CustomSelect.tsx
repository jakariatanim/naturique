"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

export interface CustomSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface CustomSelectProps {
  options: CustomSelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  name?: string;
  id?: string;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
  wrapperClassName?: string;
}

const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function CustomSelect({
  options,
  value,
  defaultValue = "",
  onChange,
  placeholder = "নির্বাচন করুন",
  name,
  id,
  disabled = false,
  ariaLabel,
  className = "",
  wrapperClassName = "",
}: CustomSelectProps) {
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState(defaultValue);
  const currentValue = isControlled ? value : internalValue;

  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [menuStyle, setMenuStyle] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const selectedOption = options.find((opt) => opt.value === currentValue);
  const displayLabel = selectedOption ? selectedOption.label : placeholder;

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const gap = 6;
    const margin = 12;
    const spaceBelow = window.innerHeight - rect.bottom - gap - margin;
    const spaceAbove = rect.top - gap - margin;
    const desiredHeight = Math.min(options.length * 38 + 12, 260);

    const openUpward = spaceBelow < 160 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(
      120,
      Math.min(260, openUpward ? spaceAbove : spaceBelow)
    );
    const actualHeight = Math.min(desiredHeight, maxHeight);
    const top = openUpward
      ? Math.max(margin, rect.top - gap - actualHeight)
      : Math.min(window.innerHeight - actualHeight - margin, rect.bottom + gap);

    const maxWidth = Math.min(window.innerWidth - margin * 2, 420);
    const width = Math.min(Math.max(rect.width, 160), maxWidth);
    const left = Math.min(
      Math.max(margin, rect.left),
      window.innerWidth - width - margin
    );

    setMenuStyle({ top, left, width, maxHeight });
  };

  useIsoLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const selectedIdx = options.findIndex((o) => o.value === currentValue);
    setHighlightedIndex(selectedIdx >= 0 ? selectedIdx : 0);

    const handleScrollOrResize = () => updatePosition();
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [open, options.length, currentValue]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleEsc = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  useEffect(() => {
    if (!open || highlightedIndex < 0) return;
    const item = menuRef.current?.querySelector<HTMLLIElement>(
      `[data-index="${highlightedIndex}"]`
    );
    item?.scrollIntoView({ block: "nearest" });
  }, [open, highlightedIndex]);

  const commitSelection = (opt: CustomSelectOption) => {
    if (opt.disabled) return;
    if (!isControlled) {
      setInternalValue(opt.value);
    }
    onChange?.(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      setHighlightedIndex((prev) => {
        for (let i = prev + 1; i < options.length; i++) {
          if (!options[i].disabled) return i;
        }
        return prev;
      });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      setHighlightedIndex((prev) => {
        for (let i = prev - 1; i >= 0; i--) {
          if (!options[i].disabled) return i;
        }
        return prev;
      });
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else if (highlightedIndex >= 0 && options[highlightedIndex]) {
        commitSelection(options[highlightedIndex]);
      }
    }
  };

  return (
    <div className={`relative ${wrapperClassName}`}>
      {name && <input type="hidden" name={name} value={currentValue} />}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`flex w-full items-center justify-between gap-2 text-left font-sans transition-colors ${className} ${
          open ? "border-forest ring-1 ring-forest/20" : ""
        }`}
      >
        <span
          className={`truncate ${
            !selectedOption ? "text-espresso-muted" : ""
          }`}
        >
          {displayLabel}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-espresso-muted transition-transform duration-200 ${
            open ? "rotate-180 text-forest" : ""
          }`}
          strokeWidth={1.8}
        />
      </button>

      {mounted &&
        open &&
        menuStyle &&
        createPortal(
          <ul
            ref={menuRef}
            role="listbox"
            style={{
              position: "fixed",
              top: menuStyle.top,
              left: menuStyle.left,
              minWidth: menuStyle.width,
              maxWidth: "min(92vw, 420px)",
              maxHeight: menuStyle.maxHeight,
            }}
            className="z-[120] overflow-y-auto rounded-xl border border-sand bg-ivory py-1.5 font-sans text-sm text-espresso shadow-xl shadow-forest/15"
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === currentValue;
              const isHighlighted = idx === highlightedIndex;
              return (
                <li
                  key={`${opt.value}-${idx}`}
                  role="option"
                  aria-selected={isSelected}
                  data-index={idx}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onClick={() => commitSelection(opt)}
                  className={`flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-sm leading-snug font-sans transition-colors ${
                    opt.disabled
                      ? "cursor-not-allowed opacity-50"
                      : isSelected
                        ? "bg-forest font-medium text-ivory"
                        : isHighlighted
                          ? "bg-photo-tile text-forest"
                          : "text-espresso hover:bg-photo-tile hover:text-forest"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                  )}
                </li>
              );
            })}
          </ul>,
          document.body
        )}
    </div>
  );
}
