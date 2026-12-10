/* ============================================================================
 * FOREVERMEMOIRS — Gmail contact-mail sender (src/lib/gmail.ts)
 * ----------------------------------------------------------------------------
 * WHY THIS FILE EXISTS — AND WHY IT USES GMAIL, NOT POSTMARK:
 *
 * The /contact form used to send through Postmark (see src/lib/postmark.ts).
 * Every Postmark-sent test landed in Joe's Gmail Trash — four tests on
 * Dec 9, 2026, all trashed, whatever the From was (joe@, hello@, the
 * help@ Google Group, even cross-domain to joe@derivativegenius.com).
 * The consistent trigger is a Google Workspace-domain From sent via
 * external SMTP to a Gmail mailbox: Gmail treats it as spoof, even with
 * SPF/DKIM/DMARC passing and even when the From address really exists.
 * Sending through Gmail itself is the fix that fits the evidence — mail
 * that genuinely comes from Google is not spoof.
 *
 * HOW IT SENDS:
 *   The site's existing service account (forevermemoirs-lifecharts@…)
 *   impersonates joe@forevermemoirs.com through domain-wide delegation
 *   and sends with the Gmail API (scope gmail.send). From is
 *   joe@forevermemoirs.com; To is joe.terry@gmail.com in this preview
 *   (Dec 10 test: the FM mailbox trashes self-addressed mail even via
 *   the Gmail API, so delivery to Joe's personal Gmail is being
 *   tested). Reply-To is the visitor's address so Joe answers with one
 *   click — same headers and body as the old Postmark version, only
 *   the transport changes.
 *
 * REQUIRED ENV (Vercel — already set for Production + Preview):
 *   GOOGLE_SERVICE_ACCOUNT_KEY — the service-account key JSON (the whole
 *     JSON file contents, as one environment variable). Same variable the
 *     Drive vault helper uses; no new variable is needed.
 *
 * REQUIRED ADMIN SETUP (NOT code — done once in Google Workspace):
 *   Domain-wide delegation must be granted for this service account in
 *   the Google Workspace Admin console (admin.google.com → Security →
 *   Access and data control → API controls → Domain-wide delegation),
 *   authorizing the service account's Client ID for the scope
 *   https://www.googleapis.com/auth/gmail.send. Until that is granted,
 *   every send fails and the contact route returns 503 — loudly, never
 *   pretending the message was sent. Do NOT fall back to Postmark: that
 *   is the path that lands in Trash.
 *
 * If GOOGLE_SERVICE_ACCOUNT_KEY is missing or malformed,
 * gmailConfigured() is false and sendContactEmailViaGmail() throws
 * before touching Gmail — the caller must surface a 503.
 * ========================================================================== */

import { google } from "googleapis";
import { randomBytes } from "node:crypto";
import type { ContactEmailInput } from "./postmark";

const GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";
const CONTACT_FROM = "joe@forevermemoirs.com";
const CONTACT_TO = "joe.terry@gmail.com"; // PREVIEW TEST Dec 10: FM mailbox trashes self-addressed mail even via Gmail API; testing personal-Gmail delivery

export function gmailConfigured(): boolean {
  return Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_KEY?.trim());
}

interface ServiceAccountCredentials {
  client_email: string;
  private_key: string;
}

function serviceAccountCredentials(): ServiceAccountCredentials {
  const keyJson = process.env.GOOGLE_SERVICE_ACCOUNT_KEY?.trim();
  if (!keyJson) {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_KEY is not configured");
  }
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(keyJson) as Record<string, unknown>;
  } catch {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_KEY is not valid JSON");
  }
  const clientEmail = parsed.client_email;
  const privateKey = parsed.private_key;
  if (typeof clientEmail !== "string" || !clientEmail.trim()) {
    throw new Error(
      "GOOGLE_SERVICE_ACCOUNT_KEY has no client_email — not a service-account key"
    );
  }
  if (typeof privateKey !== "string" || !privateKey.trim()) {
    throw new Error(
      "GOOGLE_SERVICE_ACCOUNT_KEY has no private_key — not a service-account key"
    );
  }
  return { client_email: clientEmail, private_key: privateKey };
}

function gmailClient() {
  const { client_email, private_key } = serviceAccountCredentials();
  // subject = the Workspace user to impersonate. This only works once
  // domain-wide delegation is granted for this service account (see the
  // header comment); without it the token request or the send fails.
  const auth = new google.auth.JWT({
    email: client_email,
    key: private_key,
    scopes: [GMAIL_SEND_SCOPE],
    subject: CONTACT_FROM,
  });
  return google.gmail({ version: "v1", auth });
}

/** Strip CR/LF so visitor input can never smuggle a header line in. */
function cleanHeaderValue(s: string): string {
  return s.replace(/[\r\n]+/g, " ").trim();
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    c === "&"
      ? "&amp;"
      : c === "<"
        ? "&lt;"
        : c === ">"
          ? "&gt;"
          : c === '"'
            ? "&quot;"
            : "&#39;"
  );
}

function buildRawMessage(input: ContactEmailInput): string {
  const subject = cleanHeaderValue(
    `[ForeverMemoirs contact] ${input.topic}`
  );
  const replyTo = cleanHeaderValue(input.email);
  const boundary = `fm-contact-${randomBytes(16).toString("hex")}`;

  // Same words and layout as the old Postmark version — text and HTML.
  const textBody = [
    `New message from the ForeverMemoirs contact form.`,
    ``,
    `Name:    ${input.name}`,
    `Email:   ${input.email}`,
    `Topic:   ${input.topic}`,
    ``,
    `Message:`,
    `${input.message}`,
    ``,
    `— Reply to ${input.email} to answer.`,
  ].join("\n");

  const htmlBody = [
    `<p>New message from the ForeverMemoirs contact form.</p>`,
    `<p><strong>Name:</strong> ${escapeHtml(input.name)}<br/>`,
    `<strong>Email:</strong> ${escapeHtml(input.email)}<br/>`,
    `<strong>Topic:</strong> ${escapeHtml(input.topic)}</p>`,
    `<p><strong>Message:</strong></p>`,
    `<p>${escapeHtml(input.message).replace(/\n/g, "<br/>")}</p>`,
    `<p>&mdash; Reply to ${escapeHtml(input.email)} to answer.</p>`,
  ].join("\n");

  return [
    `From: ${CONTACT_FROM}`,
    `To: ${CONTACT_TO}`,
    `Reply-To: ${replyTo}`,
    `Subject: ${subject}`,
    `MIME-Version: 1.0`,
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    ``,
    `--${boundary}`,
    `Content-Type: text/plain; charset="UTF-8"`,
    `Content-Transfer-Encoding: 8bit`,
    ``,
    textBody,
    ``,
    `--${boundary}`,
    `Content-Type: text/html; charset="UTF-8"`,
    `Content-Transfer-Encoding: 8bit`,
    ``,
    htmlBody,
    ``,
    `--${boundary}--`,
    ``,
  ].join("\r\n");
}

/**
 * Email a /contact form submission to Joe through the Gmail API.
 * Throws on missing/malformed config or any Gmail failure — the caller
 * must surface a 503, never a fake success. Reply-To is the visitor's
 * address so Joe can answer with one click.
 */
export async function sendContactEmailViaGmail(
  input: ContactEmailInput
): Promise<void> {
  const gmail = gmailClient();
  const raw = Buffer.from(buildRawMessage(input), "utf-8").toString(
    "base64url"
  );
  try {
    await gmail.users.messages.send({
      userId: "me",
      requestBody: { raw },
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(`Gmail send failed: ${detail.slice(0, 300)}`);
  }
}
