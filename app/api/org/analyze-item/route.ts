// app/api/org/analyze-item/route.ts — saisie par photo : l'IA regarde la
// photo uploadée et pré-remplit la fiche (titre, description, libellé public
// générique). Coût ≈ 1 centime par objet (Haiku vision). L'agent garde la
// main : tout reste éditable avant enregistrement.
import { NextRequest, NextResponse } from "next/server";
import { getOrgContext } from "@/lib/orgAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { ownsRef, signOne } from "@/lib/orgPhotos";
import { scanFoundItemPhoto } from "@/lib/orgScan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

// Plafond mensuel par établissement. C'est le SEUL appel payant du portail :
// sans plafond, l'outil offert devient une facture ouverte. organizations.ai_quota
// le relève au cas par cas — c'est la marche payante, on vend un quota.
const MONTHLY_QUOTA = Math.max(0, Number(process.env.ORG_AI_MONTHLY_QUOTA || 100));
const UNVERIFIED_QUOTA = 10;

export async function POST(req: NextRequest) {
  try {
    const ctx = await getOrgContext(req);
    if (!ctx?.org) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const b = await req.json().catch(() => null);
    // Avant : n'importe quelle adresse http(s) était transmise au modèle, aux
    // frais du site. Désormais uniquement une photo envoyée par cet
    // établissement, lue par un lien signé de deux minutes.
    const photoRef = String(b?.photo_ref || "").trim();
    if (!ownsRef(photoRef, ctx.org.id)) {
      return NextResponse.json({ error: "photo_ref requise" }, { status: 400 });
    }

    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) return NextResponse.json({ error: "IA non configurée" }, { status: 500 });

    // Le compteur est incrémenté AVANT l'appel, et dans la même transaction que
    // sa vérification : deux agents qui scannent en même temps ne peuvent pas
    // passer tous les deux. Un échec de l'appel est remboursé plus bas.
    const sb = getSupabaseAdmin();
    const imageUrl = sb ? await signOne(sb, photoRef, 120) : null;
    if (!imageUrl) return NextResponse.json({ error: "photo introuvable" }, { status: 400 });
    let used = 0;
    let quota = MONTHLY_QUOTA;
    if (sb) {
      const { data, error: qErr } = await sb.rpc("org_ai_consume", {
        p_org: ctx.org.id,
        // Tant qu'Anna n'a pas validé l'établissement : quelques scans pour
        // essayer, pas plus. Sinon créer des comptes en série suffirait à
        // faire tourner le modèle aux frais du site.
        p_limit: ctx.org.verified ? MONTHLY_QUOTA : Math.min(MONTHLY_QUOTA, UNVERIFIED_QUOTA),
      });
      if (qErr) {
        // Compteur indisponible : on refuse plutôt que de laisser passer.
        // Un quota qui s'ouvre en cas de panne n'est pas un quota.
        return NextResponse.json({ error: "quota indisponible" }, { status: 503 });
      }
      const row = Array.isArray(data) ? data[0] : data;
      used = Number(row?.used || 0);
      quota = Number(row?.quota || MONTHLY_QUOTA);
      if (!row?.allowed) {
        return NextResponse.json(
          {
            error: "quota_exceeded",
            used,
            quota,
            message: `Automatic scan is limited to ${quota} items per month. Log items manually, or contact us to raise the limit.`,
          },
          { status: 402 }
        );
      }
    }

    const orgId = ctx.org.id;
    const refund = async () => {
      if (!sb) return;
      try {
        await sb.rpc("org_ai_refund", { p_org: orgId });
      } catch {
        /* le remboursement est une faveur, jamais une cause d'échec */
      }
    };

    const scan = await scanFoundItemPhoto(imageUrl);
    if (!scan.ok) {
      await refund(); // un appel raté ne se décompte pas
      return NextResponse.json({ error: scan.error }, { status: scan.status });
    }

    return NextResponse.json({
      title: scan.title,
      description: scan.description,
      public_label: scan.public_label,
      used,
      quota,
    });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
  }
}
