// app/api/admin/found-slugs/route.ts
// Génère une fois les adresses /found/<slug> des objets trouvés déjà en base
// (dépôts du public, US). Protégé par le middleware (/api/admin/*).
// Ré-exécutable sans risque : seules les lignes sans slug sont traitées.
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { buildFoundSlug } from "@/lib/foundPublic";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const sb = getSupabaseAdmin();
  if (!sb) return NextResponse.json({ ok: false, error: "missing_supabase" }, { status: 500 });

  const { data, error } = await sb
    .from("found_items")
    .select("id, title, description, labels, objects, city, state_id, country")
    .is("org_id", null)
    .is("slug", null)
    .limit(2000);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  let updated = 0;
  const failed: string[] = [];
  for (const r of (data || []) as any[]) {
    if (String(r.country || "US").toUpperCase() !== "US") continue;
    const slug = buildFoundSlug(r);
    const { error: upErr } = await sb.from("found_items").update({ slug }).eq("id", r.id);
    if (upErr) failed.push(`${r.id}: ${upErr.message}`);
    else updated++;
  }

  return NextResponse.json({ ok: true, candidates: data?.length || 0, updated, failed });
}
