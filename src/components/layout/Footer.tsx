"use client";

import Image from "next/image";
import Link from "next/link";
import type { Category, SiteConfig } from "@/types";

interface FooterProps {
  config: SiteConfig;
  categories?: Category[];
}

export function Footer({ config }: FooterProps) {
  return (
    <footer className="border-t border-forest-soft bg-forest-dark pb-20 text-footer-text md:pb-0">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Row 1: Mobile (Logo left + Social right on same row); Desktop (Logo + Centered Links + Social) */}
        <div className="flex flex-col gap-5 py-6 lg:flex-row lg:items-center lg:justify-between lg:py-7">
          {/* Logo + Social Row on Mobile/Tablet */}
          <div className="flex w-full items-center justify-between lg:contents">
            <Link href="/" className="inline-flex shrink-0 items-center lg:order-1">
              <Image
                src="/images/logo-naturique-white.png"
                alt={config.site_name || "Naturique"}
                width={140}
                height={44}
                className="h-8 w-auto object-contain sm:h-9"
              />
            </Link>

            <div className="flex items-center gap-1.5 sm:gap-2 lg:order-3">
              <a
                href={config.social_links?.facebook || "https://facebook.com"}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-footer-text/80 transition-colors hover:text-[#1877F2]"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </a>

              <a
                href={config.social_links?.instagram || "https://instagram.com"}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-footer-text/80 transition-colors hover:text-[#E4405F]"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>

              <a
                href={config.social_links?.youtube || "https://youtube.com"}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-footer-text/80 transition-colors hover:text-[#FF0000]"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                  <path d="m10 15 5-3-5-3v6Z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Centered Primary Navigation Links */}
          <nav
            aria-label="ফুটার নেভিগেশন"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-center text-[15px] text-footer-text/85 lg:order-2 lg:gap-x-7"
          >
            <Link href="/shop" className="py-1 transition-colors hover:text-honey">
              সকল পণ্য
            </Link>
            <Link href="/pantry" className="py-1 transition-colors hover:text-honey">
              কম্বো অফার
            </Link>
            <Link href="/offers" className="py-1 transition-colors hover:text-honey">
              বিশেষ ছাড়
            </Link>
            <Link
              href="/track-order"
              className="py-1 transition-colors hover:text-honey"
            >
              অর্ডার ট্র্যাক
            </Link>
            <Link href="/faq" className="py-1 transition-colors hover:text-honey">
              সাধারণ প্রশ্ন
            </Link>
            <Link href="/contact" className="py-1 transition-colors hover:text-honey">
              যোগাযোগ
            </Link>
            <Link href="/complaint" className="py-1 transition-colors hover:text-honey">
              অভিযোগ
            </Link>
          </nav>
        </div>

        {/* Row 2: Policies ON TOP + Copyright BELOW, fully centered */}
        <div className="flex flex-col items-center justify-center gap-2 border-t border-forest-soft/70 py-4 text-center text-xs text-footer-text/70">
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
            <Link href="/terms" className="py-1 transition-colors hover:text-honey">
              শর্তাবলি
            </Link>
            <Link href="/privacy" className="py-1 transition-colors hover:text-honey">
              গোপনীয়তা নীতি
            </Link>
            <Link
              href="/return-policy"
              className="py-1 transition-colors hover:text-honey"
            >
              রিটার্ন নীতি
            </Link>
          </div>
          <p>© ২০২৬ {config.site_name} · সর্বস্বত্ব সংরক্ষিত</p>
        </div>
      </div>
    </footer>
  );
}
