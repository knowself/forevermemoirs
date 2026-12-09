/* ============================================================================
 * FOREVERMEMOIRS — CONTACT PAGE (/contact)
 * ----------------------------------------------------------------------------
 * WHY THIS PAGE EXISTS:
 *
 * The site's buttons used to be mail-app links, which hand the visitor off
 * to their mail app and replace the website. This page keeps the visitor
 * here: the form posts to /api/contact, which emails Joe, and the visitor
 * stays on this same page and sees an on-page thank-you. No navigation
 * away, no mail app, no new tab.
 *
 * The topic arrives prefilled from ?topic= when a button links here
 * (e.g. /contact?topic=Funeral%20home%20partnership). An unknown topic
 * falls back to "Something else" — never a blank select.
 * ========================================================================== */

"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CONTACT_TOPICS, isContactTopic } from "@/lib/contact";

const INPUT_CLASS =
  "w-full rounded-xl border border-white/15 bg-ink-900/80 px-4 py-3 text-sm text-parchment-100 placeholder:text-parchment-200/50 focus:border-gold-400 focus:outline-none focus:ring-1 focus:ring-gold-400";

type Status = "idle" | "sending" | "done" | "error";

function ContactForm() {
  const searchParams = useSearchParams();
  const topicParam = searchParams.get("topic") || "";
  const initialTopic = isContactTopic(topicParam)
    ? topicParam
    : "Something else";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<string>(initialTopic);
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [sentEmail, setSentEmail] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName) {
      setError("Please enter your name so Joe knows who is writing.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("That email address doesn't look right — please check it and try again.");
      return;
    }
    if (trimmedMessage.length < 10) {
      setError("Please write a little more — at least a sentence or two — so Joe can help.");
      return;
    }

    setStatus("sending");
    setError(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          topic,
          message: trimmedMessage,
          website,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) {
        setError(
          data?.error ||
            "We couldn't send your message. Please try again in a minute."
        );
        setStatus("error");
        return;
      }
      setSentEmail(trimmedEmail);
      setStatus("done");
    } catch {
      setError(
        "We couldn't reach the server. Please check your connection and try again."
      );
      setStatus("error");
    }
  }

  function resetForm() {
    setName("");
    setEmail("");
    setTopic("Something else");
    setMessage("");
    setWebsite("");
    setStatus("idle");
    setError(null);
    setSentEmail("");
  }

  if (status === "done") {
    return (
      <div className="rounded-3xl border border-gold-500/25 bg-ink-900/60 p-8 sm:p-12 text-center space-y-4 animate-fade-in">
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-parchment-100">
          Thank you — your message is on its way.
        </h2>
        <p className="text-parchment-200/70 leading-relaxed max-w-xl mx-auto">
          Joe will reply to{" "}
          <span className="text-gold-300 font-semibold">{sentEmail}</span>.
          He reads every message himself, usually within a day.
        </p>
        <p className="font-serif italic text-gold-300/90">
          Every story deserves to be kept.
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={resetForm}
            className="text-sm text-gold-300 hover:underline"
          >
            Send another message
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-3xl border border-white/10 bg-ink-950/80 p-6 sm:p-8 space-y-6"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="contact-name"
            className="block text-xs text-parchment-200/70 mb-1"
          >
            Your name
          </label>
          <input
            id="contact-name"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoComplete="name"
            placeholder="e.g. Eleanor Vance"
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label
            htmlFor="contact-email"
            className="block text-xs text-parchment-200/70 mb-1"
          >
            Email address
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="eleanor@example.com"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-topic"
          className="block text-xs text-parchment-200/70 mb-1"
        >
          What is this about?
        </label>
        <select
          id="contact-topic"
          name="topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className={`${INPUT_CLASS} appearance-none [&>option]:bg-ink-900`}
        >
          {CONTACT_TOPICS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="block text-xs text-parchment-200/70 mb-1"
        >
          Your message
        </label>
        <textarea
          id="contact-message"
          name="message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
          rows={6}
          placeholder="Tell Joe what you need — a few sentences is plenty."
          className={`${INPUT_CLASS} resize-y leading-relaxed`}
        />
      </div>

      {/* Honeypot: hidden from real visitors, must stay empty. Bots that
          fill it get a silent fake success from the API and no email. */}
      <div aria-hidden="true" className="absolute h-0 w-0 overflow-hidden opacity-0">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-300 leading-relaxed">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "sending"}
        className="w-full sm:w-auto inline-block rounded-full bg-gradient-to-r from-gold-500 via-gold-400 to-gold-600 px-8 py-3.5 font-semibold text-ink-950 hover:brightness-110 transition-all disabled:opacity-60 disabled:cursor-wait"
      >
        {status === "sending" ? "Sending…" : "Send message"}
      </button>

      <p className="text-xs text-parchment-200/50 leading-relaxed">
        Your message goes straight to Joe — no mailing list, no sharing,
        nothing stored beyond what he needs to reply.
      </p>
    </form>
  );
}

export default function ContactPage() {
  return (
    <div className="relative overflow-hidden film-grain py-16 sm:py-24">
      {/* Background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-6xl h-96 bg-radial-gold opacity-15 pointer-events-none" />

      <div className="relative mx-auto max-w-2xl px-6 z-10 space-y-10">
        {/* Header */}
        <div className="text-center space-y-5">
          <h1 className="font-serif text-4xl sm:text-6xl font-bold text-parchment-100 tracking-tight">
            Talk with Joe
          </h1>
          <p className="font-serif italic text-gold-300 text-lg sm:text-2xl">
            Write here — no mail app, no new tab, no leaving this page.
          </p>
          <p className="text-parchment-200/70 leading-relaxed max-w-xl mx-auto">
            Whether you run a funeral home, want to save a year of family
            videos, or need a photo brought back to life — tell Joe what
            you need and he will write back himself.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="py-24 text-center text-parchment-200">
              Loading contact form…
            </div>
          }
        >
          <ContactForm />
        </Suspense>

        <p className="text-center text-sm text-parchment-200/60">
          Prefer to talk? Call{" "}
          <a href="tel:+13103799822" className="text-gold-300 hover:underline">
            (310) 379-9822
          </a>{" "}
          or visit{" "}
          <Link href="/business" className="text-gold-300 hover:underline">
            our business services
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
