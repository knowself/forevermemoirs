import { NextResponse } from "next/server";
import { PRINT_FAMILIES } from "@/lib/prints";

// One-payment checkout for Memory Rescue orders (Joe, Dec 8, 2026: one
// payment for restoration + prints, paid after the restorer confirms the
// file — the existing no-upfront-payment rule stands).
//
// Creates a per-order Stripe Checkout Session for the order's exact
// combined total, because a fixed payment link cannot carry a total that
// changes with every order's print choices. Calls the Stripe REST API
// directly (no SDK dependency) with the secret key from
// process.env.STRIPE_SECRET_KEY — the key is never hardcoded, never
// logged, and never sent to the browser. Without the key the route
// reports 503; a live end-to-end payment test waits on STRIPE_SECRET_KEY
// being set in Vercel env (Production).
//
// Totals are always re-priced server-side from the canonical price lists
// (TIERS / PRINT_FAMILIES). A total sent by the browser is never trusted.
// Custom-size prints are unpriced until Joe quotes them, so they are
// never folded into a partial charge — the route refuses with
// `custom_quote_required` and the single payment waits for the quote.

const SITE_URL = "https://www.forevermemoirs.com";
const RESCUE_PRICE_CENTS = 4900; // Memory Rescue, $49 per photo.

interface PrintSelection {
  familyId: string;
  size: string; // size label from PRINT_FAMILIES, or "__custom"
  qty: number;
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const { tier, orderId, name, email, prints } = (body ?? {}) as {
    tier?: unknown;
    orderId?: unknown;
    name?: unknown;
    email?: unknown;
    prints?: unknown;
  };

  // One-payment checkout exists only for the Memory Rescue tier.
  if (tier !== "rescue") {
    return NextResponse.json(
      { error: "Checkout is only available for Memory Rescue orders" },
      { status: 400 }
    );
  }
  if (typeof email !== "string" || !email.includes("@")) {
    return NextResponse.json(
      { error: "A valid customer email is required" },
      { status: 400 }
    );
  }

  const selections: PrintSelection[] = Array.isArray(prints) ? prints : [];
  const lineItems: { description: string; amountCents: number; quantity: number }[] = [
    {
      description: "Memory Rescue — single photo archival restoration",
      amountCents: RESCUE_PRICE_CENTS,
      quantity: 1,
    },
  ];
  for (const sel of selections) {
    if (
      !sel ||
      typeof sel !== "object" ||
      typeof (sel as PrintSelection).familyId !== "string" ||
      typeof (sel as PrintSelection).size !== "string"
    ) {
      return NextResponse.json({ error: "Invalid print selection" }, { status: 400 });
    }
    const { familyId, size, qty } = sel as PrintSelection;
    if (size === "__custom") {
      // Unpriced until Joe quotes it. Never charge a partial amount as
      // the "one payment" — the payment waits for the quote.
      return NextResponse.json(
        {
          error: "custom_quote_required",
          message:
            "Custom-size prints are quoted first. We will email your quote, and once you approve it we send one payment link for the whole order.",
        },
        { status: 400 }
      );
    }
    const family = PRINT_FAMILIES.find((f) => f.id === familyId);
    const sizeEntry = family?.sizes.find((s) => s.label === size);
    const quantity = Math.floor(Number(qty));
    if (!family || !sizeEntry || !Number.isFinite(quantity) || quantity < 1 || quantity > 5) {
      return NextResponse.json({ error: "Invalid print selection" }, { status: 400 });
    }
    lineItems.push({
      description: `${family.name} — ${sizeEntry.label}`,
      amountCents: sizeEntry.price * 100,
      quantity,
    });
  }
  const amountTotalCents = lineItems.reduce(
    (sum, item) => sum + item.amountCents * item.quantity,
    0
  );

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    // Everything is validated and priced; only the Stripe call is blocked.
    // The computed total is returned so a test can prove the pricing.
    return NextResponse.json(
      {
        error: "checkout_not_configured",
        message: "Checkout is not configured yet.",
        amountTotalCents,
        currency: "usd",
      },
      { status: 503 }
    );
  }

  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set("success_url", `${SITE_URL}/order/success?session_id={CHECKOUT_SESSION_ID}`);
  params.set("cancel_url", `${SITE_URL}/order?tier=rescue`);
  params.set("customer_email", email);
  if (orderId) {
    params.set("client_reference_id", String(orderId));
    params.set("metadata[order_id]", String(orderId));
  }
  params.set("metadata[tier]", "rescue");
  if (typeof name === "string" && name.trim()) {
    params.set("metadata[customer_name]", name.trim());
  }
  lineItems.forEach((item, i) => {
    params.set(`line_items[${i}][price_data][currency]`, "usd");
    params.set(`line_items[${i}][price_data][product_data][name]`, item.description);
    params.set(`line_items[${i}][price_data][unit_amount]`, String(item.amountCents));
    params.set(`line_items[${i}][quantity]`, String(item.quantity));
  });

  let stripeRes: Response;
  try {
    stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });
  } catch {
    return NextResponse.json(
      { error: "Could not reach Stripe. Please try again." },
      { status: 502 }
    );
  }
  if (!stripeRes.ok) {
    // Log Stripe's detail server-side only; never leak it to the browser.
    const detail = await stripeRes.text();
    console.error("Stripe checkout session failed:", stripeRes.status, detail.slice(0, 300));
    return NextResponse.json(
      { error: "Checkout could not be started. Please try again." },
      { status: 502 }
    );
  }
  const session = (await stripeRes.json()) as { url?: unknown };
  if (typeof session?.url !== "string" || !session.url) {
    console.error("Stripe session created without a URL");
    return NextResponse.json(
      { error: "Checkout could not be started. Please try again." },
      { status: 502 }
    );
  }
  return NextResponse.json({ url: session.url, amountTotalCents, currency: "usd" });
}
