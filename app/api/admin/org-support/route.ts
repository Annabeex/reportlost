// app/api/admin/org-support/route.ts — côté ReportLost de la discussion avec
// les établissements. Protégé par le mot de passe admin (middleware /api/admin/*).
//   GET  : toutes les conversations, la plus récente d'abord
//   POST { org_id, body } : une réponse, affichée dans le portail et envoyée
//        par e-mail à l'administrateur qui a écrit en dernier
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { sendMailDirect } from "@/lib/mailer";
import { portalBase, scopeOfType } from "@/lib/orgScope";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const sb = getSupabaseAdmin();
  if (!sb) return NextResponse.json({ error: "Supabase non configuré" }, { status: 500 });
  const { data, error } = await sb
    .from("org_support_messages")
    .select("id, org_id, author, author_email, kind, body, page, created_at, read_at, organizations(name, slug, type, verified)")
    .order("created_at", { ascending: true })
    .limit(2000);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const threads = new Map<string, any>();
  for (const m of data || []) {
    const id = String((m as any).org_id);
    if (!threads.has(id)) threads.set(id, { org_id: id, org: (m as any).organizations, messages: [] as any[] });
    threads.get(id).messages.push(m);
  }
  const list = [...threads.values()].map((t) => {
    const last = t.messages[t.messages.length - 1];
    return { ...t, last_at: last.created_at, waiting: last.author === "org" };
  });
  // En attente de réponse d'abord, puis par date.
  list.sort((a, b) => Number(b.waiting) - Number(a.waiting) || String(b.last_at).localeCompare(String(a.last_at)));
  return NextResponse.json({ threads: list });
}

export async function POST(req: NextRequest) {
  const sb = getSupabaseAdmin();
  if (!sb) return NextResponse.json({ error: "Supabase non configuré" }, { status: 500 });
  const b = await req.json().catch(() => null);
  const orgId = String(b?.org_id || "");
  const body = String(b?.body || "").trim().slice(0, 4000);
  if (!orgId || body.length < 2) return NextResponse.json({ error: "org_id et body requis" }, { status: 400 });

  const { data: org } = await sb.from("organizations").select("id, name, type").eq("id", orgId).maybeSingle();
  if (!org) return NextResponse.json({ error: "organisation introuvable" }, { status: 404 });

  const now = new Date().toISOString();
  const { error } = await sb.from("org_support_messages").insert({ org_id: orgId, author: "reportlost", body });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  // Répondre vaut lecture des messages de l'établissement.
  await sb.from("org_support_messages").update({ read_at: now }).eq("org_id", orgId).eq("author", "org").is("read_at", null);

  const { data: lastOrg } = await sb.from("org_support_messages").select("author_email")
    .eq("org_id", orgId).eq("author", "org").order("created_at", { ascending: false }).limit(1).maybeSingle();
  let sent = false;
  if (lastOrg?.author_email) {
    const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://reportlost.org").replace(/\/+$/, "");
    sent = await sendMailDirect({
      to: lastOrg.author_email,
      subject: `ReportLost replied to your message (${org.name})`,
      text: `Hello,

${body}

You can continue the conversation from your dashboard (Message ReportLost, bottom right):
${base}${portalBase(scopeOfType(org.type))}/dashboard

ReportLost.org`,
      fromName: "ReportLost",
      replyTo: "support@reportlost.org",
      noBcc: true,
    }).catch(() => false);
  }
  return NextResponse.json({ ok: true, emailed: sent });
}
