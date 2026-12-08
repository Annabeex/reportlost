// app/lost-and-found/category/[category]/page.tsx
export const revalidate = 3600; // ISR 1h : les signalements récents suffisent à l'heure près

import Image from "next/image";
import { notFound } from "next/navigation";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import Link from "next/link";

import phrasesRaw from "@/lib/category-phrases.json";
import { categoryContent } from "@/lib/category-content";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import FaqJsonLd from "@/components/FaqJsonLd";
import { foundItemLabel } from "@/lib/foundPublic";


// ✅ Category specs (Approche A)
import { getCategorySpec } from "@/lib/categories";
import type { CategorySpec } from "@/lib/categories";

type Props = { params: { category: string } };

type Report = {
  id: string;
  title: string;
  category: string; // category slug of the page (for local image)
  city?: string | null;
  state_id?: string | null;
  image?: string | null; // absolute URL if present
  status: "lost" | "found";
  public_id?: string | number | null;
  created_at?: string | null;
  date?: string | null;
  isFake?: boolean; // conservé pour compatibilité, toujours false
  hidePhoto?: boolean; // objets trouvés : photo jamais publiée
  slug?: string | null; // page publique /lost/... (vrais signalements)
};

// ---------- Supabase ----------
function getSupabase(): SupabaseClient {
  // 1) admin (service role) if available
  // fresh:false : lectures cachables, sinon le fetch no-store rendrait la page
  // dynamique et annulerait l'ISR (même piège que sur les pages ville).
  const admin = getSupabaseAdmin({ fresh: false });
  if (admin) return admin as unknown as SupabaseClient;

  // 2) fallback public vars
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) throw new Error("Missing SUPABASE_URL/_ANON_KEY (or NEXT_PUBLIC_*)");
  return createClient(url, key);
}

// ---------- helpers ----------
function slugify(s: string) {
  return String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function formatMonthDayYear(d: Date) {
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

function titleCase(s: string) {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// --- aliases pour les sacs/valises (bag/purse/handbag/backpack/luggage) ---
const BAG_ALIASES = new Set([
  "bag-or-suitcase",
  "bag",
  "purse",
  "handbag",
  "backpack",
  "backpack-or-suitcase",
  "luggage",
  "suitcase",
  "bag-suitcase",
]);

// --- aliases pour electronics ---
const ELECTRONICS_ALIASES = new Set([
  "electronics",
  "electronic-devices",
  "electronic-device",
  "devices",
]);

function normalizeCategory(cat: string) {
  const s = (cat || "").toLowerCase();
  if (BAG_ALIASES.has(s)) return "bag";
  if (ELECTRONICS_ALIASES.has(s)) return "electronics";
  return s;
}

// Local category images
const KNOWN = new Set([
  "pets",
  "glasses",
  "bag",
  "bag-suitcase",
  "keys",
  "jewelry",
  "wallet",
  "electronics",
  "documents",
  "clothes",
  "other",
  "phone",
]);

// 🔧 Slugs alternatifs → image correspondante
const CATEGORY_IMAGE_ALIAS: Record<string, string> = {
  // bag-like
  bag: "bag-suitcase",
  "bag-or-suitcase": "bag-suitcase",
  "backpack-or-suitcase": "bag-suitcase",
  "purse-handbag": "bag-suitcase",
  handbag: "bag-suitcase",
  backpack: "bag-suitcase",
  suitcase: "bag-suitcase",
  luggage: "bag-suitcase",
  // electronics-like
  "electronic-devices": "electronics",
  "electronic-device": "electronics",
  devices: "electronics",
};

function categoryImage(categorySlug: string) {
  const key = CATEGORY_IMAGE_ALIAS[categorySlug] || categorySlug;
  return KNOWN.has(key) ? `/images/categories/${key}.jpg` : "/images/categories/default.jpg";
}

function computeReportImage(r: Report) {
  if (r.hidePhoto) return categoryImage(r.category);
  return r.image && /^https?:\/\//.test(r.image) ? r.image : categoryImage(r.category);
}

const phrases: Record<string, string[]> = phrasesRaw as any;

// ---------- EN-only synonyms ----------
const KEYWORDS: Record<string, string[]> = {
  keys: ["keys", "key", "keychain", "fob", "car key", "house key", "apartment key", "office key"],
  wallet: ["wallet", "cardholder", "card holder", "billfold"],
  // ✅ electronics "general"
  electronics: [
    "tablet",
    "ipad",
    "laptop",
    "macbook",
    "notebook pc",
    "earbuds",
    "airpods",
    "headphones",
    "charger",
    "power bank",
    "smartwatch",
    "apple watch",
    "camera",
    "console",
  ],
  // ✅ phone category (separate)
  phone: ["phone", "iphone", "android", "smartphone", "cell phone", "mobile phone"],
  glasses: ["glasses", "sunglasses", "spectacles", "eyeglasses", "shades", "frame", "goggles", "ray-ban"],
  documents: [
    "passport",
    "id",
    "id card",
    "driver license",
    "license",
    "permit",
    "document",
    "paperwork",
    "papers",
    "envelope",
    "visa",
  ],
  jewelry: ["ring", "bracelet", "necklace", "earring", "earrings", "watch", "pendant", "wedding band", "bague"],
  clothes: [
    "jacket",
    "coat",
    "hoodie",
    "sweater",
    "jumper",
    "scarf",
    "cap",
    "hat",
    "beanie",
    "gloves",
    "raincoat",
    "vest",
    "t-shirt",
    "shirt",
    "jeans",
    "pull",
  ],
  bag: ["bag", "backpack", "rucksack", "suitcase", "carry-on", "handbag", "tote", "duffel", "messenger bag", "purse", "briefcase"],
  pets: ["cat", "dog", "kitten", "puppy", "bird", "parrot", "tortoise", "rabbit", "bunny", "hamster", "ferret"],
  other: ["umbrella", "bottle", "water bottle", "notebook", "book", "sketchbook", "tripod", "speaker", "camera strap", "accessory"],
};

// Build OR filter for PostgREST: title.ilike.%kw%,description.ilike.%kw%
function buildOrFilter(keywords: string[], cols: string[]) {
  const parts: string[] = [];
  for (const kw of keywords) {
    const safe = kw.replace(/[%(),]/g, "");
    for (const c of cols) parts.push(`${c}.ilike.%${safe}%`);
  }
  return parts.join(",");
}

// ---------- DB search (title/description only) ----------
async function searchTable(
  sb: SupabaseClient,
  table: "lost_items" | "found_items",
  keywords: string[],
  limit = 5
) {
  const cols1 = ["title", "description"];
  const or1 = buildOrFilter(keywords, cols1);

  const sel =
    table === "lost_items"
      ? "id,title,city,state_id,object_photo,public_id,date,created_at,slug"
      : "id,title,description,labels,objects,city,state_id,image_url,date,created_at,slug";

  // Sans limite de date : la liste ne peut pas être vide tant que la
  // catégorie compte des signalements. Les dates affichées restent les vraies.

  // Dépôts du public uniquement : l'inventaire d'un établissement (titre
  // détaillé, photo) sert à vérifier les réclamations, il ne sort jamais ici.
  // Les objets trouvés n'apparaissent qu'avec leur page publique /found/<slug>.
  const publicOnly = (query: any) =>
    table === "found_items" ? query.is("org_id", null).not("slug", "is", null) : query;

  let q = publicOnly(sb
    .from(table)
    .select(sel)
    .or(or1)
    .eq("country", "US")) // pages américaines : jamais d'objet canadien
    .order("created_at", { ascending: false })
    .limit(limit);

  let { data, error } = await q;

  // fallback if description doesn't exist
  if (error) {
    const or2 = buildOrFilter(keywords, ["title"]);
    q = publicOnly(sb
      .from(table)
      .select(sel)
      .or(or2)
      .eq("country", "US"))
      .order("created_at", { ascending: false })
      .limit(limit);
    ({ data, error } = await q);
  }

  if (error) return [];

  return (data ?? []).map((r: any) => {
    const base = {
      id: String(r.id),
      title: r.title || (table === "lost_items" ? "Lost item" : "Found item"),
      city: r.city ?? null,
      state_id: r.state_id ?? null,
      created_at: r.created_at ?? null,
      date: r.date ?? null,
      public_id: r.public_id ?? null,
      isFake: false,
    };
    return table === "lost_items"
      ? { ...base, image: r.object_photo || null, status: "lost" as const, slug: r.slug || null }
      // La photo d'un objet trouvé n'est jamais publiée : elle sert à vérifier
      // les réclamations. On garde l'info « a une photo » pour le filtre animaux.
      : {
          ...base,
          // Titre d'un trouvé = nature de l'objet seulement (le titre brut peut
          // reprendre le début de la description, jamais publiée).
          title: foundItemLabel(r) === "Item" ? "Found item" : foundItemLabel(r),
          image: r.image_url || null,
          hidePhoto: true,
          status: "found" as const,
          slug: r.slug || null,
        };
  });
}

// Total réel de signalements de la catégorie (pertes + trouvés publiés).
async function countTable(sb: SupabaseClient, table: "lost_items" | "found_items", keywords: string[]) {
  try {
    let q: any = sb
      .from(table)
      .select("id", { count: "exact", head: true })
      .or(buildOrFilter(keywords, ["title", "description"]))
      .eq("country", "US"); // même règle que la liste : jamais d'objet canadien
    if (table === "found_items") q = q.is("org_id", null).not("slug", "is", null);
    const { count, error } = await q;
    return error ? 0 : count || 0;
  } catch {
    return 0;
  }
}

// --------- Extra filtres “pets” ----------
const ANIMAL_RE = /\b(cat|dog|kitten|puppy|bird|parrot|tortoise|rabbit|bunny|hamster|ferret)s?\b/i;
const NON_PET_RE =
  /\b(battery|jumper|cables?|charger|terminal|ids?|passport|wallet|phone|laptop|computer|tool|equipment|generator|power\s*bank|brand|caterpillar)\b/i;

function isPetReportLike(r: Report): boolean {
  if (!r.image) return false;
  const text = (r.title || "").toLowerCase();
  if (/\bCAT\b/.test(r.title || "")) return false;
  if (NON_PET_RE.test(text)) return false;
  return ANIMAL_RE.test(text);
}

async function fetchReportsByKeyword(
  categorySlug: string
): Promise<{ lost: Report[]; found: Report[]; total: number }> {
  const sb = getSupabase();

  const base = normalizeCategory(categorySlug);
  const kws = KEYWORDS[base] ?? [base];

  const [lostRaw, foundRaw, lostCount, foundCount] = await Promise.all([
    searchTable(sb, "lost_items", kws, LIST_SIZE),
    searchTable(sb, "found_items", kws, LIST_SIZE),
    countTable(sb, "lost_items", kws),
    countTable(sb, "found_items", kws),
  ]);

  let lost: Report[] = (lostRaw as any[]).map((r) => ({ ...r, category: categorySlug }));
  let found: Report[] = (foundRaw as any[]).map((r) => ({ ...r, category: categorySlug }));

  if (categorySlug === "pets") {
    lost = lost.filter(isPetReportLike);
    found = found.filter(isPetReportLike);
  }

  return { lost, found, total: lostCount + foundCount };
}

const LIST_SIZE = 10;

// ---------- SEO ----------
export async function generateMetadata({ params }: Props) {
  const raw = decodeURIComponent(params.category);
  const categorySlug = slugify(raw);

  const spec = getCategorySpec(categorySlug);
  const displayTitle = spec?.title ?? `Lost & Found: ${titleCase(categorySlug)}`;

  const description =
    spec?.intro?.length
      ? spec.intro.join(" ")
      : `View recent lost and found reports for ${categorySlug}. You can also create a free public listing or choose optional team-assisted search.`;

  return {
    title: displayTitle,
    description,
    alternates: { canonical: `https://reportlost.org/lost-and-found/category/${categorySlug}` },
  };
}

// ---------- Page ----------
export default async function CategoryPage({ params }: Props) {
  const raw = decodeURIComponent(params.category || "");
  const categorySlug = slugify(raw);
  if (!categorySlug) return notFound();

  const spec: CategorySpec | null = getCategorySpec(categorySlug);

  const phrasePool = (phrases as any)[categorySlug] ?? [];
  const phrase = phrasePool.length ? phrasePool[Math.floor(Math.random() * phrasePool.length)] : "";
  const staticPhrase = categoryContent[categorySlug] ?? "";

  // Signalements réels uniquement, pertes et trouvés mélangés, du plus récent
  // au plus ancien. Aucun remplissage.
  const { lost, found, total } = await fetchReportsByKeyword(categorySlug);
  const latest = [...lost, ...found]
    .sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")))
    .slice(0, LIST_SIZE);

  const displayName = spec?.label ?? titleCase(categorySlug);
  const h1 = spec?.title ?? `Lost & Found: ${displayName}`;
  const ctaLabel = spec?.ctaLabel ?? `Report a Lost ${displayName}`;

  return (
    <section className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3 text-center">{h1}</h1>

      {/* Intro: prefer category spec, fallback to existing phrase/content */}
      {spec?.intro?.length ? (
        <div className="text-center text-gray-700 mb-8 max-w-2xl mx-auto space-y-3">
          {spec.intro.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>
      ) : (
        <>
          {phrase && <p className="text-center text-gray-700 mb-2 max-w-2xl mx-auto italic">{phrase}</p>}
          {staticPhrase && <p className="text-center text-gray-700 mb-8 max-w-2xl mx-auto">{staticPhrase}</p>}
        </>
      )}

      {/* Related internal link (ex: electronic-devices → phone) */}
      {spec?.relatedLinks?.length ? (
        <div className="max-w-3xl mx-auto mb-8 bg-white border border-gray-200 rounded-xl p-5">
          {spec.relatedLinks.map((l, i) => (
            <p key={`${l.href}-${i}`} className="text-sm text-gray-700">
              {l.note ? `${l.note} ` : null}
              <Link href={l.href} className="text-blue-600 hover:underline font-medium">
                {l.label}
              </Link>
              .
            </p>
          ))}
        </div>
      ) : null}

      {/* CTA */}
      <div className="flex justify-center mb-10">
        <Link
          prefetch={false}
          href={`https://reportlost.org/report?tab=lost&category=${encodeURIComponent(categorySlug)}`}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-md font-semibold transition"
          aria-label={ctaLabel}
        >
          {ctaLabel}
        </Link>
      </div>

      {/* Why report */}
      {spec?.whyReport?.length ? (
        <div className="max-w-3xl mx-auto mb-10 bg-white border border-gray-200 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Why report a lost {displayName.toLowerCase()}?</h2>
          <ul className="list-disc pl-5 space-y-2 text-gray-700">
            {spec.whyReport.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Derniers signalements réels (pertes + trouvés) */}
      {latest.length > 0 && (
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Latest {displayName.toLowerCase()} reports</h2>
            {total > latest.length && (
              <p className="text-sm text-gray-600">
                The {latest.length} most recent of {total.toLocaleString("en-US")} filed on ReportLost
              </p>
            )}
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {latest.map((r) => <ReportCard key={`${r.status}-${r.id}`} report={r} />)}
          </div>
        </div>
      )}

      {/* How to describe */}
      {spec?.howToDescribe?.length ? (
        <div className="max-w-3xl mx-auto mt-12 bg-white border border-gray-200 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">How to describe a lost {displayName.toLowerCase()}</h2>
          <ul className="list-disc pl-5 space-y-2 text-gray-700">
            {spec.howToDescribe.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>

          <div className="flex justify-center mt-6">
            <Link
              prefetch={false}
              href={`https://reportlost.org/report?tab=lost&category=${encodeURIComponent(categorySlug)}`}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-md font-semibold transition"
              aria-label={ctaLabel}
            >
              {ctaLabel}
            </Link>
          </div>
        </div>
      ) : null}

      {/* FAQ */}
 {spec?.faq?.length ? (
  <>
    {/* ✅ JSON-LD FAQ schema uniquement pour wallet + phone */}
    {["wallet", "phone"].includes(categorySlug) ? (
      <FaqJsonLd faq={spec.faq.slice(0, 3)} />
    ) : null}

    <div className="max-w-3xl mx-auto mt-12 bg-white border border-gray-200 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">FAQ</h2>
      <div className="space-y-4">
        {spec.faq.map((it, i) => (
          <div key={i}>
            <h3 className="font-semibold text-gray-900">{it.q}</h3>
            <p className="text-gray-700 mt-1">{it.a}</p>
          </div>
        ))}
      </div>
    </div>
  </>
) : null}

    </section>
  );
}

// ---------- Card ----------
function formatLocation(city?: string | null, state?: string | null) {
  const cleanCity = (city || "").replace(/\s*\(([A-Z]{2})\)\s*$/i, "").trim();
  if (cleanCity && state) return `${cleanCity}, ${state}`;
  return cleanCity || "—";
}

function formatLossDate(report: Report) {
  const d = (report.date && new Date(report.date)) || (report.created_at && new Date(report.created_at)) || null;
  return d ? formatMonthDayYear(d) : "—";
}

function ReportCard({ report }: { report: Report }) {
  const imgSrc = computeReportImage(report);
  const location = formatLocation(report.city, report.state_id);
  const when = formatLossDate(report);

  const cardInner = (
    <div className="flex gap-4 p-4 bg-white rounded-xl shadow-sm border border-gray-200 group-hover:shadow-md transition">
      <div className="relative w-24 h-24 shrink-0 rounded-lg overflow-hidden bg-gray-100">
        <Image src={imgSrc} alt={report.title} fill className="object-cover" />
      </div>
      <div className="flex-1">
        <h3 className="font-semibold text-gray-900 leading-snug">{report.title}</h3>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-gray-600">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${
              report.status === "found" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
            }`}
          >
            {report.status === "found" ? "Found" : "Lost"}
          </span>

          {location !== "—" && (
            <span className="inline-flex items-center gap-1 text-gray-500">
              <span aria-hidden>📍</span>
              {location}
            </span>
          )}

          {when !== "—" && <span className="basis-full" aria-hidden></span>}

          {when !== "—" && (
            <span className="inline-flex items-center gap-1 text-gray-500">
              <span aria-hidden>🗓️</span>
              {when}
            </span>
          )}
        </div>
      </div>
    </div>
  );

  // TROUVÉS : page publique /found/<slug>, où le propriétaire décrit l'objet.
  // (Avant : un mailto vers une adresse fixe, identique pour tous les objets.)
  if (report.status === "found" && report.slug) {
    return (
      <Link prefetch={false} href={`/found/${report.slug}`} className="block group" title="View found item">
        {cardInner}
      </Link>
    );
  }
  if (!report.isFake && report.slug) {
    return (
      <Link href={`/lost/${report.slug}`} className="block group" title="View report">
        {cardInner}
      </Link>
    );
  }
  return <div className="group">{cardInner}</div>;
}
