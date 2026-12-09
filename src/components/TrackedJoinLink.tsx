"use client";

import Link from "next/link";
import { track } from "@vercel/analytics";
import type { ReactNode } from "react";

// Join button that reports a custom Analytics event so the LifeCharts
// funnel (page view -> Join click -> Stripe payment) is visible in the
// Vercel Analytics dashboard. No personal data in the event — only which
// button on the page was clicked.
export default function TrackedJoinLink({
  href,
  location,
  className,
  children,
}: {
  href: string;
  location: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={className}
      onClick={() => track("lifecharts_join_click", { location })}
    >
      {children}
    </Link>
  );
}
