/* ============================================================================
 * FOREVERMEMOIRS — POST /api/contact
 * ----------------------------------------------------------------------------
 * WHY THIS FILE EXISTS:
 *
 * The site's buttons used to be mail-app links, which hand the visitor off
 * to their mail app and replace the website. This route keeps the visitor
 * on the site: the /contact form posts here, and the message is emailed to
 * Joe (joe@forevermemoirs.com) via the Gmail API, with ReplyTo set to the
 * visitor so Joe answers with one click.
 *
 * WHY GMAIL, NOT POSTMARK: the form used to send through Postmark, and
 * every test landed in Joe's Gmail Trash — four tests on Dec 9, 2026,
 * all trashed, whatever the From was (joe@, hello@, the help@ Google
 * Group, even cross-domain to joe@derivativegenius.com). Gmail treats a
 * Workspace-domain From sent via external SMTP as spoof. Mail that
 * genuinely comes from Google does not have that problem, so the sender
 * is src/lib/gmail.ts: the site's service account impersonates
 * joe@forevermemoirs.com through domain-wide delegation. Until that
 * delegation is granted in the Workspace Admin console, sends fail and
 * this route returns 503 — loudly, never a fake success. Do NOT fall
 * back to Postmark.
 *
 * VALIDATION (all server-side — the browser's checks are a convenience,
 * never the gate):
 *   - name: non-empty, max 100 chars
 *   - email: must look like an email
 *   - topic: must be one of CONTACT_TOPICS (src/lib/contact.ts)
 *   - message: 10–5000 chars
 *   - honeypot "website": must stay empty (dumb-spam filter)
 *
 * If GOOGLE_SERVICE_ACCOUNT_KEY is missing, this fails LOUDLY with 503 —
 * it never pretends the message was sent. A Gmail failure is also a 503.
 * ========================================================================== */

import { NextResponse } from "next/server";
import { isContactTopic } from "@/lib/contact";
import { gmailConfigured, sendContactEmailViaGmail } from "@/lib/gmail";
import { isValidEmail } from "@/lib/storykeepers";

const MAX_NAME = 100;
const MIN_MESSAGE = 10;
const MAX_MESSAGE = 5000;

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    // Honeypot: a real visitor never fills this hidden field. A bot that
    // does gets a fake success — no error to learn from, no email sent.
    if (typeof body?.website === "string" && body.website.trim() !== "") {
      return NextResponse.json({ ok: true });
    }

    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const topic = body?.topic;
    const message =
      typeof body?.message === "string" ? body.message.trim() : "";

    if (!name || name.length > MAX_NAME) {
      return NextResponse.json(
        { error: "Please enter your name (under 100 characters)." },
        { status: 400 }
      );
    }
    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (!isContactTopic(topic)) {
      return NextResponse.json(
        { error: "Please choose a topic from the list." },
        { status: 400 }
      );
    }
    if (message.length < MIN_MESSAGE || message.length > MAX_MESSAGE) {
      return NextResponse.json(
        {
          error: `Please write a message between ${MIN_MESSAGE} and ${MAX_MESSAGE.toLocaleString()} characters.`,
        },
        { status: 400 }
      );
    }

    if (!gmailConfigured()) {
      return NextResponse.json(
        { error: "Email sending is not configured yet. Please try again later." },
        { status: 503 }
      );
    }

    try {
      await sendContactEmailViaGmail({ name, email, topic, message });
    } catch (mailError) {
      console.error("Contact email failed:", mailError);
      return NextResponse.json(
        { error: "We couldn't send your message. Please try again in a minute." },
        { status: 503 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("contact failed:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}

export async function GET() {
  // Security rule: state-changing endpoints never answer GET
  // (same policy that removed the public GET /api/order).
  return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
}
