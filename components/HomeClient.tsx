'use client';

// components/HomeClient.tsx — page d'accueil (partie navigateur). Les chiffres
// de la bande de confiance sont calculés côté serveur dans app/page.tsx.

import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import categoryList from '@/lib/popularCategories';
import { buildCityPath } from '@/lib/slugify';

// --- IMPORTANT: carte interactive chargée à la demande, pas au-dessus du fold
// Même défaut que le formulaire : sans `loading`, la carte occupe 0 px dans le
// HTML envoyé, puis plusieurs centaines au montage, et le pied de page descend.
// react-simple-maps dessine en 800×600, d'où le ratio 4/3 réservé ici.
const UsaMap = dynamic(() => import('@/components/UsaMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full max-w-5xl mx-auto aspect-[4/3]" aria-hidden="true" />
  ),
});



// helper: slug catégorie
function categoryToSlug(name: string) {
  return String(name)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

// ✅ villes majeures
const majorCities = [
  { name: 'New York', state: 'NY', image: '/images/cities/new-york.jpg' },
  { name: 'Los Angeles', state: 'CA', image: '/images/cities/los-angeles.jpg' },
  { name: 'Chicago', state: 'IL', image: '/images/cities/chicago.jpg' },
  { name: 'Houston', state: 'TX', image: '/images/cities/houston.jpg' },
  { name: 'Phoenix', state: 'AZ', image: '/images/cities/phoenix.jpg' },
  { name: 'Philadelphia', state: 'PA', image: '/images/cities/philadelphia.jpg' },
  { name: 'San Antonio', state: 'TX', image: '/images/cities/san-antonio.jpg' },
  { name: 'San Diego', state: 'CA', image: '/images/cities/san-diego.jpg' },
];

// ---- types pour la liste de rapports ----
type HomeLostItem = {
  id: string;
  slug: string | null;
  title: string | null;
  city: string | null;
  state_id: string | null;
  created_at: string | null;
};

// Formatteur "YYYY-MM-DD" (sans heure)
function toYmd(dateStr?: string | null) {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  } catch {
    return '—';
  }
}

/** Composant qui remplace la carte par une image statique et ne monte la carte
 * interactive que si la zone est visible ET quand le thread est au repos.
 * -> Réduction massive du LCP.
 */
function LazyInteractiveMap() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [shouldMountMap, setShouldMountMap] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let timeoutId: any;

    const mountWhenIdle = () => {
      // @ts-ignore
      const idle = window.requestIdleCallback || ((cb: any) => setTimeout(cb, 300));
      idle(() => setShouldMountMap(true));
    };

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting) {
          mountWhenIdle();
          io.disconnect();
        }
      },
      { rootMargin: '200px' }
    );

    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timeoutId);
    };
  }, []);

  return (
    <div ref={containerRef} className="w-full">
      {!shouldMountMap ? (
        // ✅ Image statique ultra-légère (webp/png) — remplace par ton asset
        <Image
          src="/images/map-usa-static.webp"
          alt="United States map"
          width={800}
          height={500}
          className="rounded-md border"
          priority={false}
          loading="lazy"
          sizes="(max-width: 768px) 100vw, 48vw"
        />
      ) : (
        <UsaMap />
      )}

    </div>
  );
}

export type HomeStats = { total: number | null; last30: number | null };

const fmt = (n: number) => n.toLocaleString('en-US');

export default function HomeClient({ stats }: { stats: HomeStats }) {
  // --- état pour les 10 derniers signalements
  const [recent, setRecent] = useState<HomeLostItem[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(true);

  useEffect(() => {
    const fetchRecent = async () => {
      setLoadingRecent(true);
      try {
        // ⬇️ API serveur => pas de bloqueur LCP (sous le fold)
        const res = await fetch('/api/recent-lost', { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        setRecent(Array.isArray(json.items) ? (json.items as HomeLostItem[]) : []);
      } catch (e) {
        console.warn('fetch recent lost failed', e);
        setRecent([]);
      } finally {
        setLoadingRecent(false);
      }
    };

    fetchRecent();
  }, []);

  return (
    <>
      {/* --- En-tête : la promesse et les deux entrées (perdu / trouvé).
          Aucun prix ici : ils sont présentés une seule fois, plus bas. --- */}
      <section className="w-full bg-gradient-to-b from-blue-50/70 to-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-12 px-6 py-14 md:py-16">
          <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-5">
            <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-blue-700">Lost and found in the United States</p>
            <h1 className="text-[32px] font-bold leading-[1.1] tracking-tight text-gray-900 md:text-[42px]">
              Lost something? Publish a report people can find.
            </h1>
            <p className="text-[17px] leading-relaxed text-gray-700 md:text-[18px]">
              Describe the item, where and when you lost it. Your report is listed on ReportLost.org and can be found on
              the web. Anyone who finds the item writes to a relay address that forwards to you: your own email address
              stays private.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/report" prefetch={false}
                className="rounded-[10px] bg-blue-600 px-6 py-3.5 text-[16px] font-semibold text-white hover:bg-blue-700">
                Report a lost item
              </Link>
              <Link href="/report-found-item" prefetch={false}
                className="rounded-[10px] border border-gray-300 bg-white px-6 py-3.5 text-[16px] font-semibold text-gray-800 hover:border-gray-400">
                I found something
              </Link>
            </div>
            <p className="text-[14.5px] text-gray-600">
              Free to publish.{' '}
              <Link href="/found" prefetch={false} className="text-blue-700 underline">Browse found items</Link>
            </p>
          </div>

          {/* Exemple de fiche, présenté comme tel : ce que le visiteur obtient. */}
          <figure className="flex min-w-0 flex-[1_1_380px] flex-col gap-2">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-[0_12px_32px_rgba(17,24,39,0.10)]">
              <div className="flex items-start gap-4">
                <div aria-hidden className="flex h-20 w-20 flex-none items-center justify-center rounded-xl bg-gray-100 text-[34px]">🎒</div>
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold uppercase tracking-wide text-blue-700">Lost item report</p>
                  <p className="text-[20px] font-bold text-gray-900">Black backpack</p>
                  <p className="text-[14.5px] text-gray-600">Union Station, Chicago, IL · November 28</p>
                </div>
              </div>
              <p className="mt-4 text-[15px] leading-relaxed text-gray-700">
                Laptop sleeve inside, keychain with a small blue tag on the zipper.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                <span className="text-[13.5px] text-gray-500">Email hidden · relay address</span>
                <span aria-hidden className="rounded-lg bg-blue-600 px-4 py-2 text-[14px] font-semibold text-white">I found this item</span>
              </div>
            </div>
            <figcaption className="text-[13px] text-gray-500">Example of a published report. Details are made up.</figcaption>
          </figure>
        </div>
      </section>

      {/* --- Bande de confiance : chiffres réels (app/page.tsx), masqués si indisponibles --- */}
      <section className="w-full border-y border-gray-200 bg-gray-50">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-6 py-6 text-center md:grid-cols-4">
          {stats.total !== null && (
            <div>
              <p className="text-[24px] font-bold text-gray-900">{fmt(stats.total)}</p>
              <p className="text-[13.5px] text-gray-600">lost item reports published</p>
            </div>
          )}
          {stats.last30 !== null && (
            <div>
              <p className="text-[24px] font-bold text-gray-900">{fmt(stats.last30)}</p>
              <p className="text-[13.5px] text-gray-600">in the last 30 days</p>
            </div>
          )}
          <div>
            <p className="pt-1.5 text-[16px] font-semibold text-gray-900">Email kept private</p>
            <p className="text-[13.5px] text-gray-600">finders write to a relay address</p>
          </div>
          <div>
            <p className="pt-1.5 text-[16px] font-semibold text-gray-900">Independent service</p>
            <p className="text-[13.5px] text-gray-600">not a government agency</p>
          </div>
        </div>
      </section>

      {/* --- Fonctionnement --- */}
      <section className="mx-auto w-full max-w-6xl px-6 pt-16">
        <h2 className="text-[26px] font-bold tracking-tight text-gray-900 md:text-[28px]">How it works</h2>
        <ol className="mt-7 grid gap-5 md:grid-cols-3">
          {[
            { t: 'Describe the item', d: 'What it is, where and when you lost it, and a detail only the owner would know. It takes a few minutes.' },
            { t: 'Your report goes online', d: 'It is listed with other reports from your city and can appear in web searches. Your contact details are not shown.' },
            { t: 'A finder contacts you', d: 'Their message reaches you by email. You decide whether to answer and how to arrange the return.' },
          ].map((s, i) => (
            <li key={s.t} className="rounded-2xl border border-gray-200 p-6">
              <span className="text-[13px] font-bold text-blue-700">{i + 1}</span>
              <h3 className="mt-1 text-[18px] font-semibold text-gray-900">{s.t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-gray-700">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* --- Les options payantes : présentées UNE seule fois sur la page --- */}
      <section className="mx-auto w-full max-w-6xl px-6 pt-16">
        <h2 className="text-[26px] font-bold tracking-tight text-gray-900 md:text-[28px]">If you want more help</h2>
        <p className="mt-2 max-w-[700px] text-[16.5px] text-gray-600">
          Publishing a report is free. Two optional services add searching on your behalf. Neither can guarantee that
          the item will be found.
        </p>
        <div className="mt-7 grid gap-5 md:grid-cols-3">
          <div className="flex flex-col gap-3 rounded-2xl border-2 border-blue-600 p-6">
            <p className="text-[15px] font-semibold text-blue-700">Report</p>
            <p className="text-[30px] font-bold leading-none text-gray-900">Free</p>
            <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[15px] text-gray-700">
              <li>Public report, searchable on the web</li>
              <li>Relay email address, yours stays private</li>
            </ul>
          </div>
          <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 p-6">
            <p className="text-[15px] font-semibold text-gray-700">Automatic monitoring</p>
            <p className="text-[30px] font-bold leading-none text-gray-900">$12 <span className="text-[15px] font-normal text-gray-500">one time</span></p>
            <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[15px] text-gray-700">
              <li>Six months of automatic checks of public web listings</li>
              <li>Possible matches reviewed before you are notified</li>
            </ul>
          </div>
          <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 p-6">
            <p className="text-[15px] font-semibold text-gray-700">Team-assisted search</p>
            <p className="text-[30px] font-bold leading-none text-gray-900">$25 <span className="text-[15px] font-normal text-gray-500">one time</span></p>
            <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[15px] text-gray-700">
              <li>Manual research and direct contact with lost and found services</li>
              <li>Report submission and local social sharing</li>
              <li>12 months of monitoring</li>
            </ul>
          </div>
        </div>
        <p className="mt-4 text-[14.5px]">
          <Link href="/lost-item-recovery-assistance-usa" prefetch={false} className="text-blue-700 underline">
            Details of the search services
          </Link>
        </p>
      </section>

      {/* --- Établissements : lien interne vers /institutions --- */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-4 pt-16">
        <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-[#14532d] px-8 py-7 text-white">
          <div className="min-w-0 flex-[1_1_420px]">
            <h2 className="text-[21px] font-bold">Do you run a lost and found office?</h2>
            <p className="mt-1 text-[15px] text-emerald-100">
              Free lost and found software for universities, museums, venues and offices: an inventory, photo scan and
              a public page.
            </p>
          </div>
          <Link href="/institutions" prefetch={false} className="rounded-[10px] bg-white px-5 py-3 font-semibold text-[#14532d] hover:bg-emerald-50">
            ReportLost.org for institutions
          </Link>
        </div>
      </section>

      {/* --- Section villes majeures --- */}
      <section className="bg-white w-full px-8 py-10 mx-auto">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-center text-xl font-bold text-gray-800 mb-6">
            Explore Lost & Found Services in Major U.S. Cities
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6 justify-items-center">
            {majorCities.map((city) => (
              <Link
                key={`${city.name}-${city.state}`}
                href={buildCityPath(city.state, city.name)}
                prefetch={false}
                className="text-center group transition-transform transform hover:scale-105"
              >
                <Image
                  src={city.image}
                  alt={city.name}
                  width={120}
                  height={120}
                  className="rounded-full object-cover mx-auto shadow w-[120px] h-[120px]"
                  loading="lazy"
                  sizes="(max-width: 768px) 120px, 120px"
                />
                <p className="text-sm font-medium mt-2 text-gray-700 group-hover:text-blue-600">
                  {city.name}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* --- Section catégories --- */}
      <section className="bg-gray-50 w-full px-8 py-16 mx-auto">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-center text-xl font-bold text-gray-800 mb-6">
            Most Frequently Lost Items
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6 justify-items-center">
            {categoryList.map((category) => {
              const slug = categoryToSlug(category.name);
              const imgSrc = category.image || `/images/categories/${slug}.jpg`;
              return (
                <Link
                  key={category.name}
                  href={`/lost-and-found/category/${slug}`}
                  prefetch={false}
                  className="text-center group transition-transform hover:scale-105"
                >
                  <Image
                    src={imgSrc}
                    alt={category.name}
                    width={120}
                    height={120}
                    className="rounded-full object-cover mx-auto shadow"
                    loading="lazy"
                    sizes="(max-width: 768px) 120px, 120px"
                  />
                  <p className="text-sm font-medium mt-2 text-gray-700 group-hover:text-blue-600">
                    {category.name}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* --- Encart affiche animal perdu ---------------------------------
          Ce lien était un mot posé au milieu de la barre de navigation, sans
          contexte. Ici il a la place de dire ce qu'il est, et il reste gratuit. */}
      <section className="w-full bg-white px-8 py-10">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50">
          <div className="flex flex-col items-center gap-6 px-7 py-7 sm:flex-row sm:items-center">
            <div
              aria-hidden
              className="flex h-20 w-20 flex-none items-center justify-center rounded-2xl bg-white text-4xl shadow-sm ring-1 ring-amber-200"
            >
              🐾
            </div>
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <h2 className="text-xl font-bold text-amber-900">Lost a pet? Print a poster in 2 minutes.</h2>
              <p className="mt-1.5 text-[15px] leading-relaxed text-amber-900/80">
                Posters on the street are still what brings most pets home. Ours puts your photo,
                your description and a scannable code on one page, so a neighbour can reach you
                without your phone number being on a lamppost. It is free, and nothing is published
                online unless you ask.
              </p>
            </div>
            <Link
              href="/lost-pet-poster"
              className="flex-none rounded-lg bg-amber-600 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-amber-700"
            >
              Make my poster →
            </Link>
          </div>
        </div>
      </section>

      {/* --- 10 derniers signalements (sous le fold) --- */}
      <section className="bg-white w-full px-8 py-16 mx-auto">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-center text-xl font-bold text-gray-800 mb-6">
            Recent lost reports
          </h2>

          {loadingRecent ? (
            <div className="text-center text-gray-500">Loading…</div>
          ) : recent.length === 0 ? (
            <div className="text-center text-gray-500">No reports yet.</div>
          ) : (
            <div className="space-y-4">
              {recent.map((item) => {
                const slug = item.slug || '';
                let city = item.city || '—';
                const state = item.state_id || '';
                const title = item.title || 'Item';
                const dateYmd = toYmd(item.created_at);

                // ✅ Supprime le doublon de l’État si déjà dans le nom de la ville
                const normalizedCity = city.replace(/\s*\(([A-Z]{2})\)\s*/g, '').trim();
                const showState = normalizedCity.toLowerCase().includes(state.toLowerCase())
                  ? ''
                  : ` (${state})`;

                return (
                  <Link
                    key={item.id}
                    href={slug ? `/lost/${slug}` : '#'}
                    prefetch={false}
                    className="block rounded-xl border border-blue-200 bg-blue-50 px-5 py-4 hover:border-blue-300 hover:bg-blue-100 transition"
                  >
                    <div className="text-base md:text-lg font-semibold text-blue-800">
                      {title}{' '}
                      <span className="font-normal text-gray-700">lost in</span>{' '}
                      {normalizedCity}
                      {showState}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      Date of report: {dateYmd}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
      {/* --- Carte : déplacée de l'en-tête vers le bas de page. Elle garde ses
          liens vers les États, utiles à la navigation et au référencement. --- */}
      <section className="w-full bg-white px-8 pb-16 pt-4">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-2 text-center text-xl font-bold text-gray-800">Lost and found by state</h2>
          <p className="mb-6 text-center text-[15px] text-gray-600">
            Select a state, or see the{' '}
            <Link href="/lost-and-found" prefetch={false} className="text-blue-700 underline">list of all states</Link>.
          </p>
          <div className="mx-auto max-w-3xl">
            <LazyInteractiveMap />
          </div>
        </div>
      </section>
    </>
  );
}
