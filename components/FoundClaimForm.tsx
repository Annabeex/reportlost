"use client";

// components/FoundClaimForm.tsx
// « Is this yours? » : léger (aucune dépendance), monté sur /found/<slug>.
import { useState } from "react";

const ERRORS: Record<string, string> = {
  invalid_email: "Please enter a valid email address.",
  message_too_short: "Please describe the item in a little more detail.",
  not_found: "This listing is no longer available.",
};

export default function FoundClaimForm({ slug }: { slug: string }) {
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === "sending") return;
    setError("");
    setState("sending");
    try {
      const res = await fetch("/api/found-claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, message, email, website }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setError(ERRORS[data?.error] || "The message could not be sent. Please try again.");
        setState("idle");
        return;
      }
      setState("sent");
    } catch {
      setError("The message could not be sent. Please try again.");
      setState("idle");
    }
  };

  if (state === "sent") {
    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-4 text-[15px] leading-relaxed text-emerald-900">
        Your description has been sent. If the details match, the finder replies to {email}{" "}
        directly. Check your spam folder over the next few days.
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="claim-message" className="block text-[15px] font-semibold text-gray-900">
          Describe the item
        </label>
        <textarea
          id="claim-message"
          required
          minLength={20}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="What is inside, a mark or scratch, the brand, the color of the lining…"
          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-[16px] focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="claim-email" className="block text-[15px] font-semibold text-gray-900">
          Your email
        </label>
        <input
          id="claim-email"
          type="email"
          required
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full min-h-[44px] rounded-lg border border-gray-300 px-3 text-[16px] focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>
      {/* Champ piège : masqué aux personnes, rempli par les robots */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="claim-website">Website</label>
        <input id="claim-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      <p className="text-[13px] leading-relaxed text-gray-600">
        Your description and email address are sent to the finder, who decides whether to reply.
        The finder&apos;s email is not shown to you unless they reply.
      </p>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button
        type="submit"
        disabled={state === "sending"}
        className="flex min-h-[48px] w-full items-center justify-center rounded-lg bg-blue-700 px-4 text-[16px] font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
      >
        {state === "sending" ? "Sending…" : "Send my description to the finder"}
      </button>
    </form>
  );
}
