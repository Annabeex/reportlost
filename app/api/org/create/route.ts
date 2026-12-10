// app/api/org/create/route.ts — création d'une organisation (statut: à vérifier)
import { NextRequest, NextResponse } from "next/server";
import { getOrgContext } from "@/lib/orgAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { ORG_TYPES, RESERVED_SLUGS, publicPath } from "@/lib/orgScope";
import { sendMailDirect } from "@/lib/mailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ⚠️ Source unique : la liste proposée par les portails. Un type accepté ici
// mais absent de ORG_TYPES (ou l'inverse) crée un compte qui retombe en
// "other" et se retrouve exclu du portail par lequel il est arrivé.
const TYPES = new Set(
  Object.values(ORG_TYPES).flat().map((t) => t.v)
);

function slugify(s: string) {
  return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 60);
}

export async function POST(req: NextRequest) {
  const ctx = await getOrgContext(req);
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (ctx.org) return NextResponse.json({ error: "You already manage an organization in this portal." }, { status: 400 });

  const body = await req.json().catch(() => null);
  const name = String(body?.name || "").trim();
  const type = TYPES.has(body?.type) ? body.type : "other";
  const state_id = String(body?.state_id || "").trim().toUpperCase().slice(0, 2) || null;
  // Jokers de recherche retirés : la ville sert de filtre au rapprochement.
  const city = String(body?.city || "").replace(/[%_*\\]/g, "").trim().slice(0, 80) || null;
  const public_email = String(body?.public_email || "").trim() || null;
  if (!name || name.length < 3) return NextResponse.json({ error: "Nom requis" }, { status: 400 });

  const sb = getSupabaseAdmin();
  if (!sb) return NextResponse.json({ error: "Supabase non configuré" }, { status: 500 });

  // slug unique
  let slug = slugify(`${name} ${city || ""}`);
  // « demo-… » est réservé aux établissements fictifs des démonstrations :
  // un vrai compte de ce nom hériterait de leurs limites et de leur noindex.
  if (/^demo(-|$)/.test(slug)) slug = `org-${slug}`;
  const { data: taken } = await sb.from("organizations").select("id").eq("slug", slug).maybeSingle();
  // Un slug homonyme d'un écran du portail rendrait la page publique inatteignable.
  if (taken || RESERVED_SLUGS.has(slug) || !slug) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

  const { data: org, error } = await sb
    .from("organizations")
    .insert({ slug, name, type, state_id, city, public_email })
    .select("id, slug, name, type, state_id, city, public_email, verified, plan")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { error: mErr } = await sb.from("org_members").insert({ org_id: org.id, user_id: ctx.userId, role: "admin" });
  if (mErr) return NextResponse.json({ error: mErr.message }, { status: 500 });

  // Le tableau de bord promet une validation rapide : Anna doit le savoir tout de suite.
  await sendMailDirect({
    to: "support@reportlost.org",
    subject: `Portail : nouvel établissement à vérifier, ${org.name}`,
    text: `Nouvel établissement inscrit sur le portail.

Nom : ${org.name}
Type : ${org.type}
Ville : ${org.city || "-"}, ${org.state_id || "-"}
Compte de connexion : ${ctx.email}
E-mail public déclaré : ${org.public_email || "-"}
Page publique (après validation) : https://reportlost.org${publicPath(org)}

À vérifier avant validation : le domaine de l'adresse de connexion correspond-il à l'établissement ? L'établissement existe-t-il, avec ce nom, sur son site officiel ?

Valider ou laisser en attente : https://reportlost.org/admin/orgs`,
    fromName: "ReportLost portail",
    noBcc: true,
  }).catch(() => false);

  return NextResponse.json({ ok: true, org });
}
