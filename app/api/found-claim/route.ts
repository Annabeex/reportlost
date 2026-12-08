// app/api/found-claim/route.ts
// « Is this yours? » depuis une page /found/<slug>.
//
// La description du propriétaire présumé part au trouveur, avec l'adresse du
// propriétaire en « Reply-To » : le trouveur décide seul de répondre, et son
// propre e-mail n'est jamais montré tant qu'il ne le fait pas.
// Sans e-mail du trouveur, le message arrive au support, qui fait le lien.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { sendMailDirect } from "@/lib/mailer";
import { foundHeadline, foundRef, foundDateLong, cleanCity } from "@/lib/foundPublic";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SUPPORT = process.env.SUPPORT_EMAIL || "support@reportlost.org";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function json(data: any, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({} as any));

  // Champ piège invisible : un robot le remplit, une personne jamais.
  if (String(body.website || "").trim()) return json({ ok: true });

  const slug = String(body.slug || "").trim();
  const email = String(body.email || "").trim().slice(0, 200);
  const message = String(body.message || "").trim().slice(0, 3000);

  if (!slug) return json({ ok: false, error: "missing_item" }, 400);
  if (!EMAIL_RE.test(email)) return json({ ok: false, error: "invalid_email" }, 400);
  if (message.length < 20) return json({ ok: false, error: "message_too_short" }, 400);

  const sb = getSupabaseAdmin();
  if (!sb) return json({ ok: false, error: "unavailable" }, 500);

  const { data: item } = await sb
    .from("found_items")
    .select("id, slug, title, description, labels, objects, city, state_id, date, created_at, email, dropoff_location")
    .eq("slug", slug)
    .is("org_id", null)
    .maybeSingle();
  if (!item) return json({ ok: false, error: "not_found" }, 404);

  const ref = foundRef(item.id).toUpperCase();
  const headline = foundHeadline(item as any);
  const when = foundDateLong(item as any);
  const finderEmail = String(item.email || "").trim();
  const toFinder = EMAIL_RE.test(finderEmail);
  const pageUrl = `https://reportlost.org/found/${item.slug}`;

  const text = toFinder
    ? [
        "Hello,",
        "",
        `Someone believes they own the item you reported on ReportLost: ${headline}${when ? `, ${when}` : ""} (ref. F-${ref}).`,
        "",
        "Their description:",
        "----",
        message,
        "----",
        "",
        "Compare it with the item. If the details match, reply to this e-mail: your reply goes directly to them and you can arrange the handover together. If they do not match, you do not need to reply.",
        "",
        "Your e-mail address is only revealed to them if you reply.",
        "",
        `Listing: ${pageUrl}`,
        "",
        "ReportLost",
      ].join("\n")
    : [
        `Claim received for a found item with no finder e-mail: ${headline} (ref. F-${ref}).`,
        `City: ${cleanCity(item.city)}, ${item.state_id || ""}`,
        `Drop-off: ${item.dropoff_location || "—"}`,
        `Claimant: ${email}`,
        "",
        message,
        "",
        pageUrl,
      ].join("\n");

  const sent = await sendMailDirect({
    to: toFinder ? finderEmail : SUPPORT,
    subject: toFinder
      ? `Someone may be the owner of the item you found (ref. F-${ref})`
      : `[Found claim] ${headline} (ref. F-${ref})`,
    text,
    replyTo: email,
  });

  // Trace non bloquante.
  try {
    await sb.from("found_claims").insert({
      found_item_id: String(item.id),
      found_slug: item.slug,
      claimant_email: email,
      message,
      sent_to: sent ? (toFinder ? "finder" : "support") : "failed",
    });
  } catch (e) {
    console.warn("found-claim: archive failed", e);
  }

  if (!sent) return json({ ok: false, error: "send_failed" }, 502);
  return json({ ok: true });
}
