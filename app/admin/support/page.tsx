"use client";
// Admin → Support établissements : les conversations ouvertes depuis la fenêtre
// « Message ReportLost » du portail. Celles qui attendent une réponse passent
// en premier. Une réponse s'affiche dans le portail et part par e-mail.
import { useEffect, useState } from "react";

type Msg = { id: number; author: "org" | "reportlost"; author_email: string | null; kind: string | null; body: string; page: string | null; created_at: string };
type Thread = { org_id: string; org: { name: string; slug: string; type: string; verified: boolean } | null; messages: Msg[]; last_at: string; waiting: boolean };

const KIND: Record<string, string> = { question: "Question", bug: "Bug", integration: "Intégration" };
const fmt = (d: string) => new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
const hoursSince = (d: string) => Math.floor((Date.now() - new Date(d).getTime()) / 3600000);

export default function AdminSupportPage() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = async () => {
    try {
      const r = await fetch("/api/admin/org-support", { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error || r.statusText);
      setThreads(j.threads || []);
      setOpen((o) => o || j.threads?.[0]?.org_id || null);
    } catch (e: any) {
      setErr(String(e?.message || e));
    }
  };
  useEffect(() => { load(); }, []);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!open || !reply.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/admin/org-support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ org_id: open, body: reply }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error || r.statusText);
      if (!j.emailed) setErr("Réponse enregistrée, mais l'e-mail n'est pas parti : elle reste visible dans le portail.");
      setReply("");
      await load();
    } catch (e: any) {
      setErr(String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  const current = threads.find((t) => t.org_id === open) || null;
  const waiting = threads.filter((t) => t.waiting).length;

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold">💬 Support établissements</h1>
        <a href="/admin/orgs" className="text-sm text-gray-500 underline">← Organisations</a>
      </div>
      <p className="text-sm text-gray-500">
        Le portail annonce une réponse sous 24 heures, du lundi au vendredi. {waiting > 0 ? `${waiting} conversation(s) attendent une réponse.` : "Aucune conversation en attente."}
      </p>
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}

      <div className="grid gap-5 md:grid-cols-[280px_1fr]">
        <div className="space-y-2">
          {threads.length === 0 && <div className="text-sm text-gray-400">Aucun message pour l&apos;instant.</div>}
          {threads.map((t) => (
            <button key={t.org_id} type="button" onClick={() => setOpen(t.org_id)}
              className={`block w-full rounded-xl border px-3 py-2.5 text-left ${open === t.org_id ? "border-emerald-400 bg-emerald-50" : "border-gray-200 bg-white hover:bg-gray-50"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[14.5px] font-semibold">{t.org?.name || t.org_id}</span>
                {t.waiting && (
                  <span className={`flex-none rounded-full px-2 py-0.5 text-[11px] font-bold text-white ${hoursSince(t.last_at) >= 20 ? "bg-red-600" : "bg-amber-500"}`}>
                    {hoursSince(t.last_at)} h
                  </span>
                )}
              </div>
              <div className="mt-0.5 truncate text-[12.5px] text-gray-500">{t.messages[t.messages.length - 1]?.body}</div>
            </button>
          ))}
        </div>

        {current && (
          <div className="flex flex-col rounded-2xl border border-gray-200 bg-white">
            <div className="border-b border-gray-100 px-5 py-3">
              <div className="font-semibold">{current.org?.name}</div>
              <div className="text-[12.5px] text-gray-500">{current.org?.type} · {current.org?.verified ? "validé" : "en attente de validation"}</div>
            </div>
            <div className="max-h-[60vh] space-y-3 overflow-y-auto px-5 py-4">
              {current.messages.map((m) => (
                <div key={m.id} className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[14.5px] ${m.author === "reportlost" ? "ml-auto bg-emerald-700 text-white" : "bg-gray-100 text-gray-900"}`}>
                  <div className="mb-1 text-[11.5px] opacity-75">
                    {m.author === "reportlost" ? "ReportLost" : m.author_email}{m.kind ? ` · ${KIND[m.kind] || m.kind}` : ""} · {fmt(m.created_at)}{m.page ? ` · ${m.page}` : ""}
                  </div>
                  <div className="whitespace-pre-wrap">{m.body}</div>
                </div>
              ))}
            </div>
            <form onSubmit={send} className="border-t border-gray-100 p-4">
              <label htmlFor="reply" className="sr-only">Réponse</label>
              <textarea id="reply" rows={4} value={reply} onChange={(e) => setReply(e.target.value)}
                placeholder="Votre réponse, en anglais. Elle s'affiche dans le portail et part par e-mail."
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-[14.5px] focus:border-emerald-500 focus:outline-none" />
              <div className="mt-2 flex justify-end">
                <button type="submit" disabled={busy || !reply.trim()} className="rounded-xl bg-emerald-700 px-5 py-2.5 text-[14px] font-bold text-white disabled:opacity-50">
                  {busy ? "Envoi…" : "Répondre"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
