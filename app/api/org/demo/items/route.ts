// app/api/org/demo/items/route.ts — objets d'essai de la démo.
//
// POST ?org=venue|campus { title, description, found_at, found_location,
//   storage_location, photo_url, public_label, public_visible }
//   → enregistre un VRAI objet dans l'établissement fictif, marqué du jeton du
//     visiteur. Il est stocké avec public_visible = false : la page publique ne
//     le montre à personne d'autre. Le choix du visiteur est gardé dans
//     demo_listed. Supprimé au bout d'un jour (org-maintenance).
// GET ?slug=demo-… → les objets d'essai listés de CE visiteur, au format de la
//   page publique, pour que son navigateur les ajoute à sa propre vue.
// Voir lib/demoTrial.ts.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { buildItemRow, reserveRefs, isIsoDate } from "@/lib/orgItems";
import {
  TRIAL_SLUGS, TRIAL_MAX_ITEMS, TRIAL_HOURS, trialKey, trialKeyOfSlug,
  readTrialToken, newTrialToken, setTrialCookie,
} from "@/lib/demoTrial";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const key = trialKey(req.nextUrl.searchParams.get("org"));
  if (!key) return NextResponse.json({ error: "unknown demo" }, { status: 404 });
  const sb = getSupabaseAdmin();
  if (!sb) return NextResponse.json({ error: "unavailable" }, { status: 503 });

  const { data: org } = await sb.from("organizations").select("*").eq("slug", TRIAL_SLUGS[key]).maybeSingle();
  if (!org) return NextResponse.json({ error: "demo not set up" }, { status: 404 });

  const existing = readTrialToken(req);
  const token = existing || newTrialToken();

  if (existing) {
    const since = new Date(Date.now() - TRIAL_HOURS * 3600 * 1000).toISOString();
    const { count } = await sb
      .from("found_items")
      .select("id", { count: "exact", head: true })
      .eq("org_id", org.id)
      .eq("demo_token", token)
      .gte("created_at", since);
    if ((count || 0) >= TRIAL_MAX_ITEMS) {
      return NextResponse.json(
        { error: `The demo accepts up to ${TRIAL_MAX_ITEMS} test items per day. Create a free account to log more.` },
        { status: 429 }
      );
    }
  }

  const b = await req.json().catch(() => null);
  const title = String(b?.title || "").trim();
  const found_at = String(b?.found_at || "").slice(0, 10);
  if (!title) return NextResponse.json({ error: "Item type is required." }, { status: 400 });
  if (!isIsoDate(found_at)) return NextResponse.json({ error: "Date is required." }, { status: 400 });

  // Seule une photo envoyée par l'essai de cette démo est acceptée.
  const photoRef = String(b?.photo_url || "").trim();
  if (photoRef && !photoRef.startsWith(`private:org_items/${org.id}/trial/`)) {
    return NextResponse.json({ error: "Invalid photo: please add it again." }, { status: 400 });
  }

  let ref: string;
  try {
    [ref] = await reserveRefs(sb, org.id, 1);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }

  const row = {
    ...buildItemRow(org, ref, {
      title,
      found_at,
      description: b?.description,
      photo_url: photoRef || null,
      found_location: b?.found_location,
      storage_location: b?.storage_location,
      public_visible: false, // jamais public pour les autres visiteurs
      public_label: b?.public_label,
    }),
    demo_token: token,
    demo_listed: b?.public_visible !== false,
  };

  const { data, error } = await sb.from("found_items").insert(row).select("id, org_ref").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await sb.from("org_item_events").insert({
    org_id: org.id,
    item_id: String(data.id),
    type: "created",
    actor_email: "you@demo",
    note: `${title} · found ${found_at} · test item, deleted after one day`,
  });

  const res = NextResponse.json({ ok: true, id: data.id, org_ref: data.org_ref });
  if (!existing) setTrialCookie(res, token);
  return res;
}

export async function GET(req: NextRequest) {
  const key = trialKeyOfSlug(req.nextUrl.searchParams.get("slug"));
  const token = readTrialToken(req);
  if (!key || !token) return NextResponse.json({ ok: true, items: [] });
  const sb = getSupabaseAdmin();
  if (!sb) return NextResponse.json({ ok: true, items: [] });

  const { data: org } = await sb.from("organizations").select("id").eq("slug", TRIAL_SLUGS[key]).maybeSingle();
  if (!org) return NextResponse.json({ ok: true, items: [] });

  const { data } = await sb
    .from("found_items")
    .select("id, public_label, title, date, dropoff_location")
    .eq("org_id", org.id)
    .eq("demo_token", token)
    .eq("demo_listed", true)
    .in("status", ["stored", "claim_pending"])
    .order("created_at", { ascending: false })
    .limit(20);

  const items = (data || []).map((it: any) => ({
    id: String(it.id),
    kind: "item" as const,
    label: it.public_label || it.title || "Item",
    date: it.date,
    place: it.dropoff_location,
    mine: true,
  }));
  return NextResponse.json({ ok: true, items }, { headers: { "Cache-Control": "no-store" } });
}
