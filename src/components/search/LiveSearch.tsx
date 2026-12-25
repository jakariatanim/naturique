"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import {
  POPULAR_SEARCH_TERMS,
  smartSearchProducts,
} from "@/lib/smartSearch";
import type { Product } from "@/types";

interface LiveSearchProps {
  products: Product[];
  autoFocus?: boolean;
  dark?: boolean;
  className?: string;
  onSelect?: () => void;
}

export function LiveSearch({
  products,
  autoFocus = false,
  dark = false,
  className = "",
  onSelect,
}: LiveSearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const matches = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    return smartSearchProducts(products, trimmed, 6);
  }, [products, query]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    setOpen(false);
    onSelect?.();
    if (trimmed) {
      router.push(`/shop?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/shop");
    }
  };

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <form
        onSubmit={handleSubmit}
        className={`flex h-10 items-center rounded-lg border px-3 transition-colors ${
          dark
            ? "border-forest-soft bg-forest/65 focus-within:border-honey focus-within:bg-forest"
            : "border-sand bg-ivory focus-within:border-honey"
        }`}
      >
        <Search
          className={`h-4 w-4 shrink-0 ${
            dark ? "text-footer-text/70" : "text-espresso-muted"
          }`}
          strokeWidth={1.6}
        />
        <input
          type="search"
          value={query}
          autoFocus={autoFocus}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="খুঁজুন (ঘি, ghee, modhu...)"
          className={`w-full bg-transparent pl-2.5 text-sm focus:outline-none ${
            dark
              ? "text-cream placeholder:text-footer-text/60"
              : "text-forest placeholder:text-espresso-muted"
          }`}
        />
      </form>

      {/* Dropdown: Popular Suggestions when empty, Smart Matches when typing */}
      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-sand bg-ivory shadow-lg">
          {query.trim().length === 0 ? (
            <div className="p-3.5">
              <p className="text-xs font-medium text-espresso-muted">
                জনপ্রিয় সার্চ
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {POPULAR_SEARCH_TERMS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      setQuery(term);
                      setOpen(true);
                    }}
                    className="rounded-md border border-sand bg-photo-tile/70 px-2.5 py-1 text-xs font-medium text-forest transition-colors hover:border-forest hover:bg-forest hover:text-cream"
                  >
                    {term}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-espresso-muted">
                বাংলা, ইংরেজি বা বাজেট (যেমন ৫০০) লিখেও খুঁজতে পারবেন।
              </p>
            </div>
          ) : matches.length > 0 ? (
            <>
              <ul className="divide-y divide-sand/60">
                {matches.map((product) => (
                  <li key={product.id}>
                    <Link
                      href={`/product/${product.id}`}
                      onClick={() => {
                        setOpen(false);
                        setQuery("");
                        onSelect?.();
                      }}
                      className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-linen"
                    >
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-sand bg-photo-tile">
                        <Image
                          src={product.thumbnail}
                          alt={product.name}
                          fill
                          sizes="44px"
                          className="object-contain p-1 mix-blend-multiply"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-forest">
                          {product.name}
                        </p>
                        <p className="text-xs text-espresso-muted">
                          {product.categories[0] || ""}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-forest tabular-nums">
                        ৳{product.price}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href={`/shop?q=${encodeURIComponent(query.trim())}`}
                onClick={() => {
                  setOpen(false);
                  onSelect?.();
                }}
                className="block border-t border-sand bg-photo-tile/60 px-3 py-2 text-center text-xs font-medium text-terracotta transition-colors hover:bg-linen"
              >
                সকল ফলাফল দেখুন
              </Link>
            </>
          ) : (
            <div className="px-4 py-4 text-center">
              <p className="text-sm text-espresso-muted">
                কোনো পণ্য পাওয়া যায়নি
              </p>
              <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
                {POPULAR_SEARCH_TERMS.slice(0, 4).map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="rounded-md border border-sand bg-photo-tile/60 px-2 py-0.5 text-xs text-forest hover:border-forest"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
