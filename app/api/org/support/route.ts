// app/api/org/support/route.ts — conversation entre l'ADMINISTRATEUR d'un
// établissement et l'équipe ReportLost : questions, bugs, demandes
// d'intégration personnalisée.
//   GET  ?read=1 : l'historique (et marque comme lues les réponses de ReportLost)
//   POST         : un nouveau message, avec copie par e-mail à support@
// Réservé au rôle « admin » : c'est lui qui engage l'établissement.
// Anna répond depuis /admin/support ; la réponse s'affiche ici et part aussi
// par e-mail.
import { NextRequest, NextResponse } from "next/server";
import { getOrgContext } from "@/lib/orgAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { sendMailDirect } from "@/lib/mailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KINDS: Record<string, string> = { question: "Question", bug: "Bug", integration: "Intégration personnalisée" };
const MAX_PER_HOUR = 20;

export async function GET(req: NextRequest) {
  const ctx = await getOrgContext(req);
  if (!ctx?.org) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (ctx.role !== "admin") return NextResponse.json({ error: "admins only" }, { status: 403 });
  const sb = getSupabaseAdmin()!;

  const { data, error } = await sb
    .from("org_support_messages")
    .select("id, author, kind, body, created_at, read_at")
    .eq("org_id", ctx.org.id)
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const messages = data || [];
  const unread = messages.filter((m: any) => m.author === "reportlost" && !m.read_at).length;
  if (unread && req.nextUrl.searchParams.get("read") === "1") {
    await sb.from("org_support_messages").update({ read_at: new Date().toISOString() })
      .eq("org_id", ctx.org.id).eq("author", "reportlost").is("read_at", null);
  }
  return NextResponse.json({ ok: true, messages, unread });
}

export async function POST(req: NextRequest) {
  const ctx = await getOrgContext(req);
  if (!ctx?.org) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (ctx.role !== "admin") {
    return NextResponse.json({ error: "Only an administrator of this account can write to ReportLost." }, { status: 403 });
  }
  const sb = getSupabaseAdmin()!;

  const b = await req.json().catch(() => null);
  const kind = KINDS[String(b?.kind)] ? String(b.kind) : "question";
  const body = String(b?.message || "").trim().slice(0, 4000);
  const page = String(b?.page || "").trim().slice(0, 200) || null;
  if (body.length < 5) return NextResponse.json({ error: "Please write a few words." }, { status: 400 });

  const hourAgo = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await sb.from("org_support_messages").select("id", { count: "exact", head: true })
    .eq("org_id", ctx.org.id).eq("author", "org").gte("created_at", hourAgo);
  if ((count || 0) >= MAX_PER_HOUR) {
    return NextResponse.json({ error: "Too many messages in the last hour. Please email support@reportlost.org." }, { status: 429 });
  }

  const { data: row, error } = await sb
    .from("org_support_messages")
    .insert({ org_id: ctx.org.id, author: "org", author_email: ctx.email, kind, body, page })
    .select("id, author, kind, body, created_at, read_at")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Copie à Anna : c'est elle qui tient la promesse de réponse.
  await sendMailDirect({
    to: "support@reportlost.org",
    subject: `[Portail] ${KINDS[kind]} · ${ctx.org.name}`,
    text: `${KINDS[kind]} envoyé depuis le portail établissements.

Établissement : ${ctx.org.name} (${ctx.org.type}${ctx.org.city ? `, ${ctx.org.city}` : ""}) · ${ctx.org.verified ? "validé" : "en attente"}
Administrateur : ${ctx.email}
Page : ${page || "—"}
Navigateur : ${(req.headers.get("user-agent") || "").slice(0, 200)}

MESSAGE
${body}

Répondre dans le portail (la réponse s'affiche dans sa fenêtre de discussion et part aussi par e-mail) :
https://reportlost.org/admin/support`,
    fromName: "ReportLost portail",
    replyTo: ctx.email,
    noBcc: true,
  }).catch(() => false);

  return NextResponse.json({ ok: true, message: row });
}
