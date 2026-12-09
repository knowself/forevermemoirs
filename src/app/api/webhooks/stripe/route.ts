import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db, giftCertificates } from "@/lib/db";

// POST /api/webhooks/stripe — Stripe event webhook.
//
// Verifies the Stripe signature with HMAC-SHA256 (no SDK dependency —
// same raw-REST pattern as POST /api/checkout) and, on
// checkout.session.completed, flips the matching gift certificate from
// "pending_payment" to "issued" using the giftCode in the session metadata.
//
// SETUP (manual, once): in the Stripe dashboard, create an endpoint
// pointing at https://www.forevermemoirs.com/api/webhooks/stripe,
// subscribe it to checkout.session.completed, and save the endpoint's
// signing secret as STRIPE_WEBHOOK_SECRET in the Vercel project env
// (Production + Preview). Until that secret is set this route answers
// 500 so Stripe keeps retrying — nothing is silently accepted.
// Non-gift sessions (e.g. Memory Rescue orders from /api/checkout) carry
// no giftCode metadata and are acknowledged without any change.

const TOLERANCE_SECONDS = 300; // Stripe's recommended 5-minute window.

function verifySignature(payload: string, header: string, secret: string): boolean {
  // Header looks like: t=1492774577,v1=abc...,v0=def... (v1 may repeat
  // during key rotation — any matching v1 accepts).
  const fields = header.split(",");
  const timestamp = fields
    .find((p) => p.startsWith("t="))
    ?.slice(2);
  const signatures = fields
    .filter((p) => p.startsWith("v1="))
    .map((p) => p.slice(3));
  if (!timestamp || signatures.length === 0) return false;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > TOLERANCE_SECONDS) return false;

  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`, "utf8")
    .digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  return signatures.some((sig) => {
    const sigBuf = Buffer.from(sig, "utf8");
    return (
      sigBuf.length === expectedBuf.length &&
      timingSafeEqual(sigBuf, expectedBuf)
    );
  });
}

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error("Stripe webhook received but STRIPE_WEBHOOK_SECRET is not set");
    return NextResponse.json(
      { error: "webhook_not_configured" },
      { status: 500 }
    );
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const payload = await req.text();
  if (!verifySignature(payload, signature, secret)) {
    console.error("Stripe webhook signature verification failed");
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: {
    type?: unknown;
    data?: { object?: Record<string, unknown> };
  };
  try {
    event = JSON.parse(payload) as typeof event;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = (event.data?.object ?? {}) as {
      metadata?: Record<string, string>;
      id?: unknown;
    };
    const giftCode = session.metadata?.giftCode;
    if (typeof giftCode === "string" && giftCode) {
      if (!db) {
        return NextResponse.json(
          { error: "Gift service is not configured yet" },
          { status: 503 }
        );
      }
      // Only pending_payment flips to issued — a redelivered event is a
      // no-op, never a double-issue.
      const updated = await db
        .update(giftCertificates)
        .set({ status: "issued" })
        .where(
          and(
            eq(giftCertificates.code, giftCode),
            eq(giftCertificates.status, "pending_payment")
          )
        )
        .returning({ code: giftCertificates.code });
      if (updated.length > 0) {
        console.log("Gift certificate issued via Stripe webhook:", {
          code: giftCode,
          sessionId: session.id,
        });
      } else {
        console.log(
          "Stripe webhook: no pending gift certificate for code",
          giftCode,
          "(already issued or unknown)"
        );
      }
    }
    // Sessions without giftCode metadata (e.g. Memory Rescue orders)
    // are acknowledged and ignored.
  }

  return NextResponse.json({ received: true });
}

export async function GET() {
  return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
}
