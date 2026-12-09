import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, giftCertificates, orders } from "@/lib/db";
import { GIFT_POLICY_VERSION } from "@/lib/gifts";
import { createLifeChartsVault, vaultConfigured } from "@/lib/drive";
import { sendLifeChartsWelcomeEmail } from "@/lib/postmark";

// POST /api/gift/redeem — redeem a gift certificate.
// Body: { code, name, email, agreedToTerms, confirmedPhotoRights }
//
// Only certificates with status "issued" can be redeemed. (Certificates sit
// in "pending_payment" until the Stripe webhook marks them paid — see
// POST /api/gift.)
//
// Two redemption paths, by tier:
// - Film gifts (VideoPostcard, Memory Rescue, The Shoebox, The Memoir Film,
//   The Biography): redemption creates a normal order row for the recipient
//   and marks the certificate redeemed, so fulfillment flows through the
//   exact same pipeline as a direct order. Photo-rights confirmation is
//   required — the studio works from the recipient's photos.
// - LifeCharts 2.0 gifts: redemption is automatic but different. No film
//   order and no photo-rights prompt — a LifeCharts year has no photo
//   upload. Instead the site creates the family's private vault folder in
//   Google Drive, shares it with the recipient, and sends the welcome
//   email. The certificate is marked redeemed only after the vault and the
//   email both succeed, so a failure leaves the gift active and retryable.
//
// If the vault is not configured (no Drive service-account credentials or
// parent folder), a LifeCharts redemption fails cleanly with a 503 and the
// certificate stays issued — no partial state, no welcome email.
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { code, name, email, agreedToTerms, confirmedPhotoRights } = body ?? {};

    if (!code || !name || !email) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    if (!agreedToTerms) {
      return NextResponse.json(
        { error: "Terms agreement is required" },
        { status: 400 }
      );
    }

    if (!db) {
      return NextResponse.json(
        { error: "Gift service is not configured yet" },
        { status: 503 }
      );
    }

    const normalized = String(code).trim().toUpperCase();
    const rows = await db
      .select()
      .from(giftCertificates)
      .where(eq(giftCertificates.code, normalized))
      .limit(1);
    const cert = rows[0];
    if (!cert) {
      return NextResponse.json({ error: "Certificate not found" }, { status: 404 });
    }
    if (cert.status === "redeemed") {
      return NextResponse.json(
        { error: "This gift has already been redeemed" },
        { status: 409 }
      );
    }
    if (cert.status !== "issued") {
      return NextResponse.json(
        { error: "This gift is not active yet" },
        { status: 409 }
      );
    }

    const recipientName = String(name).trim();
    const recipientEmail = String(email).trim();

    if (cert.tier === "lifecharts") {
      return redeemLifeCharts(db, cert, recipientName, recipientEmail);
    }

    // --- Film-gift path (unchanged) ---
    if (!confirmedPhotoRights) {
      return NextResponse.json(
        { error: "Terms agreement and photo-rights confirmation are required" },
        { status: 400 }
      );
    }

    const consentAt = new Date();
    const inserted = await db
      .insert(orders)
      .values({
        name: recipientName,
        email: recipientEmail,
        tier: cert.tier,
        notes: `Redeemed gift certificate ${cert.code} (from ${cert.buyerName}).${
          cert.message ? ` Gift message: ${cert.message}` : ""
        }`,
        status: "gift_redeemed",
        photoKeys: [],
        agreedToTerms: true,
        agreedToTermsAt: consentAt,
        termsVersion: GIFT_POLICY_VERSION,
        confirmedPhotoRights: true,
        confirmedPhotoRightsAt: consentAt,
        photoRightsVersion: GIFT_POLICY_VERSION,
      })
      .returning();

    await db
      .update(giftCertificates)
      .set({ status: "redeemed", redeemedAt: consentAt })
      .where(eq(giftCertificates.id, cert.id));

    console.log("Gift certificate redeemed:", {
      code: cert.code,
      orderId: inserted[0]?.id,
    });

    return NextResponse.json({
      ok: true,
      orderId: inserted[0]?.id ?? null,
      tier: cert.tier,
    });
  } catch (error) {
    console.error("Failed to redeem gift certificate:", error);
    return NextResponse.json(
      { error: "Internal server error redeeming gift certificate" },
      { status: 500 }
    );
  }
}

// --- LifeCharts 2.0 redemption ---
// The membership year starts on redemption day and runs 12 months. The
// vault folder is created (or reused from an earlier partial attempt) and
// shared with the recipient; the welcome email carries the folder link.
// The certificate is marked redeemed ONLY after vault + email both
// succeed, so any failure leaves the gift active and safe to retry.
async function redeemLifeCharts(
  database: NonNullable<typeof db>,
  cert: typeof giftCertificates.$inferSelect,
  recipientName: string,
  recipientEmail: string
) {
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRe.test(recipientEmail)) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }

  if (!vaultConfigured()) {
    console.error("LifeCharts redemption blocked: vault not configured", {
      code: cert.code,
    });
    return NextResponse.json(
      {
        error:
          "LifeCharts vault setup isn't available yet — your gift is safe and still active. Please contact us and we'll start your year by hand.",
      },
      { status: 503 }
    );
  }

  const startDate = new Date();
  const endDate = new Date(startDate);
  endDate.setFullYear(endDate.getFullYear() + 1);

  // 1. Vault folder (Drive). Any failure here: no redemption, no email.
  let vault;
  try {
    vault = await createLifeChartsVault({
      familyName: recipientName,
      recipientEmail,
      startDate,
    });
  } catch (error) {
    console.error("LifeCharts vault creation failed:", {
      code: cert.code,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      {
        error:
          "We couldn't set up your vault just now — your gift is safe and still active. Please try again, or contact us and we'll start your year by hand.",
      },
      { status: 503 }
    );
  }

  // 2. Welcome email (Postmark). Failure here: vault exists, but the
  // certificate stays issued — a retry reuses the same folder by name and
  // sends the email again.
  try {
    await sendLifeChartsWelcomeEmail({
      to: recipientEmail,
      familyName: recipientName,
      giverName: cert.buyerName,
      startDate,
      endDate,
      vaultUrl: vault.folderUrl,
    });
  } catch (error) {
    console.error("LifeCharts welcome email failed:", {
      code: cert.code,
      vaultFolderId: vault.folderId,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      {
        error:
          "Your vault is ready, but we couldn't send the welcome email — your gift is still active. Please contact us and we'll send it by hand.",
      },
      { status: 503 }
    );
  }

  // 3. Record the redemption. There is no dedicated vault column, so the
  // folder id and link live in the order notes (the same notes field that
  // already carries redemption metadata). The order row is the tracking
  // record for Joe's per-family checklist — tier "lifecharts" marks it as
  // a LifeCharts year, not a film order.
  const redeemedAt = new Date();
  const inserted = await database
    .insert(orders)
    .values({
      name: recipientName,
      email: recipientEmail,
      tier: "lifecharts",
      notes:
        `Redeemed LifeCharts 2.0 gift certificate ${cert.code} (from ${cert.buyerName}). ` +
        `Membership year ${startDate.toISOString().slice(0, 10)} to ${endDate.toISOString().slice(0, 10)}. ` +
        `Vault folder: ${vault.folderName} (Drive id ${vault.folderId}) — ${vault.folderUrl}.` +
        (cert.message ? ` Gift message: ${cert.message}` : ""),
      status: "gift_redeemed",
      photoKeys: [],
      agreedToTerms: true,
      agreedToTermsAt: redeemedAt,
      termsVersion: GIFT_POLICY_VERSION,
      confirmedPhotoRights: false,
      confirmedPhotoRightsAt: null,
      photoRightsVersion: null,
    })
    .returning();

  await database
    .update(giftCertificates)
    .set({ status: "redeemed", redeemedAt })
    .where(eq(giftCertificates.id, cert.id));

  console.log("LifeCharts gift redeemed:", {
    code: cert.code,
    orderId: inserted[0]?.id,
    vaultFolderId: vault.folderId,
  });

  return NextResponse.json({
    ok: true,
    orderId: inserted[0]?.id ?? null,
    tier: "lifecharts",
    vaultUrl: vault.folderUrl,
    vaultFolderId: vault.folderId,
    startDate: startDate.toISOString().slice(0, 10),
    endDate: endDate.toISOString().slice(0, 10),
  });
}
