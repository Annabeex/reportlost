// app/api/org/demo/scan/route.ts — scan d'une photo d'essai de la démo.
// POST { photo_ref } ?org=venue|campus → { title, description, public_label }
// Seule une photo du dossier « trial » de la démo est acceptée, et le nombre de
// scans par mois est plafonné pour chaque démo (TRIAL_SCAN_MONTHLY) avec le
// même compteur atomique que les vrais établissements (org_ai_consume).
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { signOne } from "@/lib/orgPhotos";
import { scanFoundItemPhoto } from "@/lib/orgScan";
import { TRIAL_SLUGS, TRIAL_SCAN_MONTHLY, trialKey } from "@/lib/demoTrial";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const key = trialKey(req.nextUrl.searchParams.get("org"));
  if (!key) return NextResponse.json({ error: "unknown demo" }, { status: 404 });
  const sb = getSupabaseAdmin();
  if (!sb) return NextResponse.json({ error: "unavailable" }, { status: 503 });

  const { data: org } = await sb.from("organizations").select("id").eq("slug", TRIAL_SLUGS[key]).maybeSingle();
  if (!org) return NextResponse.json({ error: "demo not set up" }, { status: 404 });

  const b = await req.json().catch(() => null);
  const ref = String(b?.photo_ref || "").trim();
  if (!ref.startsWith(`private:org_items/${org.id}/trial/`)) {
    return NextResponse.json({ error: "photo_ref requise" }, { status: 400 });
  }
  const imageUrl = await signOne(sb, ref, 120);
  if (!imageUrl) return NextResponse.json({ error: "photo introuvable" }, { status: 400 });

  const { data, error } = await sb.rpc("org_ai_consume", { p_org: org.id, p_limit: TRIAL_SCAN_MONTHLY });
  if (error) return NextResponse.json({ error: "quota indisponible" }, { status: 503 });
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.allowed) {
    return NextResponse.json(
      { error: "quota_exceeded", message: "The demo scan is resting for now. Fill in the form by hand, it works the same way." },
      { status: 402 }
    );
  }

  const scan = await scanFoundItemPhoto(imageUrl);
  if (!scan.ok) {
    try { await sb.rpc("org_ai_refund", { p_org: org.id }); } catch { /* faveur */ }
    return NextResponse.json({ error: scan.error }, { status: scan.status });
  }
  return NextResponse.json({ title: scan.title, description: scan.description, public_label: scan.public_label });
}
