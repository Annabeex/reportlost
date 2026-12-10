// lib/orgScan.ts — lecture d'une photo d'objet trouvé par le modèle de vision.
// Partagé par la saisie du portail (/api/org/analyze-item) et par l'essai de la
// démo (/api/org/demo/scan). Le plafond de coût est géré par l'appelant.

export const SCAN_MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-4-5";

export const SCAN_SYSTEM = `You help a front desk agent log a found item from a photo. Reply ONLY with valid JSON:
{"title":"...","description":"...","public_label":"..."}

Rules:
- title: short and specific, like a person would say it, e.g. "Black leather wallet", "Blue JanSport backpack", "iPhone with red case". Max 8 words.
- description: 1-2 factual sentences for internal records: exact type, brand if visible, material, color, distinctive features (scratches, stickers, contents visible). This stays private and is used to verify ownership claims.
- public_label: GENERIC, 1-2 words only, e.g. "Wallet", "Phone", "Backpack", "Ring". Never include brand, color or details: the public must not be able to fake a claim from it.
- US English. If the photo shows no identifiable object, use {"title":"","description":"","public_label":""}.`;

export type ScanResult =
  | { ok: true; title: string; description: string; public_label: string }
  | { ok: false; status: number; error: string };

/** Envoie la photo (lien signé de courte durée) au modèle et renvoie la fiche suggérée. */
export async function scanFoundItemPhoto(imageUrl: string): Promise<ScanResult> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { ok: false, status: 500, error: "IA non configurée" };
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: SCAN_MODEL,
      max_tokens: 300,
      system: SCAN_SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: "Log this found item." },
            { type: "image", source: { type: "url", url: imageUrl } },
          ],
        },
      ],
    }),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    return { ok: false, status: 502, error: `IA: ${res.status} ${t.slice(0, 120)}` };
  }
  const data = await res.json();
  const txt = (data?.content || []).filter((c: any) => c?.type === "text").map((c: any) => c.text).join("");
  const m = txt.match(/\{[\s\S]*?\}/);
  if (!m) return { ok: false, status: 502, error: "réponse IA illisible" };
  let j: any;
  try {
    j = JSON.parse(m[0]);
  } catch {
    return { ok: false, status: 502, error: "réponse IA illisible" };
  }
  return {
    ok: true,
    title: String(j.title || "").slice(0, 120),
    description: String(j.description || "").slice(0, 600),
    public_label: String(j.public_label || "").slice(0, 60),
  };
}
