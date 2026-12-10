// app/api/org-digest/route.ts — résumé quotidien pour les établissements qui
// ont choisi « Daily summary » (organizations.notify_mode = 'daily').
// Déclenché par Vercel Cron (vercel.json). Un e-mail seulement s'il y a du
// nouveau depuis le résumé précédent : réclamations, déclarations de perte,
// dépôts d'objets trouvés. Le détail (noms, preuves) reste dans le portail.
// ⚠️ Fermé sans CRON_SECRET, comme /api/org-maintenance.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { sendMailDirect } from "@/lib/mailer";
import { orgRecipients } from "@/lib/orgNotify";
import { portalBase, scopeOfType } from "@/lib/orgScope";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(req: NextRequest): boolean {
  const secret = (process.env.CRON_SECRET || "").trim();
  if (!secret) return false;
  return (req.headers.get("authorization") || "") === `Bearer ${secret}`;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = getSupabaseAdmin();
  if (!sb) return NextResponse.json({ error: "supabase admin indisponible" }, { status: 500 });
  const dry = new URL(req.url).searchParams.get("dry") === "1";

  const { data: orgs } = await sb
    .from("organizations")
    .select("id, name, type, public_email, notify_digest_at")
    .eq("notify_mode", "daily")
    .not("slug", "like", "demo-%")
    .limit(500);

  const now = new Date().toISOString();
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://reportlost.org").replace(/\/+$/, "");
  let sent = 0;

  for (const org of orgs || []) {
    const since = (org as any).notify_digest_at || new Date(Date.now() - 24 * 3600_000).toISOString();
    const [{ data: claims }, { count: reports }, { count: intakes }] = await Promise.all([
      sb.from("org_item_events").select("item_id").eq("org_id", org.id).eq("type", "claim_received").gt("created_at", since).limit(200),
      sb.from("org_lost_reports").select("id", { count: "exact", head: true }).eq("org_id", org.id).gt("created_at", since),
      sb.from("org_intakes").select("id", { count: "exact", head: true }).eq("org_id", org.id).gt("created_at", since),
    ]);
    const nClaims = (claims || []).length;
    const total = nClaims + (reports || 0) + (intakes || 0);

    if (total > 0 && !dry) {
      const lines = [
        nClaims ? `- ${plural(nClaims, "new claim", "new claims")} on items you hold` : "",
        reports ? `- ${plural(reports, "new lost item report", "new lost item reports")}` : "",
        intakes ? `- ${plural(intakes, "found item handed in online", "found items handed in online")}` : "",
      ].filter(Boolean).join("\n");
      const to = await orgRecipients(sb as any, org as any);
      const ok = await sendMailDirect({
        to,
        subject: `${org.name}: lost and found summary`,
        text: `Hello,

Since the last summary, your ReportLost lost and found received:
${lines}

Open your dashboard to review them:
${base}${portalBase(scopeOfType((org as any).type))}/dashboard

You receive one summary a day because your account is set to "Daily summary". An administrator can change this in the dashboard.

ReportLost.org`,
        fromName: "ReportLost",
        noBcc: true,
      }).catch(() => false);
      if (ok) sent++;
    }
    if (!dry) await sb.from("organizations").update({ notify_digest_at: now }).eq("id", org.id);
  }

  return NextResponse.json({ ok: true, dry, orgs: (orgs || []).length, sent });
}
