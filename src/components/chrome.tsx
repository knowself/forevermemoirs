"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";

export function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-ink-950/85 backdrop-blur-md border-b border-gold-500/20 py-3 shadow-2xl shadow-black/50"
          : "bg-transparent border-b border-white/5 py-4"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6">
        <Link href="/" className="group flex items-center py-1">
          <img
            src="/images/logo-full.png"
            alt="ForeverMemoirs"
            className="h-16 w-16 md:h-20 md:w-20 object-contain transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
          />
        </Link>

        <nav className="flex items-center gap-3 sm:gap-8 text-sm">
          <Link
            href="/#restoration"
            className="hidden md:inline-block text-parchment-200/80 hover:text-gold-300 transition-colors"
          >
            Photo Lab
          </Link>
          <Link
            href="/#tiers"
            className="hidden md:inline-block text-parchment-200/80 hover:text-gold-300 transition-colors"
          >
            Offer Ladder
          </Link>
          <Link
            href="/gift"
            className={`hidden md:inline-block transition-colors ${
              pathname === "/gift"
                ? "text-gold-300 font-medium"
                : "text-parchment-200/80 hover:text-gold-300"
            }`}
          >
            Give a Gift
          </Link>
          {/* Services dropdown — families + business sub-menu */}
          <div
            className="relative hidden md:block"
            onMouseEnter={() => setServicesOpen(true)}
            onMouseLeave={() => setServicesOpen(false)}
          >
            <button
              type="button"
              aria-expanded={servicesOpen}
              onClick={() => setServicesOpen((v) => !v)}
              className={`inline-flex items-center gap-1 transition-colors ${
                pathname.startsWith("/business")
                  ? "text-gold-300 font-medium"
                  : "text-parchment-200/80 hover:text-gold-300"
              }`}
            >
              Services
              <svg
                className={`w-3 h-3 transition-transform duration-200 ${servicesOpen ? "rotate-180" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {servicesOpen && (
              <div className="absolute right-0 top-full pt-3 w-72">
                <div className="rounded-2xl border border-gold-500/25 bg-ink-950/95 backdrop-blur-md shadow-2xl shadow-black/60 p-3 space-y-4">
                  <div>
                    <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-gold-400/70">
                      For Families
                    </p>
                    <Link
                      href="/order"
                      onClick={() => setServicesOpen(false)}
                      className="block rounded-xl px-3 py-2 text-parchment-200/85 hover:bg-white/5 hover:text-gold-300 transition-colors"
                    >
                      Photo Restoration
                    </Link>
                    <Link
                      href="/#tiers"
                      onClick={() => setServicesOpen(false)}
                      className="block rounded-xl px-3 py-2 text-parchment-200/85 hover:bg-white/5 hover:text-gold-300 transition-colors"
                    >
                      Films &amp; Tributes
                    </Link>
                    <Link
                      href="/gift"
                      onClick={() => setServicesOpen(false)}
                      className="block rounded-xl px-3 py-2 text-parchment-200/85 hover:bg-white/5 hover:text-gold-300 transition-colors"
                    >
                      Give a Gift
                    </Link>
                  </div>
                  <div className="border-t border-white/5 pt-3">
                    <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-gold-400/70">
                      For Business
                    </p>
                    <Link
                      href="/business"
                      onClick={() => setServicesOpen(false)}
                      className="block rounded-xl px-3 py-2 text-sm text-parchment-200/60 hover:bg-white/5 hover:text-gold-300 transition-colors"
                    >
                      All business services →
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
          <Link
            href="/about"
            className={`transition-colors ${
              pathname === "/about"
                ? "text-gold-300 font-medium"
                : "text-parchment-200/80 hover:text-gold-300"
            }`}
          >
            Our Story
          </Link>
          <Link
            href="/memorials"
            className={`hidden md:inline-block transition-colors ${
              pathname.startsWith("/memorials")
                ? "text-gold-300 font-medium"
                : "text-parchment-200/80 hover:text-gold-300"
            }`}
          >
            Living Memorials
          </Link>
          <a
            href="https://www.facebook.com/ForeverMemoirs"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="ForeverMemoirs on Facebook"
            className="hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-parchment-200/80 transition-colors hover:border-gold-400 hover:text-gold-300"
          >
            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
          </a>
          <Link
            href="/order"
            className="relative group overflow-hidden rounded-full px-3 py-1.5 sm:px-5 sm:py-2 min-h-[44px] inline-flex items-center text-[11px] sm:text-xs font-medium tracking-wide transition-all duration-300 hover:shadow-lg hover:shadow-gold-500/25 active:scale-95"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-gold-500 via-gold-400 to-gold-600 transition-all duration-300 group-hover:brightness-110" />
            <span className="relative text-ink-950 font-semibold flex items-center gap-1.5">
              <span>Restore a Photo</span>
              <span className="text-[11px] opacity-75 font-normal">($49)</span>
              <svg className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </span>
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function MobileCTA() {
  const pathname = usePathname();
  // Don't cover the order form's own submit button, and keep sales CTAs
  // off memorial pages — a Living Memorial is no place for one.
  if (pathname === "/order" || pathname.startsWith("/memorials")) return null;
  return (
    <div className="fixed bottom-0 inset-x-0 z-50 md:hidden">
      <div className="border-t border-gold-500/25 bg-ink-950/90 backdrop-blur-md px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Link
          href="/order"
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold-500 via-gold-400 to-gold-600 text-sm font-bold text-ink-950 shadow-lg shadow-gold-500/25 active:scale-[0.98]"
        >
          <span>Restore a Photo</span>
          <span className="rounded-full bg-ink-950/20 px-2 py-0.5 font-mono text-xs">$49</span>
        </Link>
        <p className="mt-1.5 text-center text-[10px] text-parchment-200/50">
          48-hour turnaround • Love it or $0
        </p>
      </div>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="relative border-t border-gold-500/15 bg-ink-950 text-parchment-200/70 overflow-hidden">
      {/* Subtle backdrop glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-48 bg-radial-gold pointer-events-none opacity-40" />

      <div className="mx-auto max-w-6xl px-6 pt-16 pb-28 md:pb-12 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/5">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center">
              <img
                src="/images/logo-full.png"
                alt="ForeverMemoirs"
                className="h-16 w-16 object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
              />
            </div>
            <p className="font-serif italic text-gold-300/90 text-lg">
              &ldquo;No life story should go untold.&rdquo;
            </p>
            <p className="text-sm leading-relaxed text-parchment-200/60 max-w-sm">
              Archival family documentary films and AI-assisted photo restoration.
              Preserving voices, faces, and generational memories with uncompromising human craft.
            </p>
            <div className="pt-2 flex items-center gap-2 text-xs text-parchment-200/50">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Finley, California • Remote Worldwide</span>
            </div>
            <a
              href="https://www.facebook.com/ForeverMemoirs"
              target="_blank"
              rel="noopener noreferrer"
              className="pt-1 inline-flex items-center gap-2 text-sm text-parchment-200/70 hover:text-gold-300 transition-colors"
            >
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
              Follow us on Facebook
            </a>
          </div>

          {/* Offer Ladder Links */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="font-serif text-sm tracking-wider uppercase text-gold-300/80 font-semibold">
              The Offer Ladder
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/order?tier=rescue" className="hover:text-gold-300 transition-colors flex items-center justify-between group">
                  <span>Memory Rescue (Single Photo)</span>
                  <span className="text-gold-400 text-xs font-mono group-hover:underline">$49</span>
                </Link>
              </li>
              <li>
                <Link href="/order?tier=shoebox" className="hover:text-gold-300 transition-colors flex items-center justify-between group">
                  <span>The Shoebox (5 Photos + Video Tribute)</span>
                  <span className="text-gold-400 text-xs font-mono group-hover:underline">$149</span>
                </Link>
              </li>
              <li>
                <Link href="/order?tier=memoir" className="hover:text-gold-300 transition-colors flex items-center justify-between group">
                  <span>The Memoir Film (Interviews + Archive)</span>
                  <span className="text-gold-400 text-xs font-mono group-hover:underline">$997</span>
                </Link>
              </li>
              <li>
                <Link href="/order?tier=biography" className="hover:text-gold-300 transition-colors flex items-center justify-between group">
                  <span>The Biography (Full Archival Treatment)</span>
                  <span className="text-gold-400 text-xs font-mono group-hover:underline">$2,997</span>
                </Link>
              </li>
              <li>
                <Link href="/order?tier=lifecharts" className="hover:text-gold-300 transition-colors flex items-center justify-between group">
                  <span>LifeCharts 2.0 (Annual Video Diary)</span>
                  <span className="text-gold-400 text-xs font-mono group-hover:underline">$297/yr</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Archival Pledge Column */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="font-serif text-sm tracking-wider uppercase text-gold-300/80 font-semibold">
              The Archival Pledge
            </h4>
            <div className="rounded-xl border border-gold-500/20 bg-ink-900/60 p-4 text-xs leading-relaxed text-parchment-200/70 space-y-2">
              <p className="font-medium text-parchment-100 flex items-center gap-1.5">
                <svg className="w-4 h-4 text-gold-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 1.944A11.954 11.954 0 012.166 5C2.056 5.649 2 6.319 2 7c0 5.225 3.34 9.67 8 11.317C14.66 16.67 18 12.225 18 7c0-.682-.057-1.35-.166-2.001A11.954 11.954 0 0110 1.944zM11 14a1 1 0 11-2 0 1 1 0 012 0zm0-7a1 1 0 10-2 0v3a1 1 0 102 0V7z" clipRule="evenodd" />
                </svg>
                100% Client Ownership
              </p>
              <p>
                Your family&apos;s memories never train external public models. Every restoration passes human QC so faces remain genuine.
              </p>
              <p className="text-gold-400/90 font-medium pt-1">
                48-Hour Turnaround • Love it or $0
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-parchment-200/40">
          <p>© {new Date().getFullYear()} ForeverMemoirs. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/about" className="hover:text-gold-300 transition-colors">Origins & Heritage</Link>
            <Link href="/lifecharts" className="hover:text-gold-300 transition-colors">LifeCharts 2.0</Link>
            {/* LEGAL LINKS — Launch Document Section B items 7-8. The privacy
                policy and terms of service are REQUIRED before the site accepts
                a single upload. They live at /privacy and /terms. If you add a
                new page that collects user data, link its policy here too. */}
            <Link href="/privacy" className="hover:text-gold-300 transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-gold-300 transition-colors">Terms of Service</Link>
            <Link href="/glossary" className="hover:text-gold-300 transition-colors">Glossary</Link>
            <Link href="/business" className="hover:text-gold-300 transition-colors">For Business</Link>
            <Link href="/order" className="hover:text-gold-300 transition-colors">Start Order</Link>
            <span>Finley, CA</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
