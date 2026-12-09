import type { Metadata } from "next";
import Link from "next/link";
import TrackedJoinLink from "../../components/TrackedJoinLink";

export const metadata: Metadata = {
  title: "LifeCharts 2.0 — Annual Family Video Diary | ForeverMemoirs",
  description:
    "LifeCharts 2.0 is an annual family video diary. Your family sends brief videos and milestones all year, and our studio weaves them into a year-end cinematic film. $297 per year, cancel anytime, and your archives remain yours forever.",
};

/* PAYMENT LINK — LifeCharts 2.0 ($297/yr, recurring)
 * Live Stripe payment link, created Dec 8, 2026 in the Derivative Genius
 * Stripe account (acct_1MgWGrAWo6tqaudo). Product "LifeCharts 2.0"
 * (prod_Vm3uJCSPR7deM6), $297/year recurring (price_1UkVmoAWo6tqaudodFu20FHy),
 * payment link plink_1UkVokAWo6tqaudoJaWj0hbr. The charge shows as
 * "Derivative Genius" on the customer's statement.
 */
const JOIN_URL = "https://buy.stripe.com/fZu7sK3P1bQf8qN5wcfjG01";

const INCLUDED = [
  "Drop clips & phone videos into your private vault all year",
  "Quarterly milestone highlight reels",
  "Year-end cinematic family documentary (10–12 mins)",
  "Growth tracking & chronological milestone indexing",
  "Cancel anytime, all archives remain yours forever",
];

const YEAR_STEPS = [
  {
    title: "Join",
    body: "You join for $297 for the year. We set up your family's private vault and send you a welcome note with simple instructions — what to send, and how.",
  },
  {
    title: "Send videos all year",
    body: "Whenever something happens — a birthday, first steps, a holiday, an ordinary Tuesday — drop the clip into your private vault. Phone videos are fine. No filming skill needed.",
  },
  {
    title: "Quarterly highlight reels",
    body: "Every three months you get a short highlight reel of the milestones so far, so the year is never just sitting in a folder waiting.",
  },
  {
    title: "The year-end cut",
    body: "Our studio weaves the year's clips into a 10–12 minute cinematic family documentary, indexed in chronological order, with the milestones tracked as your family grows.",
  },
  {
    title: "Delivery, then another year",
    body: "Your film arrives as a shareable streaming link and stays in your vault. Renew for another year of memories, or cancel anytime — your archives remain yours forever.",
  },
];

function CheckIcon() {
  return (
    <svg
      className="w-5 h-5 mt-0.5 shrink-0 text-gold-400"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.5}
        d="M5 13l4 4L19 7"
      />
    </svg>
  );
}

export default function LifeCharts() {
  return (
    <div className="relative overflow-hidden film-grain py-16 sm:py-24">
      {/* Background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-6xl h-96 bg-radial-gold opacity-15 pointer-events-none" />

      <div className="relative mx-auto max-w-4xl px-6 z-10 space-y-16 sm:space-y-20">
        {/* Header */}
        <div className="text-center space-y-5">
          <h1 className="font-serif text-4xl sm:text-6xl font-bold text-parchment-100 tracking-tight">
            LifeCharts 2.0
          </h1>
          <p className="font-serif italic text-gold-300 text-lg sm:text-2xl">
            Annual Family Video Diary &amp; Year-End Film
          </p>
          <p className="mx-auto max-w-2xl text-base sm:text-lg text-parchment-200/80 leading-relaxed">
            Your family sends brief videos and milestones throughout the year,
            and our studio weaves them into an annual heirloom cinematic film.
            The year your family actually lived — kept, not lost to a phone
            full of clips nobody ever watches.
          </p>
          <div className="pt-2 flex flex-col items-center gap-3">
            <TrackedJoinLink
              href={JOIN_URL}
              location="hero"
              className="rounded-full bg-gradient-to-r from-gold-500 to-gold-400 px-8 py-4 text-sm sm:text-base font-semibold text-ink-950 hover:brightness-110 shadow-lg shadow-gold-500/25 active:scale-95 transition-all min-h-[52px] inline-flex items-center"
            >
              Join LifeCharts 2.0 ($297/yr)
            </TrackedJoinLink>
            <Link
              href="/gift?tier=lifecharts"
              className="text-sm font-medium text-gold-300/80 hover:text-gold-300 transition-colors"
            >
              Give LifeCharts as a gift →
            </Link>
            <p className="text-sm text-parchment-200/60">
              $297 per year. Cancel anytime — your archives remain yours forever.
            </p>
          </div>
        </div>

        {/* How the year works */}
        <section aria-labelledby="how-the-year-works">
          <h2
            id="how-the-year-works"
            className="font-serif text-3xl sm:text-4xl font-bold text-parchment-100 text-center"
          >
            How the year works
          </h2>
          <p className="mt-3 text-center text-base text-parchment-200/70 leading-relaxed max-w-2xl mx-auto">
            Five steps, in order. You send the moments; we do the rest.
          </p>
          <ol className="mt-10 space-y-0">
            {YEAR_STEPS.map((step, idx) => (
              <li key={step.title} className="relative flex gap-5 pb-10 last:pb-0">
                {idx < YEAR_STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute left-[22px] top-12 bottom-0 w-px bg-gold-500/30"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold-500/50 bg-ink-900 font-serif text-lg font-bold text-gold-300"
                >
                  {idx + 1}
                </span>
                <div className="pt-1.5">
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-parchment-100">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-base text-parchment-200/75 leading-relaxed max-w-2xl">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* What's included */}
        <section aria-labelledby="whats-included">
          <div className="rounded-3xl border border-white/10 bg-ink-950/80 p-8 sm:p-12">
            <h2
              id="whats-included"
              className="font-serif text-3xl sm:text-4xl font-bold text-parchment-100"
            >
              What&apos;s included
            </h2>
            <ul className="mt-8 space-y-4 text-base text-parchment-200/85 leading-relaxed">
              {INCLUDED.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <CheckIcon />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-10 border-t border-white/5 pt-8 flex flex-col sm:flex-row sm:items-center gap-5 sm:justify-between">
              <div>
                <p className="font-serif text-4xl sm:text-5xl font-bold text-parchment-100">
                  $297
                  <span className="text-base text-parchment-200/50 font-medium">
                    {" "}
                    / per year
                  </span>
                </p>
                <p className="mt-2 text-sm text-parchment-200/60">
                  Continuous + Annual Cut. Cancel anytime, all archives remain
                  yours forever.
                </p>
              </div>
              <TrackedJoinLink
                href={JOIN_URL}
                location="offer"
                className="shrink-0 rounded-full bg-gradient-to-r from-gold-500 to-gold-400 px-7 py-3.5 text-center text-sm font-semibold text-ink-950 hover:brightness-110 shadow-lg shadow-gold-500/25 active:scale-95 transition-all min-h-[48px] inline-flex items-center justify-center"
              >
                Join LifeCharts 2.0 ($297/yr)
              </TrackedJoinLink>
            </div>
          </div>
        </section>

        {/* Good to know */}
        <section aria-labelledby="good-to-know">
          <h2
            id="good-to-know"
            className="font-serif text-3xl sm:text-4xl font-bold text-parchment-100 text-center"
          >
            Good to know
          </h2>
          <div className="mt-8 space-y-6 text-base text-parchment-200/80 leading-relaxed max-w-3xl mx-auto">
            <p>
              <strong className="text-parchment-100">
                Everything is remote.
              </strong>{" "}
              No strangers in your home, no camera crew. Your family films on
              the phones you already have, wherever you are.
            </p>
            <p>
              <strong className="text-parchment-100">
                Ordinary moments count.
              </strong>{" "}
              The year-end film is not just the big days. The small clips — a
              grandchild&apos;s laugh, a Sunday dinner, a walk around the block —
              are the ones families ask for later.
            </p>
            <p>
              <strong className="text-parchment-100">
                Your vault is private.
              </strong>{" "}
              Only your family and our studio can see what you send. Nothing
              is posted or shared without your say-so.
            </p>
            <p>
              <strong className="text-parchment-100">
                Cancel anytime.
              </strong>{" "}
              If you cancel, everything we have made for you stays yours. Your
              archives remain yours forever.
            </p>
          </div>
          <div className="mt-12 text-center space-y-4">
            <TrackedJoinLink
              href={JOIN_URL}
              location="bottom"
              className="inline-flex min-h-[52px] items-center rounded-full bg-gradient-to-r from-gold-500 to-gold-400 px-8 py-4 text-sm sm:text-base font-semibold text-ink-950 hover:brightness-110 shadow-lg shadow-gold-500/25 active:scale-95 transition-all"
            >
              Join LifeCharts 2.0 ($297/yr)
            </TrackedJoinLink>
            <p className="text-sm text-parchment-200/60">
              Questions? Call{" "}
              <a
                href="tel:+13103799822"
                className="text-gold-300 hover:underline"
              >
                (310) 379-9822
              </a>{" "}
              or write to{" "}
              <a
                href="mailto:joe@forevermemoirs.com"
                className="text-gold-300 hover:underline"
              >
                joe@forevermemoirs.com
              </a>
              .
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
