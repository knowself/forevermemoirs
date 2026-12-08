import Link from "next/link";
import { PRINT_FAMILIES, formatPrice } from "../lib/prints";

export function PrintsMenu() {
  return (
    <section id="prints" className="mx-auto max-w-6xl px-6 py-16 sm:py-20 relative z-10">
      <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
        <span className="text-xs uppercase tracking-widest text-gold-300 font-semibold">
          Physical Prints
        </span>
        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-parchment-100">
          Hold the memory in your hands
        </h2>
        <p className="text-sm sm:text-base text-parchment-200/70 leading-relaxed">
          A restored photo shouldn&apos;t live only on a screen. Choose a
          museum-grade print of your restoration — made to order, shipped
          straight to your door, or to someone you love. Sizes are shown
          width × height.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {PRINT_FAMILIES.map((family) => (
          <div
            key={family.id}
            className="rounded-3xl border border-white/10 bg-ink-950/80 p-6 sm:p-8 flex flex-col"
          >
            <h3 className="font-serif text-2xl font-bold text-parchment-100">
              {family.name}
            </h3>
            <p className="mt-1 text-xs uppercase tracking-wider text-gold-300 font-semibold">
              {family.tagline}
            </p>
            <p className="mt-3 text-sm text-parchment-200/70 leading-relaxed">
              {family.description}
            </p>

            <div className="mt-5 flex-1">
              {family.sizes.map((size) => (
                <div
                  key={size.label}
                  className="flex items-baseline justify-between border-b border-white/5 py-2.5 last:border-b-0"
                >
                  <span className="text-sm text-parchment-100 font-medium">
                    {size.label}
                  </span>
                  <span className="font-serif text-lg font-bold text-gold-300">
                    {formatPrice(size.price)}
                  </span>
                </div>
              ))}
            </div>

            <p className="mt-4 text-xs text-parchment-200/50">{family.note}</p>
          </div>
        ))}
      </div>

      <div className="mx-auto mt-10 max-w-3xl rounded-3xl border border-gold-500/25 bg-ink-950/70 p-6 sm:p-8 text-center space-y-3">
        <p className="text-sm text-parchment-200/80 leading-relaxed">
          Prices include standard shipping anywhere in the US. Need a size
          you don&apos;t see here — even a panoramic or oversized print?
          Choose <strong className="text-gold-300">Custom size</strong> when
          you order, tell us the dimensions, and we&apos;ll quote it at the
          same margin before anything is printed. And because every print
          starts from your original photo, we&apos;ll always advise the
          largest size your photo can hold beautifully.
        </p>
        <p className="text-sm text-parchment-200/80 leading-relaxed">
          Sending it as a gift? Every gift order ships in plain packaging
          with a free ForeverMemoirs gift note — no prices, no packing slips.
        </p>
        <div className="pt-2">
          <Link
            href="/order"
            className="inline-flex rounded-full bg-gradient-to-r from-gold-500 via-gold-400 to-gold-600 px-8 py-3.5 text-sm font-bold text-ink-950 hover:brightness-110 shadow-lg shadow-gold-500/25 active:scale-95"
          >
            Add Prints to Your Restoration
          </Link>
        </div>
      </div>
    </section>
  );
}
