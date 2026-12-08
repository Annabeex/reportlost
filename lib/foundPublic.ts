// lib/foundPublic.ts
// Règles d'affichage PUBLIC des objets trouvés déposés par le public.
//
// Principe : on publie la nature de l'objet, la ville et la date. Jamais la
// photo, jamais la description (elle est souvent pré-remplie par la lecture
// automatique de la photo et peut contenir un nom, un numéro de carte). Le
// propriétaire doit décrire lui-même un détail pour réclamer l'objet : c'est
// ce qui empêche quelqu'un de le réclamer en recopiant l'annonce.
//
// Serveur uniquement (crypto).
import crypto from "crypto";
import slugify from "@/lib/slugify";

export type FoundRow = {
  id: string | number;
  slug?: string | null;
  title?: string | null;
  description?: string | null;
  labels?: string | null;
  objects?: string | null;
  city?: string | null;
  state_id?: string | null;
  date?: string | null;
  created_at?: string | null;
  dropoff_location?: string | null;
};

// Ordre important : le plus spécifique d'abord.
const LABELS: Array<[RegExp, string]> = [
  [/passport/i, "Passport"],
  [/driver'?s? licen[cs]e|\bid card\b|identity card/i, "ID card"],
  [/wallet|billfold|card ?holder/i, "Wallet"],
  [/purse|handbag/i, "Handbag"],
  [/backpack|rucksack/i, "Backpack"],
  [/suitcase|luggage/i, "Suitcase"],
  [/\bkeys?\b|keychain|key ring|car fob/i, "Keys"],
  [/iphone|smartphone|cell ?phone|mobile phone|\bphone\b|android/i, "Phone"],
  [/laptop|macbook/i, "Laptop"],
  [/ipad|tablet/i, "Tablet"],
  [/airpods?|ear ?buds|headphones?|earphones?/i, "Headphones"],
  [/sunglasses/i, "Sunglasses"],
  [/glasses|spectacles|eyewear/i, "Glasses"],
  [/smartwatch|apple watch|wrist ?watch|\bwatch\b/i, "Watch"],
  [/\bring\b/i, "Ring"],
  [/necklace|pendant/i, "Necklace"],
  [/bracelet/i, "Bracelet"],
  [/earring/i, "Earring"],
  [/camera/i, "Camera"],
  [/umbrella/i, "Umbrella"],
  [/jacket|coat|hoodie|sweater|scarf|\bhat\b|\bcap\b|glove/i, "Clothing item"],
  [/\bdog\b|puppy/i, "Dog"],
  [/\bcat\b|kitten/i, "Cat"],
  [/\bbag\b|tote/i, "Bag"],
  [/document|papers|envelope|folder/i, "Documents"],
];

/** Nature de l'objet, en un ou deux mots. Jamais un détail identifiant. */
export function foundItemLabel(r: FoundRow): string {
  // Le titre et les objets détectés d'abord : la description sert de repli
  // pour classer, elle n'est jamais affichée.
  const sources = [r.title, r.objects, r.labels, r.description];
  for (const s of sources) {
    const t = String(s || "");
    if (!t) continue;
    for (const [re, label] of LABELS) if (re.test(t)) return label;
  }
  return "Item";
}

export function cleanCity(city?: string | null): string {
  return String(city || "").replace(/\s*\([A-Z]{2}\)\s*$/i, "").trim();
}

/** « Wallet found in Chicago, IL » — « Item » devient « Found item ». */
export function foundHeadline(r: FoundRow): string {
  const label = foundItemLabel(r);
  const city = cleanCity(r.city);
  const st = String(r.state_id || "").toUpperCase();
  const where = city && st ? ` in ${city}, ${st}` : city ? ` in ${city}` : "";
  return label === "Item" ? `Found item${where}` : `${label} found${where}`;
}

/** Référence courte et stable, affichée et utilisée dans le slug. */
export function foundRef(id: string | number): string {
  return crypto.createHash("md5").update(String(id)).digest("hex").slice(0, 6);
}

export function buildFoundSlug(r: FoundRow): string {
  const label = foundItemLabel(r);
  const city = slugify(cleanCity(r.city));
  const st = slugify(String(r.state_id || ""));
  const parts = [slugify(label === "Item" ? "item" : label), "found", city, st].filter(Boolean);
  return `${parts.join("-")}-${foundRef(r.id)}`;
}

/** Date affichable (date de découverte, sinon date du dépôt). */
export function foundDateLong(r: FoundRow): string {
  const v = r.date || r.created_at;
  if (!v) return "";
  const d = new Date(String(v).length <= 10 ? `${v}T12:00:00Z` : String(v));
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}
