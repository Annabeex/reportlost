"use client";
// components/portal/SupportChat.tsx — « Message ReportLost » : une fenêtre de
// discussion en bas à droite du portail, pour les ADMINISTRATEURS d'un
// établissement. Questions, bugs, demandes d'intégration personnalisée.
// Les messages partent à Anna (copie e-mail) ; ses réponses s'affichent ici
// et arrivent aussi par e-mail. Asynchrone : pas une messagerie instantanée.
//
// Un membre « staff » ne voit rien : la route répond 403 et le bouton ne
// s'affiche pas. En démo, rien ne quitte la page.
import { useCallback, useEffect, useRef, useState } from "react";
import { usePortal, portalFetch } from "@/lib/portal";

type Msg = { id: number | string; author: "org" | "reportlost"; kind: string | null; body: string; created_at: string };

const KINDS: [string, string][] = [["question", "Question"], ["bug", "Bug"], ["integration", "Custom integration"]];
const PLACEHOLDER: Record<string, string> = {
  question: "Your question, in a few sentences.",
  bug: "What you did, what you expected, what happened instead.",
  integration: "What you would like to connect or automate, and the tools your office uses.",
};
const time = (d: string) => new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export default function SupportChat({ demo = false }: { demo?: boolean }) {
  const { scope } = usePortal();
  const [allowed, setAllowed] = useState(demo);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [unread, setUnread] = useState(0);
  const [kind, setKind] = useState("question");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async (markRead: boolean) => {
    if (demo) return;
    try {
      const r = await portalFetch(scope, `/api/org/support${markRead ? "?read=1" : ""}`);
      if (!r.ok) { setAllowed(false); return; }
      const j = await r.json();
      setAllowed(true);
      setMessages(j.messages || []);
      setUnread(markRead ? 0 : j.unread || 0);
    } catch {
      setAllowed(false);
    }
  }, [demo, scope]);

  useEffect(() => { load(false); }, [load]);
  useEffect(() => { if (open) load(true); }, [open, load]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [messages, open]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (body.length < 5) { setErr("Please write a few words."); return; }
    setBusy(true);
    setErr("");
    try {
      if (demo) {
        setMessages((m) => [...m, { id: `demo-${m.length}`, author: "org", kind, body, created_at: new Date().toISOString() }]);
      } else {
        const r = await portalFetch(scope, "/api/org/support", {
          method: "POST",
          body: JSON.stringify({ kind, message: body, page: window.location.pathname }),
        });
        const j = await r.json().catch(() => null);
        if (!r.ok) throw new Error(j?.error || `Error ${r.status}`);
        setMessages((m) => [...m, j.message]);
      }
      setText("");
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!allowed) return null;

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      {open && (
        <section aria-label="Message ReportLost" className="flex max-h-[min(560px,80vh)] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
          <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-4 py-3">
            <div>
              <h2 className="text-[15.5px] font-bold text-gray-900">Message ReportLost</h2>
              <p className="text-[12.5px] text-gray-500">We reply within 24 hours, Monday to Friday. Replies also arrive by email.</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded-lg px-2 text-[20px] leading-none text-gray-400 hover:text-gray-700">×</button>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#f7f8fa] px-4 py-3">
            {messages.length === 0 && (
              <p className="text-[13.5px] leading-relaxed text-gray-500">
                Ask a question, report a bug, or tell us what you would like the tool to connect to. A person from the ReportLost team reads every message.
              </p>
            )}
            {messages.map((m) => (
              <div key={m.id} className={`max-w-[88%] rounded-2xl px-3.5 py-2 text-[14px] leading-relaxed ${m.author === "org" ? "ml-auto bg-emerald-700 text-white" : "bg-white text-gray-900 ring-1 ring-gray-200"}`}>
                <div className="whitespace-pre-wrap">{m.body}</div>
                <div className={`mt-1 text-[11px] ${m.author === "org" ? "text-emerald-100" : "text-gray-500"}`}>
                  {m.author === "org" ? "You" : "ReportLost"} · {time(m.created_at)}
                </div>
              </div>
            ))}
            {demo && messages.length > 0 && (
              <p className="text-center text-[12px] text-gray-500">Demonstration: nothing is sent.</p>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={send} className="border-t border-gray-100 p-3">
            <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Type of message">
              {KINDS.map(([v, l]) => (
                <button key={v} type="button" onClick={() => setKind(v)} aria-pressed={kind === v}
                  className={`rounded-full border px-2.5 py-1 text-[12.5px] ${kind === v ? "border-emerald-300 bg-emerald-50 font-semibold text-emerald-800" : "border-gray-300 text-gray-600"}`}>
                  {l}
                </button>
              ))}
            </div>
            <label htmlFor="support-msg" className="sr-only">Your message</label>
            <textarea id="support-msg" rows={3} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)}
              placeholder={PLACEHOLDER[kind]}
              className="w-full resize-none rounded-xl border border-gray-300 px-3 py-2 text-[14px] focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100" />
            {err && <p className="mt-1 text-[12.5px] text-red-700">{err}</p>}
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[11.5px] text-gray-500">Your institution and the page you are on are attached.</span>
              <button type="submit" disabled={busy} className="rounded-xl bg-[#16a34a] px-4 py-2 text-[14px] font-bold text-white disabled:opacity-60">
                {busy ? "Sending…" : "Send"}
              </button>
            </div>
          </form>
        </section>
      )}

      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="flex items-center gap-2 rounded-full bg-gray-900 px-4 py-3 text-[14px] font-semibold text-white shadow-lg hover:bg-gray-800">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        Message ReportLost
        {unread > 0 && <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11.5px] font-bold">{unread}</span>}
      </button>
    </div>
  );
}
