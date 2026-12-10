// app/api/org/settings/route.ts — réglages de l'organisation
// (page publique on/off, durée de conservation, suivi des échéances on/off)
import { NextRequest, NextResponse } from "next/server";
import { getOrgContext } from "@/lib/orgAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { normalizeRetentionDays, orgRetention } from "@/lib/orgRetention";
import { sendMailDirect } from "@/lib/mailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  const ctx = await getOrgContext(req);
  if (!ctx?.org) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  // Les réglages engagent tout l'établissement : réservés aux administrateurs.
  if (ctx.role !== "admin") {
    return NextResponse.json({ error: "Only an administrator of this account can change settings." }, { status: 403 });
  }

  const b = await req.json().catch(() => null);
  const patch: Record<string, any> = {};

  if (typeof b?.public_listing === "boolean") patch.public_listing = b.public_listing;
  if (typeof b?.deadline_tracking === "boolean") patch.deadline_tracking = b.deadline_tracking;
  if (typeof b?.finder_held_enabled === "boolean") patch.finder_held_enabled = b.finder_held_enabled;
  if (typeof b?.auto_match === "boolean") patch.auto_match = b.auto_match;
  if (typeof b?.public_show_date === "boolean") patch.public_show_date = b.public_show_date;
  if (typeof b?.public_show_place === "boolean") patch.public_show_place = b.public_show_place;
  // E-mails reçus par le bureau : un par réclamation, un résumé par jour, ou aucun.
  if (b?.notify_mode !== undefined) {
    if (!["each", "daily", "off"].includes(String(b.notify_mode))) {
      return NextResponse.json({ error: "Unknown notification setting." }, { status: 400 });
    }
    patch.notify_mode = String(b.notify_mode);
    // Le premier résumé ne remonte pas avant le changement de réglage.
    if (patch.notify_mode === "daily") patch.notify_digest_at = new Date().toISOString();
  }

  // Identité de l'établissement. Le slug (adresse publique, QR codes imprimés)
  // ne change PAS avec le nom : une affiche déjà posée doit continuer de mener
  // au bon endroit. Le type non plus : il décide du portail.
  if (b?.name !== undefined) {
    const name = String(b.name || "").trim().slice(0, 120);
    if (name.length < 3) return NextResponse.json({ error: "The name must have at least 3 characters." }, { status: 400 });
    patch.name = name;
  }
  // Page publique : texte libre, borné, stocké tel quel (affiché sans HTML).
  if (b?.public_intro !== undefined) patch.public_intro = String(b.public_intro || "").trim().slice(0, 600) || null;
  if (b?.public_hours !== undefined) patch.public_hours = String(b.public_hours || "").trim().slice(0, 300) || null;
  if (b?.public_location !== undefined) patch.public_location = String(b.public_location || "").trim().slice(0, 200) || null;
  // Jokers de recherche retirés : la ville sert de filtre au rapprochement.
  if (b?.city !== undefined) patch.city = String(b.city || "").replace(/[%_*\\]/g, "").trim().slice(0, 80) || null;
  if (b?.state_id !== undefined) patch.state_id = String(b.state_id || "").trim().toUpperCase().slice(0, 2) || null;
  if (b?.public_email !== undefined) {
    const em = String(b.public_email || "").trim().toLowerCase().slice(0, 160);
    if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    patch.public_email = em || null;
  }

  let newDays: number | null = null;
  if (b?.retention_days !== undefined) {
    newDays = normalizeRetentionDays(b.retention_days);
    if (newDays === null) {
      return NextResponse.json(
        { error: "Holding period must be a number of days between 1 and 3650." },
        { status: 400 }
      );
    }
    patch.retention_days = newDays;
    patch.retention_set_at = new Date().toISOString();
  }

  if (!Object.keys(patch).length) {
    return NextResponse.json({ error: "rien à modifier" }, { status: 400 });
  }

  const sb = getSupabaseAdmin()!;
  const { error } = await sb.from("organizations").update(patch).eq("id", ctx.org.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Nom, ville et État ont été vérifiés par Anna : un changement après coup
  // lui est signalé (la page publique et les QR codes restent en ligne).
  if (ctx.org.verified) {
    const watched: [string, string | null, string | null][] = [
      ["Nom", ctx.org.name, patch.name],
      ["Ville", ctx.org.city, patch.city],
      ["État", ctx.org.state_id, patch.state_id],
    ];
    const changed = watched.filter(([, before, after]) => after !== undefined && (after || null) !== (before || null));
    if (changed.length) {
      await sendMailDirect({
        to: "support@reportlost.org",
        subject: `Portail : ${ctx.org.name} a modifié son identité`,
        text: `Un établissement vérifié a modifié des informations contrôlées à sa validation.

${changed.map(([k, b, a]) => `${k} : ${b || "-"} → ${a || "-"}`).join("\n")}

Modifié par : ${ctx.email}
Établissement : ${ctx.org.slug}
Suspendre si besoin : https://reportlost.org/admin/orgs`,
        fromName: "ReportLost portail",
        noBcc: true,
      }).catch(() => false);
    }
  }

  // Changer la durée sans recalculer laisserait deux règles cohabiter dans le
  // même inventaire, sans rien pour l'expliquer. On reprend donc les objets
  // ENCORE EN STOCK depuis leur date de découverte. Ce qui a été rendu ou jeté
  // n'est jamais retouché : c'est un historique, pas un état courant.
  let recomputed = 0;
  if (newDays !== null) {
    const { data: items } = await sb
      .from("found_items")
      .select("id, date")
      .eq("org_id", ctx.org.id)
      .in("status", ["stored", "claim_pending"])
      .limit(5000);

    for (const it of items || []) {
      if (!it?.date) continue;
      const d = new Date(it.date);
      d.setDate(d.getDate() + newDays);
      const { error: e2 } = await sb
        .from("found_items")
        .update({ legal_deadline: d.toISOString().slice(0, 10) })
        .eq("id", it.id);
      if (!e2) recomputed++;
    }
  }

  const retention = orgRetention({ ...ctx.org, retention_days: patch.retention_days ?? ctx.org.retention_days });
  return NextResponse.json({ ok: true, recomputed, retention });
}
