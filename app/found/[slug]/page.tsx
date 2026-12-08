// app/found/[slug]/page.tsx
// Page publique d'un objet trouvé déposé par le public.
//
// Ce qui est publié : la nature de l'objet, la ville, la date, et l'endroit où
// le trouveur dit l'avoir déposé. Ce qui ne l'est jamais : la photo et la
// description, qui servent à vérifier les réclamations (voir lib/foundPublic).
//
// Deux publics, dans cet ordre :
// 1) le propriétaire → « Is this yours? » (seul appel à l'action en haut) ;
// 2) quelqu'un qui a perdu AUTRE chose dans la ville, arrivé par Google →
//    l'amorce du formulaire de perte, plus bas (rattrapage).
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { redactPublic } from "@/lib/redactPublic";
import { holdingRule } from "@/lib/legalHolding";
import { stateNameFromAbbr } from "@/lib/utils";
import { buildCityPath } from "@/lib/slugify";
import {
  cleanCity,
  foundDateLong,
  foundHeadline,
  foundItemLabel,
  foundRef,
  type FoundRow,
} from "@/lib/foundPublic";
import FoundClaimForm from "@/components/FoundClaimForm";
import LostStarterCard from "@/components/LostStarterCard";

export const runtime = "nodejs";
export const revalidate = 3600;

const BASE = "https://reportlost.org";
const COLS = "id, slug, title, description, labels, objects, city, state_id, date, created_at, dropoff_location";

/** Autres objets trouvés de la même ville : affichés seulement s'il y en a au moins 2. */
const MIN_OTHERS = 2;

type PageProps = { params: { slug: string } };

async function getItem(slug: string): Promise<FoundRow | null> {
  const sb = getSupabaseAdmin({ fresh: false });
  if (!sb) return null;
  const { data, error } = await sb
    .from("found_items")
    .select(COLS)
    .eq("slug", slug)
    .is("org_id", null)
    .maybeSingle();
  if (error || !data) return null;
  return data as FoundRow;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const item = await getItem(decodeURIComponent(params.slug));
  if (!item) return { title: "Found item | ReportLost", robots: { index: false, follow: true } };

  const headline = foundHeadline(item);
  const when = foundDateLong(item);
  const city = cleanCity(item.city);
  const hasPlace = !!(city && item.state_id);
  const description = `${headline}${when ? ` on ${when}` : ""}. The owner can claim it by describing a detail that is not shown in the listing.`;
  const url = `${BASE}/found/${item.slug}`;

  return {
    title: `${headline} | ReportLost`,
    description,
    alternates: { canonical: url },
    // Sans ville ni État, la page n'a rien d'unique à indexer.
    robots: hasPlace ? undefined : { index: false, follow: true },
    openGraph: { title: headline, description, url, type: "article" },
  };
}

export default async function FoundItemPage({ params }: PageProps) {
  const item = await getItem(decodeURIComponent(params.slug));
  if (!item || !item.slug) notFound();

  const sb = getSupabaseAdmin({ fresh: false });
  const headline = foundHeadline(item);
  const label = foundItemLabel(item);
  const when = foundDateLong(item);
  const city = cleanCity(item.city);
  const stateId = String(item.state_id || "").toUpperCase();
  const stateName = stateNameFromAbbr(stateId);
  const ref = foundRef(item.id).toUpperCase();
  const dropoff = redactPublic(item.dropoff_location);

  const legal = stateId ? holdingRule(stateId) : null;
  const cityPath = city && stateId ? buildCityPath(stateId, city) : null;
  const statePath = stateName ? `/lost-and-found/${stateId.toLowerCase()}` : null;

  // Autres objets trouvés dans la même ville
  let others: FoundRow[] = [];
  if (sb && city && stateId) {
    try {
      const { data } = await sb
        .from("found_items")
        .select(COLS)
        .is("org_id", null)
        .not("slug", "is", null)
        .neq("slug", item.slug)
        .eq("state_id", stateId)
        .ilike("city", `${city}%`)
        .order("created_at", { ascending: false })
        .limit(5);
      others = (data || []) as FoundRow[];
    } catch {
      others = [];
    }
  }

  return (
    <main className="w-full bg-gray-50">
      <div className="mx-auto max-w-3xl px-4 pb-12 pt-6 sm:pt-8">
        <nav aria-label="Breadcrumb" className="text-xs leading-relaxed text-gray-500">
          <Link prefetch={false} href="/lost-and-found" className="hover:underline">Lost &amp; Found</Link>
          {statePath && (
            <>
              {" › "}
              <Link prefetch={false} href={statePath} className="hover:underline">{stateName}</Link>
            </>
          )}
          {cityPath && (
            <>
              {" › "}
              <Link prefetch={false} href={cityPath} className="hover:underline">{city}</Link>
            </>
          )}
          {" › "}
          <Link prefetch={false} href="/found" className="hover:underline">Found items</Link>
        </nav>

        <header className="mt-3">
          <span className="inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
            Found
          </span>
          <h1 className="mt-2 text-2xl font-bold leading-tight text-blue-900 sm:text-3xl">{headline}</h1>
          <p className="mt-2 text-sm text-gray-600">
            {when ? `Found ${when} · ` : ""}Ref. F-{ref}
          </p>
        </header>

        <section className="mt-5 overflow-hidden rounded-xl bg-white shadow-sm">
          <div className="flex h-40 flex-col items-center justify-center gap-2 bg-gray-200 px-6 text-center text-gray-600">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            <span className="text-sm">Photo withheld. The owner describes the item to claim it.</span>
          </div>
          <dl className="grid grid-cols-[120px_minmax(0,1fr)] gap-y-2.5 px-4 py-4 text-[15px]">
            <dt className="text-gray-500">Item</dt>
            <dd>{label === "Item" ? "Not specified" : label}</dd>
            {city && (
              <>
                <dt className="text-gray-500">City</dt>
                <dd>{city}{stateId ? `, ${stateId}` : ""}</dd>
              </>
            )}
            {when && (
              <>
                <dt className="text-gray-500">Date found</dt>
                <dd>{when}</dd>
              </>
            )}
            {dropoff && (
              <>
                <dt className="text-gray-500">Item is now</dt>
                <dd>{dropoff}</dd>
              </>
            )}
            <dt className="text-gray-500">Withheld</dt>
            <dd>Photo and description, to check claims</dd>
          </dl>
        </section>

        <section className="mt-5 rounded-xl bg-white px-4 py-5 shadow-sm sm:px-6">
          <h2 className="text-xl font-semibold text-gray-900">Is this yours?</h2>
          <p className="mb-4 mt-1.5 text-[15px] leading-relaxed text-gray-700">
            Describe something only the owner would know. The finder compares it with the item.
          </p>
          <FoundClaimForm slug={item.slug} />
        </section>

        {(legal || cityPath || statePath) && (
          <section className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Lost &amp; found in {city ? `${city}, ` : ""}{stateName || stateId}
            </div>
            <div className="px-4 py-4">
              {legal && (
                <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
                  <p className="text-sm leading-relaxed text-amber-900">
                    <span className="font-semibold">In {stateName || stateId}, </span>
                    {legal.note}
                    {legal.citation ? <span className="text-amber-700"> {legal.citation}</span> : null}
                  </p>
                </div>
              )}
              <div className="flex flex-col gap-2">
                {cityPath && (
                  <Link prefetch={false} href={cityPath} className="text-[15px] font-medium text-blue-800 hover:underline">
                    Lost &amp; found desks and contacts in {city}
                  </Link>
                )}
                {statePath && (
                  <Link prefetch={false} href={statePath} className="text-[15px] font-medium text-blue-800 hover:underline">
                    The full {stateName} lost &amp; found guide
                  </Link>
                )}
              </div>
            </div>
          </section>
        )}

        {others.length >= MIN_OTHERS && (
          <section className="mt-5 rounded-xl bg-white px-4 py-5 shadow-sm sm:px-6">
            <h2 className="text-lg font-semibold text-blue-900">Other items found in {city}</h2>
            <ul className="mt-3 divide-y divide-gray-200 border-t border-gray-200">
              {others.map((o) => (
                <li key={String(o.slug)} className="flex items-baseline justify-between gap-4 py-2.5">
                  <Link prefetch={false} href={`/found/${o.slug}`} className="text-[15px] font-medium text-blue-800 hover:underline">
                    {foundItemLabel(o) === "Item" ? "Found item" : foundItemLabel(o)}
                  </Link>
                  <span className="shrink-0 text-xs tabular-nums text-gray-500">{foundDateLong(o)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-6">
          <LostStarterCard
            city={city || undefined}
            heading={`Not yours? Lost something in ${city || "your area"}?`}
            showHint={false}
          />
        </div>
      </div>
    </main>
  );
}
