// app/api/admin/city-guide-restore/route.ts
// Remet en ligne la dernière version sauvegardée d'un guide ville (avant une
// régénération) : guide, version de gabarit, statut, titre et description SEO.
// POST { state: "WI", city: "algoma" }   (city = city_slug, en minuscules)
// Protégé par le middleware (/api/admin/*).
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { buildCityPath } from "@/lib/slugify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const { state, city } = await req.json().catch(() => ({} as any));
  if (!state || !city) return NextResponse.json({ error: "state et city requis" }, { status: 400 });
  const sb = getSupabaseAdmin();
  if (!sb) return NextResponse.json({ error: "Supabase non configuré" }, { status: 500 });

  const st = String(state).toUpperCase();
  const slug = String(city).trim().toLowerCase();

  const { data: bk, error } = await sb
    .from("city_guide_backups")
    .select("id, guide, tone_version, status, verified, static_title, static_content, backed_up_at")
    .eq("state_id", st)
    .eq("city_slug", slug)
    .order("backed_up_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!bk) return NextResponse.json({ error: "aucune sauvegarde pour cette ville" }, { status: 404 });

  const { error: upErr } = await sb
    .from("city_guides")
    .update({
      guide: bk.guide,
      tone_version: bk.tone_version,
      status: bk.status,
      verified: bk.verified,
      updated_at: new Date().toISOString(),
    })
    .eq("state_id", st)
    .eq("city_slug", slug);
  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

  // Titre et description SEO d'origine
  const { data: cityRow } = await sb
    .from("us_cities")
    .select("id, city_ascii")
    .eq("state_id", st)
    .ilike("city_ascii", slug)
    .maybeSingle();
  if (cityRow && (bk.static_title || bk.static_content)) {
    await sb
      .from("us_cities")
      .update({ static_title: bk.static_title, static_content: bk.static_content })
      .eq("id", cityRow.id);
  }

  try {
    revalidatePath(buildCityPath(st, cityRow?.city_ascii || slug));
  } catch {}

  return NextResponse.json({ ok: true, restored_from: bk.backed_up_at, tone_version: bk.tone_version });
}
