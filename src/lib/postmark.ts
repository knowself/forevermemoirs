/* ============================================================================
 * FOREVERMEMOIRS — Postmark mail sender (src/lib/postmark.ts)
 * ----------------------------------------------------------------------------
 * WHY THIS FILE EXISTS:
 *
 * The Storykeepers' Corner emails 6-digit verification codes. This module
 * sends them through Postmark's API with a plain fetch — no SDK dependency.
 *
 * REQUIRED ENV (Vercel):
 *   POSTMARK_SERVER_TOKEN  — the Postmark server token (server, not account).
 *   STORYKEEPERS_FROM_EMAIL — the From address, e.g. hello@forevermemoirs.com.
 *     Defaults to hello@forevermemoirs.com; the domain must be a verified
 *     Postmark sender signature/domain or Postmark will reject the send.
 *
 * If POSTMARK_SERVER_TOKEN is missing, sendCodeEmail throws and the
 * request-code route surfaces a 503 — the gate degrades loudly, never
 * silently pretending a code was sent.
 * ========================================================================== */

const POSTMARK_API = "https://api.postmarkapp.com/email";
const DEFAULT_FROM = "hello@forevermemoirs.com";

export function mailConfigured(): boolean {
  return Boolean(process.env.POSTMARK_SERVER_TOKEN);
}

function fromAddress(): string {
  const v = process.env.STORYKEEPERS_FROM_EMAIL;
  return v && v.trim() ? v.trim() : DEFAULT_FROM;
}

/**
 * Email the 6-digit Corner code. Throws on missing config or Postmark error.
 * Never include the code anywhere except the email body.
 */
export async function sendCodeEmail(to: string, code: string): Promise<void> {
  const token = process.env.POSTMARK_SERVER_TOKEN;
  if (!token) {
    throw new Error("POSTMARK_SERVER_TOKEN is not configured");
  }

  const subject = "Your Storykeepers' Corner code";
  const textBody = [
    `Your Storykeepers' Corner verification code is:`,
    ``,
    `    ${code}`,
    ``,
    `Type it into the form on forevermemoirs.com/storykeepers — it expires in 15 minutes.`,
    ``,
    `If you didn't ask for this code, just ignore this email. Nothing will happen.`,
    ``,
    `— ForeverMemoirs, Finley, California`,
  ].join("\n");

  const htmlBody = [
    `<p>Your Storykeepers&rsquo; Corner verification code is:</p>`,
    `<p style="font-size:28px;letter-spacing:6px;font-weight:bold;">${escapeHtml(code)}</p>`,
    `<p>Type it into the form on forevermemoirs.com/storykeepers &mdash; it expires in 15 minutes.</p>`,
    `<p>If you didn&rsquo;t ask for this code, just ignore this email. Nothing will happen.</p>`,
    `<p>&mdash; ForeverMemoirs, Finley, California</p>`,
  ].join("\n");

  const res = await fetch(POSTMARK_API, {
    method: "POST",
    headers: {
      "X-Postmark-Server-Token": token,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      From: fromAddress(),
      To: to,
      Subject: subject,
      TextBody: textBody,
      HtmlBody: htmlBody,
      MessageStream: "outbound",
      Tag: "storykeepers-code",
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(
      `Postmark send failed (${res.status}): ${detail.slice(0, 200)}`
    );
  }
}

export interface LifeChartsWelcomeInput {
  /** Recipient's email — the welcome goes to them. */
  to: string;
  /** Family name as it should appear in the film, e.g. "The Miller Family". */
  familyName: string;
  /** Who gave the year, e.g. "Aunt Sarah". */
  giverName: string;
  /** Membership year start (redemption date) and end (+12 months). */
  startDate: Date;
  endDate: Date;
  /** The family's private vault folder link. */
  vaultUrl: string;
}

function formatLongDate(d: Date): string {
  return d.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Build the LifeCharts welcome email (text + HTML) from the fulfillment
 * flow's Appendix A draft — same words, bracketed fields filled in. The
 * one adaptation for a gifted year: the payment lines say the year was a
 * gift from the giver and is already paid, instead of "your payment is
 * confirmed".
 */
export function buildLifeChartsWelcomeEmail(input: LifeChartsWelcomeInput): {
  subject: string;
  textBody: string;
  htmlBody: string;
} {
  const subject = "Welcome to LifeCharts 2.0 — your family's year on film starts now";
  const start = formatLongDate(input.startDate);
  const end = formatLongDate(input.endDate);

  const textBody = [
    `Dear ${input.familyName} family,`,
    ``,
    `Welcome to LifeCharts 2.0 — and thank you. For the next year, your family's everyday moments will not just pass by. You will send them to us a few at a time, we will keep them safe, and at the end of the year we will cut them into one finished film of your family's year.`,
    ``,
    `Your membership year runs from ${start} to ${end}. This year was a gift from ${input.giverName} — the $297 for the year is already paid, so there's nothing more to pay. One note for the person who gave you this year: the charge appears as Derivative Genius on their statement, which is the business account ForeverMemoirs uses for payments.`,
    ``,
    `Here is your family's private folder — this is your vault, and only your family and our studio can see it:`,
    `${input.vaultUrl}`,
    ``,
    `How to use it:`,
    `1. Open the link above and save it somewhere handy — in the Google Drive app on your phone, it will stay under “Shared with me.”`,
    `2. When you have a clip to send, open the folder, open “01 Videos” (or “02 Photos” for pictures), and tap Upload.`,
    `3. Wait until the upload finishes before you close the app. That one habit prevents almost every lost video.`,
    ``,
    `What to send first:`,
    `Start this week with introductions. One short clip of each person in the family saying their name and one thing they are looking forward to this year — 30 seconds each is plenty. Then add the everyday good stuff as it happens: birthdays, games, grandparents, holidays, and ordinary dinners. A few short clips a month is the whole secret. Please do not save it all up for December.`,
    ``,
    `I will check in every few months to see how the year is filling up, and near the end of the year I will ask about music and the moments you most want in the film. If anything is ever confusing, just reply to this email and you will get me.`,
    ``,
    `Here is to a year worth keeping.`,
    `Joe`,
    `ForeverMemoirs`,
  ].join("\n");

  const htmlBody = [
    `<p>Dear ${escapeHtml(input.familyName)} family,</p>`,
    `<p>Welcome to LifeCharts 2.0 &mdash; and thank you. For the next year, your family&rsquo;s everyday moments will not just pass by. You will send them to us a few at a time, we will keep them safe, and at the end of the year we will cut them into one finished film of your family&rsquo;s year.</p>`,
    `<p>Your membership year runs from ${escapeHtml(start)} to ${escapeHtml(end)}. This year was a gift from ${escapeHtml(input.giverName)} &mdash; the $297 for the year is already paid, so there&rsquo;s nothing more to pay. One note for the person who gave you this year: the charge appears as Derivative Genius on their statement, which is the business account ForeverMemoirs uses for payments.</p>`,
    `<p>Here is your family&rsquo;s private folder &mdash; this is your vault, and only your family and our studio can see it:<br/><a href="${escapeHtml(input.vaultUrl)}">${escapeHtml(input.vaultUrl)}</a></p>`,
    `<p>How to use it:</p>`,
    `<ol><li>Open the link above and save it somewhere handy &mdash; in the Google Drive app on your phone, it will stay under &ldquo;Shared with me.&rdquo;</li><li>When you have a clip to send, open the folder, open &ldquo;01 Videos&rdquo; (or &ldquo;02 Photos&rdquo; for pictures), and tap Upload.</li><li>Wait until the upload finishes before you close the app. That one habit prevents almost every lost video.</li></ol>`,
    `<p>What to send first:</p>`,
    `<p>Start this week with introductions. One short clip of each person in the family saying their name and one thing they are looking forward to this year &mdash; 30 seconds each is plenty. Then add the everyday good stuff as it happens: birthdays, games, grandparents, holidays, and ordinary dinners. A few short clips a month is the whole secret. Please do not save it all up for December.</p>`,
    `<p>I will check in every few months to see how the year is filling up, and near the end of the year I will ask about music and the moments you most want in the film. If anything is ever confusing, just reply to this email and you will get me.</p>`,
    `<p>Here is to a year worth keeping.<br/>Joe<br/>ForeverMemoirs</p>`,
  ].join("\n");

  return { subject, textBody, htmlBody };
}

/**
 * Send the LifeCharts welcome email to a family that just redeemed a
 * LifeCharts gift. Throws on missing config or Postmark error — the caller
 * must surface a 503 and leave the certificate unredeemed, never a fake
 * success. ReplyTo is Joe so the family reaches him with one click.
 */
export async function sendLifeChartsWelcomeEmail(
  input: LifeChartsWelcomeInput
): Promise<void> {
  const token = process.env.POSTMARK_SERVER_TOKEN;
  if (!token) {
    throw new Error("POSTMARK_SERVER_TOKEN is not configured");
  }
  const { subject, textBody, htmlBody } = buildLifeChartsWelcomeEmail(input);

  const res = await fetch(POSTMARK_API, {
    method: "POST",
    headers: {
      "X-Postmark-Server-Token": token,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      From: fromAddress(),
      To: input.to,
      ReplyTo: CONTACT_TO,
      Subject: subject,
      TextBody: textBody,
      HtmlBody: htmlBody,
      MessageStream: "outbound",
      Tag: "lifecharts-welcome",
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(
      `Postmark send failed (${res.status}): ${detail.slice(0, 200)}`
    );
  }
}


export interface ContactEmailInput {
  name: string;
  email: string;
  topic: string;
  message: string;
}

const CONTACT_TO = "joe@forevermemoirs.com";

/**
 * Email a /contact form submission to Joe. Throws on missing config or
 * Postmark error — the caller must surface a 503, never a fake success.
 * ReplyTo is the visitor's address so Joe can answer with one click.
 */
export async function sendContactEmail(input: ContactEmailInput): Promise<void> {
  const token = process.env.POSTMARK_SERVER_TOKEN;
  if (!token) {
    throw new Error("POSTMARK_SERVER_TOKEN is not configured");
  }

  const subject = `[ForeverMemoirs contact] ${input.topic}`;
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

  const res = await fetch(POSTMARK_API, {
    method: "POST",
    headers: {
      "X-Postmark-Server-Token": token,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      From: fromAddress(),
      To: "joe@derivativegenius.com",
      ReplyTo: input.email,
      Subject: subject,
      TextBody: textBody,
      HtmlBody: htmlBody,
      MessageStream: "outbound",
      Tag: "contact-form",
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(
      `Postmark send failed (${res.status}): ${detail.slice(0, 200)}`
    );
  }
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
