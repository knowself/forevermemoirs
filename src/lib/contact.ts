/* ============================================================================
 * FOREVERMEMOIRS — contact form topics (src/lib/contact.ts)
 * ----------------------------------------------------------------------------
 * The single source of truth for the /contact form's topic list. Shared by
 * the client form (src/app/contact/page.tsx) and the API route
 * (src/app/api/contact/route.ts) so a topic the form offers is always one
 * the server accepts — and a topic no page links to is never accepted.
 *
 * "Delete my data" exists because the privacy policy's deletion promise
 * routes through this form; the visitor picks it and Joe carries the
 * deletion out within 14 days, exactly as /privacy promises.
 * ========================================================================== */

export const CONTACT_TOPICS = [
  "Funeral home partnership",
  "LifeCharts",
  "Photo Rescue / prints",
  "Living Memorial",
  "Delete my data",
  "Something else",
] as const;

export type ContactTopic = (typeof CONTACT_TOPICS)[number];

export function isContactTopic(value: unknown): value is ContactTopic {
  return (
    typeof value === "string" &&
    (CONTACT_TOPICS as readonly string[]).includes(value)
  );
}
