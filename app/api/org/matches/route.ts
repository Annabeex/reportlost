// app/api/org/matches/route.ts
//
// GET  : les rapprochements à traiter pour l'organisation connectée.
// PATCH: la décision du bureau sur un rapprochement.
//
// Règle de fond : RIEN n'est envoyé au propriétaire tant qu'un humain n'a pas
// tranché. Le moteur propose, le bureau dispose. C'est ce qui évite les faux
// espoirs, et ce qui rend l'outil défendable devant un service de sécurité.

import { NextRequest, NextResponse } from "next/server";
import { getOrgContext } from "@/lib/orgAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { CAMPUS_PREFIX } from "@/lib/orgMatchRun";
import { sendMailDirect } from "@/lib/mailer";
import { signRows } from "@/lib/orgPhotos";

export const dynamic = "force-dynamic";

const LOST_FIELDS = "id, public_id, title, description, date, city, slug";
const FOUND_FIELDS =
  "id, org_ref, title, description, image_url, date, dropoff_location, storage_location, status, legal_deadline";

function daysLeft(deadline?: string | null): number | null {
  if (!deadline) return null;
  const t = Date.parse(deadline);
  if (!Number.isFinite(t)) return null;
  return Math.ceil((t - Date.now()) / 86_400_000);
}

/* ------------------------------------------------------------------ */
/* GET : la file d'attente                                             */
/* ------------------------------------------------------------------ */

export async function GET(req: NextRequest) {
  const ctx = await getOrgContext(req);
  if (!ctx?.org) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = getSupabaseAdmin()!;

  const url = new URL(req.url);
  const status = url.searchParams.get("status") || "new";
  const limit = Math.min(100, Number(url.searchParams.get("limit") || 40));

  const { data: matches, error } = await sb
    .from("org_matches")
    .select("id, lost_item_id, found_item_id, score, level, reasons, ai_verdict, ai_reason, status, created_at")
    .eq("org_id", ctx.org.id)
    .eq("status", status)
    .order("score", { ascending: false })
    .limit(limit);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!matches?.length) return NextResponse.json({ matches: [] });

  // Deux requêtes groupées plutôt qu'une jointure : found_items et lost_items
  // n'ont pas de clé étrangère entre elles, et PostgREST ne sait pas la deviner.
  const foundIds = [...new Set(matches.map((m) => m.found_item_id))];
  const lostIds = [...new Set(matches.map((m) => m.lost_item_id))];

  // Deux origines côté perte : les déclarations du site (lost_items) et celles
  // faites directement à l'établissement (org_lost_reports, préfixe campus:).
  const campusIds = lostIds.filter((id) => String(id).startsWith(CAMPUS_PREFIX)).map((id) => String(id).slice(CAMPUS_PREFIX.length));
  // Signalements du site : réservés aux établissements VÉRIFIÉS. Un compte
  // suspendu après coup ne doit plus relire ce qu'il avait reçu.
  const siteIds = ctx.org.verified
    ? lostIds.filter((id) => !String(id).startsWith(CAMPUS_PREFIX))
    : [];

  const [{ data: founds }, { data: losts }, { data: campus }] = await Promise.all([
    sb.from("found_items").select(FOUND_FIELDS).in("id", foundIds),
    siteIds.length
      ? sb.from("lost_items").select(LOST_FIELDS).in("id", siteIds)
      : Promise.resolve({ data: [] as any[] }),
    campusIds.length
      ? sb.from("org_lost_reports")
          .select("id, code, title, description, lost_location, lost_at, name, email, phone")
          .eq("org_id", ctx.org.id)
          .in("id", campusIds)
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const fById = new Map((await signRows(sb, (founds || []) as any[])).map((f: any) => [String(f.id), f]));
  const lById = new Map((losts || []).map((l: any) => [String(l.id), l]));
  for (const r of campus || []) {
    lById.set(`${CAMPUS_PREFIX}${r.id}`, {
      public_id: r.code,
      title: r.title,
      description: [r.description, r.lost_location ? `Lost at: ${r.lost_location}` : ""].filter(Boolean).join(" · "),
      date: r.lost_at,
      city: null,
      // La personne s'est adressée à l'établissement lui-même : son bureau
      // voit donc son contact, contrairement aux déclarations du site.
      direct: true,
      contact: { name: r.name, email: r.email, phone: r.phone },
    });
  }

  const rows = matches
    .map((m) => {
      const f = fById.get(String(m.found_item_id));
      const l = lById.get(String(m.lost_item_id));
      if (!f || !l) return null;
      return {
        id: m.id,
        score: m.score,
        level: m.level,
        reasons: m.reasons || [],
        ai: m.ai_verdict ? { verdict: m.ai_verdict, reason: m.ai_reason } : null,
        created_at: m.created_at,
        found: {
          id: f.id,
          ref: f.org_ref,
          title: f.title,
          description: f.description,
          photo: f.image_url,
          date: f.date,
          found_at: f.dropoff_location,
          stored_at: f.storage_location,
          status: f.status,
          hold_until: f.legal_deadline,
          days_left: daysLeft(f.legal_deadline),
        },
        // Côté perte, on n'expose QUE ce qui est nécessaire à la décision.
        // Ni e-mail, ni nom, ni détail privé : le bureau n'en a pas besoin
        // pour dire « est-ce le même objet ».
        lost: {
          reference: l.public_id,
          title: l.title,
          description: l.description,
          date: l.date,
          city: l.city,
          direct: !!l.direct,
          contact: l.contact || null,
        },
      };
    })
    .filter(Boolean);

  return NextResponse.json({ matches: rows });
}

/* ------------------------------------------------------------------ */
/* PATCH : la décision                                                 */
/* ------------------------------------------------------------------ */

// « ask_proof » retiré : aucun écran ne l'utilisait, et il écrivait dans le
// journal l'envoi d'une question qui ne partait jamais.
const ACTIONS = ["confirm", "dismiss"] as const;
type Action = (typeof ACTIONS)[number];

export async function PATCH(req: NextRequest) {
  const ctx = await getOrgContext(req);
  if (!ctx?.org) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = getSupabaseAdmin()!;

  const body = await req.json().catch(() => null);
  const id = Number(body?.id);
  const action = String(body?.action || "") as Action;
  if (!id || !ACTIONS.includes(action)) {
    return NextResponse.json({ error: "id et action requis" }, { status: 400 });
  }

  // On relit la ligne en la bornant à l'organisation : un identifiant deviné
  // ne permet pas d'agir sur le dossier d'un autre établissement.
  const { data: match } = await sb
    .from("org_matches")
    .select("id, org_id, lost_item_id, found_item_id, status")
    .eq("id", id)
    .eq("org_id", ctx.org.id)
    .maybeSingle();
  if (!match) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (!ctx.org.verified && !String(match.lost_item_id).startsWith(CAMPUS_PREFIX)) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const patch: Record<string, any> = {
    handled_by: ctx.email,
    handled_at: now,
  };

  if (action === "dismiss") {
    patch.status = "dismissed";
  } else if (action === "confirm") {
    patch.status = "confirmed";
    // notified_owner_at n'est posé que si un message est RÉELLEMENT parti au
    // propriétaire (voir plus bas). Avant, la date était écrite sans qu'aucun
    // mail ne soit envoyé : le bureau croyait avoir prévenu quelqu'un.
  } else {
    // ask_proof : la question part au propriétaire, mais le rapprochement
    // reste ouvert — la décision n'est pas prise.
    patch.status = "new";
  }

  const { error } = await sb.from("org_matches").update(patch).eq("id", match.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Journal d'audit : c'est la pièce que l'établissement pourra produire.
  await sb.from("org_item_events").insert({
    org_id: ctx.org.id,
    item_id: String(match.found_item_id),
    type:
      action === "confirm" ? "match_confirmed" : action === "dismiss" ? "match_dismissed" : "proof_requested",
    note:
      action === "confirm"
        ? `Rapprochement confirmé avec la déclaration ${match.lost_item_id}`
        : action === "dismiss"
        ? `Rapprochement écarté`
        : `Question d'identification envoyée au propriétaire présumé`,
    actor_email: ctx.email,
  });

  // Déclaration faite directement à l'établissement : « Notify » écrit
  // réellement à la personne. Le message ne décrit PAS l'objet : c'est à elle
  // de le décrire au bureau, qui vérifie avant de rendre.
  let notified: boolean | null = null;
  if (action === "confirm" && String(match.lost_item_id).startsWith(CAMPUS_PREFIX)) {
    const { data: rep } = await sb
      .from("org_lost_reports")
      .select("code, title, name, email")
      .eq("org_id", ctx.org.id)
      .eq("id", String(match.lost_item_id).slice(CAMPUS_PREFIX.length))
      .maybeSingle();
    if (rep?.email) {
      const contact = ctx.org.public_email || ctx.email;
      notified = await sendMailDirect({
        to: rep.email,
        subject: `${ctx.org.name}: an item may match your report ${rep.code}`,
        text: `Hello ${rep.name},

The lost and found office of ${ctx.org.name} holds an item that may match your report ${rep.code} (${rep.title}).

Please contact the office at ${contact}, or reply to this message, and describe your item in detail. The office checks the description before any handover, and may ask for a photo ID.

This message does not confirm that the item is yours.

ReportLost.org, on behalf of ${ctx.org.name}`,
        fromName: ctx.org.name,
        replyTo: contact,
        noBcc: true,
      }).catch(() => false);
    }
  }

  if (notified) {
    await sb.from("org_matches").update({ notified_owner_at: now }).eq("id", match.id);
  }

  // Déclaration faite sur le site général (client ReportLost) : le bureau ne
  // connaît pas cette personne et ne lui écrit pas. C'est Anna qui reprend la
  // main : elle reçoit tout ce qu'il faut pour écrire elle-même au client, selon
  // ses propres règles. Le mail part à l'adresse interne, jamais au client.
  let relayed: boolean | null = null;
  if (action === "confirm" && !String(match.lost_item_id).startsWith(CAMPUS_PREFIX)) {
    const [{ data: lost }, { data: found }] = await Promise.all([
      sb.from("lost_items").select("id, public_id, title, description, date, city, state_id, email, first_name").eq("id", match.lost_item_id).maybeSingle(),
      sb.from("found_items").select("org_ref, title, description, date, dropoff_location, storage_location").eq("id", match.found_item_id).maybeSingle(),
    ]);
    const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://reportlost.org").replace(/\/+$/, "");
    relayed = await sendMailDirect({
      to: "support@reportlost.org",
      subject: `Match confirmé par ${ctx.org.name} : dossier #${lost?.public_id || match.lost_item_id}`,
      text: `Le bureau de ${ctx.org.name} vient de confirmer qu'un objet de son inventaire correspond à une déclaration du site. Le client N'A PAS été prévenu : c'est à vous de lui écrire.

DÉCLARATION DU CLIENT
Dossier : #${lost?.public_id || "?"} · ${base}/admin/case/${lost?.id || match.lost_item_id}
Client : ${[lost?.first_name, lost?.email].filter(Boolean).join(" · ") || "?"}
Objet : ${lost?.title || "?"}
Perdu le : ${lost?.date || "?"}${lost?.city ? ` · ${lost.city}${lost.state_id ? `, ${lost.state_id}` : ""}` : ""}
Description : ${lost?.description || "—"}

OBJET DÉTENU PAR L'ÉTABLISSEMENT
Référence : ${found?.org_ref || match.found_item_id}
Objet : ${found?.title || "?"}
Trouvé le : ${found?.date || "?"}${found?.dropoff_location ? ` · ${found.dropoff_location}` : ""}
Description interne : ${found?.description || "—"}

ÉTABLISSEMENT
${ctx.org.name}${ctx.org.city ? ` · ${ctx.org.city}` : ""}
Contact du bureau : ${ctx.org.public_email || ctx.email}
Confirmé par : ${ctx.email}

L'objet est passé en « Claim pending » dans leur inventaire. Ne décrivez pas l'objet au client : c'est à lui de le décrire au bureau, qui vérifie avant de rendre.`,
      fromName: "ReportLost portail",
      replyTo: ctx.org.public_email || ctx.email,
      noBcc: true,
    }).catch(() => false);
  }

  // Un objet confirmé passe en réclamation en cours : il ne doit plus être
  // proposé pour d'autres rapprochements ni sortir à l'échéance sans regard.
  if (action === "confirm") {
    await sb.from("found_items").update({ status: "claim_pending" }).eq("id", match.found_item_id);
  }

  return NextResponse.json({ ok: true, status: patch.status, notified, relayed });
}
