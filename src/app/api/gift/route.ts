import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, giftCertificates } from "@/lib/db";
import { giftTierById, generateGiftCode, GIFT_POLICY_VERSION } from "@/lib/gifts";

// POST /api/gift — create a gift certificate and start Stripe Checkout.
//
// The certificate is recorded first with status "pending_payment", then a
// Stripe Checkout Session is created for the tier's server-side price
// (amountCents from GIFT_TIERS — a client-sent amount is never trusted).
// The buyer pays on Stripe; success returns to /gift/success?code=... and
// the Stripe webhook (POST /api/webhooks/stripe) flips the certificate to
// "issued" on checkout.session.completed. Cancel returns to /gift — the
// reservation stays pending_payment, so nothing is lost and the buyer can
// try again. Until the webhook fires, the row is a committed-buyer lead.
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      tier,
      buyerName,
      buyerEmail,
      recipientName,
      recipientEmail,
      message,
      deliverAt,
      agreedToTerms,
    } = body ?? {};

    if (!tier || !buyerName || !buyerEmail || !recipientName || !recipientEmail) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    const giftTier = giftTierById(String(tier));
    if (!giftTier) {
      return NextResponse.json({ error: "Unknown gift tier" }, { status: 400 });
    }
    if (!agreedToTerms) {
      return NextResponse.json(
        { error: "Terms agreement is required" },
        { status: 400 }
      );
    }

    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(String(buyerEmail)) || !emailRe.test(String(recipientEmail))) {
      return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
    }

    let parsedDeliverAt: Date | null = null;
    if (deliverAt) {
      parsedDeliverAt = new Date(String(deliverAt));
      if (isNaN(parsedDeliverAt.getTime())) {
        return NextResponse.json({ error: "Invalid delivery date" }, { status: 400 });
      }
    }

    if (!db) {
      return NextResponse.json(
        { error: "Gift service is not configured yet" },
        { status: 503 }
      );
    }

    // Generate a unique code; retry once on the (astronomically unlikely)
    // unique collision.
    let code = generateGiftCode();
    const consentAt = new Date();
    const values = {
      code,
      tier: giftTier.id,
      amountCents: giftTier.amountCents,
      buyerName: String(buyerName).trim(),
      buyerEmail: String(buyerEmail).trim(),
      recipientName: String(recipientName).trim(),
      recipientEmail: String(recipientEmail).trim(),
      message: message ? String(message).trim().slice(0, 500) : null,
      deliverAt: parsedDeliverAt,
      status: "pending_payment",
      agreedToTerms: true,
      agreedToTermsAt: consentAt,
      termsVersion: GIFT_POLICY_VERSION,
    };

    let inserted;
    try {
      inserted = await db.insert(giftCertificates).values(values).returning();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "";
      if (msg.includes("gift_certificates_code_key") || msg.includes("duplicate key")) {
        code = generateGiftCode();
        inserted = await db
          .insert(giftCertificates)
          .values({ ...values, code })
          .returning();
      } else {
        throw e;
      }
    }

    const cert = inserted[0];
    console.log("New ForeverMemoirs gift certificate:", {
      code: cert.code,
      tier: cert.tier,
      buyerEmail: cert.buyerEmail,
    });

    // EMAIL SEAM: when buyer-email sending is configured (Postmark/Resend via
    // joe@forevermemoirs.com), send the buyer their receipt here and schedule
    // the recipient's certificate for deliverAt. Until then the buyer prints
    // or forwards the certificate from /gift/success after paying.
    console.log(
      `[gift-email-seam] Would email receipt to ${cert.buyerEmail} and ` +
        `certificate to ${cert.recipientEmail} ` +
        (cert.deliverAt ? `scheduled for ${cert.deliverAt.toISOString()}` : "immediately")
    );

    // Start Stripe Checkout for the tier's server-side price. The
    // certificate row already exists as pending_payment, so if Stripe is
    // unreachable the reservation is still saved and the buyer can retry —
    // the code comes back in the error response so nothing is lost.
    const SITE_URL = "https://www.forevermemoirs.com";
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      return NextResponse.json(
        {
          error: "checkout_not_configured",
          message:
            "Checkout is not configured yet. Your gift is reserved — we will email your payment link.",
          code: cert.code,
          amountCents: giftTier.amountCents,
          currency: "usd",
        },
        { status: 503 }
      );
    }

    const params = new URLSearchParams();
    params.set("mode", "payment");
    params.set(
      "success_url",
      `${SITE_URL}/gift/success?code=${encodeURIComponent(cert.code)}`
    );
    params.set("cancel_url", `${SITE_URL}/gift?tier=${giftTier.id}`);
    params.set("customer_email", cert.buyerEmail);
    params.set("client_reference_id", cert.code);
    params.set("metadata[giftCode]", cert.code);
    params.set("metadata[tier]", giftTier.id);
    params.set("metadata[buyer_email]", cert.buyerEmail);
    params.set("metadata[recipient_email]", cert.recipientEmail);
    params.set("line_items[0][price_data][currency]", "usd");
    params.set(
      "line_items[0][price_data][product_data][name]",
      `ForeverMemoirs gift certificate — ${giftTier.name} for ${cert.recipientName}`
    );
    params.set(
      "line_items[0][price_data][unit_amount]",
      String(giftTier.amountCents)
    );
    params.set("line_items[0][quantity]", "1");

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
        {
          error: "Could not reach Stripe. Please try again.",
          code: cert.code,
        },
        { status: 502 }
      );
    }
    if (!stripeRes.ok) {
      // Log Stripe's detail server-side only; never leak it to the browser.
      const detail = await stripeRes.text();
      console.error(
        "Stripe gift checkout session failed:",
        stripeRes.status,
        detail.slice(0, 300)
      );
      return NextResponse.json(
        {
          error: "Checkout could not be started. Please try again.",
          code: cert.code,
        },
        { status: 502 }
      );
    }
    const session = (await stripeRes.json()) as { url?: unknown };
    if (typeof session?.url !== "string" || !session.url) {
      console.error("Stripe gift session created without a URL");
      return NextResponse.json(
        {
          error: "Checkout could not be started. Please try again.",
          code: cert.code,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      code: cert.code,
      tier: giftTier.id,
      tierName: giftTier.name,
      price: giftTier.price,
      recipientName: cert.recipientName,
      message: cert.message,
      status: cert.status,
      checkoutUrl: session.url,
      amountCents: giftTier.amountCents,
      currency: "usd",
    });
  } catch (error) {
    console.error("Failed to create gift certificate:", error);
    return NextResponse.json(
      { error: "Internal server error creating gift certificate" },
      { status: 500 }
    );
  }
}

// GET /api/gift?code=FM-XXXXXX — public certificate lookup (for the
// certificate page and the redeem flow). Returns only what a recipient
// needs to see: no buyer email, no internal status details beyond
// redeemability.
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const code = (searchParams.get("code") || "").trim().toUpperCase();
    if (!code) {
      return NextResponse.json({ error: "Missing code" }, { status: 400 });
    }
    if (!db) {
      return NextResponse.json({ error: "Gift service is not configured yet" }, { status: 503 });
    }
    const rows = await db
      .select()
      .from(giftCertificates)
      .where(eq(giftCertificates.code, code))
      .limit(1);
    const cert = rows[0];
    if (!cert) {
      return NextResponse.json({ error: "Certificate not found" }, { status: 404 });
    }
    const giftTier = giftTierById(cert.tier);
    return NextResponse.json({
      ok: true,
      code: cert.code,
      tier: cert.tier,
      tierName: giftTier?.name ?? cert.tier,
      price: giftTier?.price ?? "",
      giftBlurb: giftTier?.giftBlurb ?? "",
      recipientName: cert.recipientName,
      message: cert.message,
      redeemable: cert.status === "issued",
      redeemed: cert.status === "redeemed",
      status: cert.status,
    });
  } catch (error) {
    console.error("Failed to look up gift certificate:", error);
    return NextResponse.json(
      { error: "Internal server error looking up gift certificate" },
      { status: 500 }
    );
  }
}
