// app/api/org/demo/photo/route.ts — photo d'un objet d'essai de la démo.
// POST multipart { photo } ?org=venue|campus → { ref, url }
// Même contrôle que /api/org/photos (bucket privé, type réel vérifié), mais
// dans le dossier « trial » de l'établissement fictif : le ménage quotidien y
// supprime tout ce qui a plus d'un jour. Voir lib/demoTrial.ts.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { uploadOrgPhoto, signOne } from "@/lib/orgPhotos";
import { TRIAL_SLUGS, trialKey, readTrialToken, newTrialToken, setTrialCookie } from "@/lib/demoTrial";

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

  const form = await req.formData().catch(() => null);
  const photo = form?.get("photo");
  if (!photo || typeof photo === "string") return NextResponse.json({ error: "Missing photo." }, { status: 400 });

  const up = await uploadOrgPhoto(sb, org.id, photo, "trial");
  if ("error" in up) return NextResponse.json({ error: up.error }, { status: 400 });

  const url = await signOne(sb, up.ref, 3600);
  const res = NextResponse.json({ ok: true, ref: up.ref, url });
  if (!readTrialToken(req)) setTrialCookie(res, newTrialToken());
  return res;
}
