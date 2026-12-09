import Link from "next/link";

// Landing page for a completed Stripe Checkout payment (success_url of
// the per-order checkout session). Static thank-you copy only — it does
// not verify the session itself; the payment receipt comes from Stripe
// by email, and the order record is the source of truth. A future step
// could verify the session server-side here with STRIPE_SECRET_KEY.
export default function OrderSuccess() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-24 text-center">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gold-500/20 border-2 border-gold-400 text-gold-300 mb-6">
        <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <span className="font-mono text-xs uppercase tracking-widest text-gold-300">
        Payment Received
      </span>
      <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-bold text-parchment-100">
        Thank you — your restoration is underway.
      </h1>
      <p className="mx-auto mt-4 max-w-lg text-sm sm:text-base text-parchment-200/80 leading-relaxed">
        We have your payment, and your story is in master hands. Our archival
        director will reach out within 24 hours with your delivery timeline.
        Prints, if any, ship after your restoration is complete. Our Love It
        Or $0 pledge covers the restoration — if you don&apos;t love it, we
        refund the restoration in full. Prints are final sale once printed,
        and if anything isn&apos;t right, we&apos;ll do everything we can to
        make it right.
      </p>
      <div className="mt-10">
        <Link
          href="/"
          className="inline-flex rounded-full bg-gold-500 px-8 py-3 text-sm font-semibold text-ink-950 hover:brightness-110 shadow-lg shadow-gold-500/20"
        >
          Return to Homepage
        </Link>
      </div>
    </div>
  );
}
