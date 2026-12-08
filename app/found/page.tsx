// app/found/page.tsx
// Index des objets trouvés déposés par le public, par État.
// Rôle principal : donner un lien interne suivable à CHAQUE page /found/<slug>
// (d'où la liste complète, pas un extrait). Volontairement absent des pages
// villes et du parcours de perte : peu de dépôts par ville ferait croire aux
// propriétaires que rien n'est jamais retrouvé.
import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { stateNameFromAbbr } from "@/lib/utils";
import { cleanCity, foundDateLong, foundItemLabel, type FoundRow } from "@/lib/foundPublic";

export const revalidate = 3600;

export const metadata = {
  title: "Found items reported in the United States | ReportLost",
  description:
    "Items reported found by members of the public, state by state. Each listing hides the photo and description: the owner claims the item by describing it.",
  alternates: { canonical: "https://reportlost.org/found" },
};

async function getAll(): Promise<FoundRow[]> {
  try {
    const sb = getSupabaseAdmin({ fresh: false });
    if (!sb) return [];
    const { data, error } = await sb
      .from("found_items")
      .select("id, slug, title, description, labels, objects, city, state_id, date, created_at")
      .is("org_id", null)
      .not("slug", "is", null)
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error || !data) return [];
    return data as FoundRow[];
  } catch {
    return [];
  }
}

export default async function FoundIndexPage() {
  const rows = await getAll();

  const byState = new Map<string, FoundRow[]>();
  for (const r of rows) {
    const k = String(r.state_id || "").toUpperCase();
    if (!k) continue;
    if (!byState.has(k)) byState.set(k, []);
    byState.get(k)!.push(r);
  }
  const groups = Array.from(byState.entries())
    .map(([code, list]) => ({ code, name: stateNameFromAbbr(code) || code, list }))
    .sort((a, b) => b.list.length - a.list.length || a.name.localeCompare(b.name));

  return (
    <div className="mx-auto max-w-5xl bg-white px-6 py-10">
      <h1 className="mb-4 text-center text-2xl font-bold text-gray-900 md:text-3xl">
        Found items reported on ReportLost
      </h1>
      <p className="mx-auto max-w-2xl text-center leading-relaxed text-gray-700">
        Each item below was reported by the person who found it. The photo and description are not
        published: to claim an item, open its page and describe a detail that only the owner would know.
      </p>

      <div className="mt-6 flex justify-center">
        <Link
          prefetch={false}
          href="/report-found-item"
          className="inline-flex min-h-[44px] items-center rounded-lg bg-[#15803d] px-6 font-semibold text-white hover:bg-[#166534]"
        >
          Report a found item
        </Link>
      </div>

      {groups.length > 0 && (
        <div className="mt-12 space-y-10">
          {groups.map((g) => (
            <section key={g.code}>
              <div className="mb-3 flex items-baseline justify-between gap-4 border-b border-gray-200 pb-2">
                <h2 className="text-lg font-semibold text-gray-900">{g.name}</h2>
                <Link
                  prefetch={false}
                  href={`/lost-and-found/${g.code.toLowerCase()}`}
                  className="flex-none text-[13px] text-blue-700 hover:underline"
                >
                  Lost &amp; found guide for {g.name} →
                </Link>
              </div>
              <ul>
                {g.list.map((r) => {
                  const label = foundItemLabel(r);
                  const where = cleanCity(r.city);
                  return (
                    <li
                      key={String(r.slug)}
                      className="-mx-2 flex items-baseline justify-between gap-4 rounded border-b border-gray-100 px-2 py-2.5 hover:bg-gray-50"
                    >
                      <Link prefetch={false} href={`/found/${r.slug}`} className="text-[15px] font-medium text-blue-800 hover:underline">
                        {label === "Item" ? "Found item" : label}
                        {where ? <span className="font-normal text-gray-500"> — {where}, {g.code}</span> : null}
                      </Link>
                      <span className="flex-none text-xs tabular-nums text-gray-500">{foundDateLong(r)}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      <p className="mx-auto mt-12 max-w-3xl text-center text-sm leading-relaxed text-gray-600">
        Lost something?{" "}
        <Link prefetch={false} href="/report" className="text-blue-700 hover:underline">
          Create a lost-item report
        </Link>{" "}
        or browse the{" "}
        <Link prefetch={false} href="/lost" className="text-blue-700 hover:underline">
          recent lost reports
        </Link>
        .
      </p>
    </div>
  );
}
