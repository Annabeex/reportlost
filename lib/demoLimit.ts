// lib/demoLimit.ts
//
// Page de démonstration (/o/demo-…) : un prospect peut essayer les formulaires
// publics, dans la limite de DEMO_MAX_PER_EMAIL dépôts par adresse e-mail, tous
// formulaires confondus (déclaration de perte, objet trouvé, réclamation).
// Les données de la démo sont lisibles sans connexion (/api/org/demo) : la
// route de démo masque donc les noms, e-mails et téléphones (maskDemo*).

export const DEMO_MAX_PER_EMAIL = 3;

export const DEMO_LIMIT_MESSAGE =
  "This demonstration page accepts up to 3 test submissions per email address.";

export function isDemoSlug(slug: string): boolean {
  return String(slug || "").toLowerCase().startsWith("demo-");
}

/** Valeur exacte pour ILIKE : \ % _ échappés. null si l'adresse contient « * »
 *  (joker PostgREST) : on refuse plutôt que de compter de travers. */
function exactLike(v: string): string | null {
  if (v.includes("*")) return null;
  return v.replace(/[\\%_]/g, (m) => "\\" + m);
}

/** true si cette adresse a déjà fait DEMO_MAX_PER_EMAIL dépôts sur la démo. */
export async function demoQuotaReached(sb: any, slug: string, email: string): Promise<boolean> {
  const e = exactLike(String(email || "").trim().toLowerCase());
  if (!e) return true;
  const { data: org } = await sb.from("organizations").select("id").eq("slug", slug).maybeSingle();
  if (!org) return false; // l'appelant répondra « not found »
  const [lost, intakes, claims] = await Promise.all([
    sb.from("org_lost_reports").select("id", { count: "exact", head: true }).eq("org_id", org.id).ilike("email", e),
    sb.from("org_intakes").select("id", { count: "exact", head: true }).eq("org_id", org.id).ilike("finder_email", e),
    sb
      .from("org_item_events")
      .select("id", { count: "exact", head: true })
      .eq("org_id", org.id)
      .eq("type", "claim_received")
      .ilike("actor_email", e),
  ]);
  const total = (lost.count || 0) + (intakes.count || 0) + (claims.count || 0);
  return total >= DEMO_MAX_PER_EMAIL;
}

/* ---------- Masquage pour la lecture publique de la démo ---------- */

export function maskDemoEmail(v: unknown): string | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const at = s.indexOf("@");
  if (at < 1) return "•••";
  return `${s[0]}•••${s.slice(at)}`;
}

export function maskDemoName(v: unknown): string | null {
  const s = String(v ?? "").trim();
  return s ? `${s[0].toUpperCase()}.` : null;
}

/** Journal d'un objet. Ligne « Claimant: Nom <e-mail> · téléphone » écrite par
 *  /api/o/claim : nom réduit à l'initiale, téléphone masqué. Les e-mails sont
 *  masqués partout. Les dates et numéros de rayon des notes restent lisibles. */
export function maskDemoText(v: unknown): string | null {
  if (v == null) return null;
  return String(v)
    .replace(/^(Claimant: )([^<\n]+?)( <[^>\n]*>)( · [^\n]+)?$/m, (_m, a, n, e, ph) =>
      `${a}${maskDemoName(n)}${e}${ph ? " · •••" : ""}`
    )
    .replace(/[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+/g, (m) => maskDemoEmail(m) || "•••");
}
