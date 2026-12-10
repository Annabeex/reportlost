// app/institutions/page.tsx — « ReportLost for institutions » : la page qui
// présente le portail aux universités, musées, salles et autres lieux.
// C'est le lien des e-mails de prospection.
//
// ⚠️ Chaque affirmation décrit ce que le code fait réellement : quota d'analyses
// (app/api/org/analyze-item, ORG_AI_MONTHLY_QUOTA = 100), équipe de 30
// (app/api/org/members), durées de conservation (app/api/org-maintenance et
// app/privacy/institutions), validation manuelle (app/admin/orgs). Si l'un
// change, cette page change avec lui.
//
// Le lien vers la page de l'établissement est RECOMMANDÉ pour les étudiants,
// jamais exigé en échange de la gratuité (règles anti-spam de Google sur les
// liens obtenus contre un service).
import type { Metadata } from "next";
import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export const revalidate = 3600;

// Titre et description écrits sur la recherche réelle d'un responsable :
// « free lost and found software », pas « lost and found management ».
export const metadata: Metadata = {
  title: "Free lost and found software for institutions",
  description:
    "Free lost and found software for universities, museums, venues and offices in the United States: a found-item inventory, photo scan, claims, and a public page people check before coming to the desk. No card, no contract.",
  alternates: { canonical: "https://reportlost.org/institutions" },
  openGraph: {
    title: "Free lost and found software for institutions | ReportLost",
    description:
      "A found-item inventory with photo scan, claims and a public page. Free for the institution and for the people who check the list.",
    url: "https://reportlost.org/institutions",
    type: "website",
  },
};

const FOUNDING_PLACES = 100;

/** Établissements validés, démos exclues : le compteur du programme fondateur. */
async function foundingTaken(): Promise<number | null> {
  const sb = getSupabaseAdmin({ fresh: false });
  if (!sb) return null;
  const { count, error } = await sb
    .from("organizations")
    .select("id", { count: "exact", head: true })
    .eq("verified", true)
    .not("slug", "like", "demo-%");
  return error ? null : count || 0;
}

const STEPS = [
  {
    t: "Log the item at the desk",
    d: "What it is, the date and the place it was found. Add a photo if you have one: the photo scan suggests a description, which staff edit before saving. Each item gets a reference number.",
  },
  {
    t: "People check your public page",
    d: "It lists a category, the date and the place for each item. The description and the photo stay with your office: they are what you use to check a claim.",
  },
  {
    t: "You check the claim, then hand it over",
    d: "The claimant describes the item in writing. You compare it with your record and contact them. Several people can claim the same item; you see every claim side by side.",
  },
];

const INCLUDED = [
  "Printable posters and cards, Letter or A4, with two QR codes: “Lost something?” and “Found something?”",
  "A hand-in form for finders. They can bring the item to the desk, or keep it and leave an email address that stays private.",
  "Lost item reports sent to your office, compared with your inventory as they arrive.",
  "Reports filed on ReportLost.org in your city can be suggested to your office once it is verified. Staff confirm; ReportLost then writes to the owner.",
  "A team of up to 30 staff, with administrator and staff roles.",
  "Your own holding period, with the deadline shown on each item.",
  "CSV import from your current log, CSV export at any time, and a history for each item.",
  "A message window to the ReportLost team for administrators: questions, bugs, custom integrations.",
];

// Icônes au trait, dessinées ici : pas de bibliothèque d'icônes à charger.
const ICON_PATHS: Record<string, string[]> = {
  systems: ["M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z", "M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6", "M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6", "M3 3l18 18"],
  items: ["M21 8l-9-5-9 5 9 5 9-5z", "M3 8v8l9 5 9-5V8", "M12 13v8"],
  staff: ["M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M16 11l2 2 4-4"],
  promise: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z", "M12 8v4", "M12 16h.01"],
};

const NOT_DONE: { icon: string; t: string; d: string }[] = [
  { icon: "systems", t: "Separate from your other systems", d: "No connection to your ticketing, membership, student or ID card systems. It holds only what people type into its forms." },
  { icon: "items", t: "Items stay with your office", d: "ReportLost does not store, ship or return anything." },
  { icon: "staff", t: "Your staff decide", d: "Matches are suggestions. Ownership is decided by your staff, never by the software." },
  { icon: "promise", t: "No promise of return", d: "The service does not guarantee that an item will be found or returned." },
];

const RETENTION: [string, string][] = [
  ["Photo of an item that has left the office", "30 days after it left"],
  ["Record of an item that has left the office", "12 months after it left"],
  ["Hand-in form the office never confirmed", "6 months"],
  ["Finder's contact, once the office has the item", "90 days"],
  ["Lost item report", "12 months"],
];

const SETUP = [
  { t: "Create the account", d: "Use your work email address. You can log items right away." },
  { t: "Our team reviews it", d: "Usually within 24 hours. Your public page goes live once the account is approved." },
  { t: "Print the posters", d: "Front desk, library, residence halls, entrances. The QR codes lead to your page." },
  { t: "Link your page", d: "Add a link from your current lost and found webpage, so people find the list." },
];

// FAQ : visible sur la page ET reprise en données structurées. Les moteurs et
// les assistants IA lisent ces réponses telles quelles : chacune doit rester
// exacte. La réponse « free » reprend mot pour mot le paragraphe validé par
// Anna dans l'e-mail de prospection.
const FAQ: { q: string; a: string; link?: { href: string; label: string } }[] = [
  {
    q: "Is it really free?",
    a: "For your office and for your visitors, it is. Checking your list, sending a claim or contacting your office costs nothing. ReportLost.org is funded by an optional service for people who ask us to search for them: only that search work and the steps we take on their behalf are paid. There is no advertising on your page, we do not sell any data, and you can export your inventory at any time.",
  },
  {
    q: "Can we bring in the log we keep in a spreadsheet or in another software?",
    a: "Yes. Export it as a CSV file and import it from your account. You match your columns to ours; columns we do not have, such as color or brand, can be kept in each item's description, which only your staff sees. Importing the same file twice does not create duplicates.",
  },
  {
    q: "Do you ship items to their owners?",
    a: "No. Items stay with your office. The owner collects the item at your desk, or your office arranges shipping its own way.",
  },
  {
    q: "Who sees what?",
    a: "The public page shows a category, the date and the place for each item. Descriptions, photos, names, email addresses and phone numbers stay with your staff.",
  },
  {
    q: "Do we need to install anything or connect it to our systems?",
    a: "No. It runs in a web browser, on a computer or a phone, and it is not connected to your other systems.",
  },
  {
    q: "Can we stop using it?",
    a: "Yes, at any time. There is no contract. Export your inventory as a CSV file first if you want to keep it.",
  },
  {
    q: "Where is it available?",
    a: "In the United States.",
  },
  {
    q: "How does it compare with Chargerback, Boomerang and other lost and found software?",
    a: "Some tools charge the institution a subscription. Others are free for the institution and charge the owner for the return shipping. ReportLost.org has no subscription, and the owner pays nothing to us to get an item back; it does not handle shipping.",
    link: { href: "/institutions/compare", label: "See the comparison of lost and found software" },
  },
];

const JSON_LD = [
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "ReportLost.org for institutions",
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "Lost and found software",
    operatingSystem: "Web browser",
    url: "https://reportlost.org/institutions",
    description:
      "Lost and found software for universities, museums, venues and offices in the United States: found-item inventory, photo scan, claims review, a public page of found items, printable QR posters, CSV import and export.",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    areaServed: { "@type": "Country", name: "United States" },
    publisher: { "@type": "Organization", name: "ReportLost.org", url: "https://reportlost.org" },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  },
];

const H2 = "text-[26px] font-bold tracking-tight text-gray-900";

export default async function InstitutionsPage() {
  const taken = await foundingTaken();
  const left = taken === null ? null : Math.max(0, FOUNDING_PLACES - taken);

  return (
    <main className="bg-white text-gray-900">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      {/* En-tête */}
      <section className="border-b border-gray-200 bg-[#f6f8f7]">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-12 px-6 py-16 md:py-20">
          <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-5">
            <h1 className="flex flex-col gap-5">
              <span className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#1f6b3a]">Free lost and found software</span>
              <span className="text-[34px] font-bold leading-[1.12] tracking-tight md:text-[44px]">
                Your found items in one inventory, and a public page where people check before they come to the desk.
              </span>
            </h1>
            <p className="text-[18px] leading-relaxed text-gray-700">
              For universities, colleges, museums and venues in the United States. Your public page goes live after a
              manual review by our team.
            </p>
            {/* Le prix, dès l'en-tête : c'est la première question d'un responsable. */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-[#cfe5d6] bg-white px-5 py-3.5">
              <span className="text-[30px] font-bold leading-none text-[#1f6b3a]">$0</span>
              <span className="min-w-0 flex-1 text-[15px] leading-snug text-gray-700">
                Free to use. No card, no contract. The first {FOUNDING_PLACES} approved institutions keep every future
                paid option at no cost.
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-5">
              <a href="#start" className="rounded-[10px] bg-[#1f6b3a] px-[22px] py-3.5 text-[16px] font-semibold text-white hover:bg-[#14532d]">
                Create your institution account
              </a>
              <span className="text-[15px] text-gray-600">
                Or, with no account:{" "}
                <Link href="/institutions/demo/new" className="font-semibold text-[#1f6b3a] underline">
                  log a real item from a photo
                </Link>
                <br />
                Demos: <Link href="/institutions/demo" className="text-[#1f6b3a] underline">organization</Link> ·{" "}
                <Link href="/campus/demo" className="text-[#1f6b3a] underline">campus</Link>
              </span>
            </div>
          </div>
          <figure className="flex min-w-0 flex-[1_1_480px] flex-col gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/institutions/dashboard-demo.webp" width={2000} height={1094}
              alt="The office inventory of a demo organization: found items with their photos, claims pending, holding deadlines"
              className="h-auto w-full rounded-xl border border-gray-300 shadow-[0_12px_32px_rgba(17,24,39,0.10)]" />
            <figcaption className="text-[13px] text-gray-600">What your office sees. Demo data: every item is made up.</figcaption>
          </figure>
        </div>
      </section>

      {/* Fonctionnement */}
      <section id="how" className="mx-auto max-w-[1120px] px-6 pb-6 pt-16">
        <h2 className={H2}>How it works</h2>
        <p className="mb-9 mt-2 max-w-[680px] text-[16.5px] text-gray-600">
          Three steps, from the desk to the person who lost the item. Your staff decides at each one.
        </p>
        <ol className="grid gap-5 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.t} className="flex flex-col gap-2.5 rounded-2xl border border-gray-200 p-6">
              <span className="text-[13px] font-bold text-[#1f6b3a]">{i + 1}</span>
              <h3 className="text-[18px] font-semibold">{s.t}</h3>
              <p className="text-[15px] leading-relaxed text-gray-700">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Deux outils montrés en vrai : la saisie par photo et l'affiche du bureau */}
      <section className="mx-auto max-w-[1120px] px-6 pb-4 pt-12">
        <div className="grid gap-6 md:grid-cols-5">
          <figure className="flex min-w-0 flex-col gap-4 md:col-span-3">
            <div className="flex h-[300px] items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-[#f6f8f7] p-4 sm:h-[380px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/institutions/photo-scan.webp" width={2168} height={1252} loading="lazy"
                alt="The log screen after a photo scan: item type and detailed description filled in from the photo of a pair of glasses"
                className="max-h-full w-auto max-w-full rounded-lg border border-gray-200 bg-white shadow-sm" />
            </div>
            <figcaption className="flex flex-col gap-1.5">
              <h3 className="text-[18px] font-semibold">Log an item from a photo</h3>
              <p className="text-[15px] leading-relaxed text-gray-700">
                Take a photo at the desk. The scan suggests the item type and a detailed description; staff correct
                anything before saving. 100 scans a month are included.
              </p>
            </figcaption>
          </figure>
          <figure className="flex min-w-0 flex-col gap-4 md:col-span-2">
            <div className="flex h-[300px] items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-[#f6f8f7] p-4 sm:h-[380px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/institutions/desk-poster.webp" width={1520} height={1967} loading="lazy"
                alt="The printable Lost and Found poster of a demo organization, with two QR codes: Lost something? and Found something?"
                className="max-h-full w-auto max-w-full rounded-md border border-gray-200 bg-white shadow-sm" />
            </div>
            <figcaption className="flex flex-col gap-1.5">
              <h3 className="text-[18px] font-semibold">A poster for the desk</h3>
              <p className="text-[15px] leading-relaxed text-gray-700">
                One PDF, Letter or A4: a full-page poster, a half-page poster and four cards to cut out. One QR code
                opens your list of found items, the other the hand-in form.
              </p>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Inclus */}
      <section className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-12 px-6 py-12">
        <figure className="flex min-w-0 flex-[1_1_600px] flex-col gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/institutions/public-page-demo.webp" width={2080} height={1376} loading="lazy"
            alt="The public lost and found page of a demo organization, listing items by category, date and place"
            className="h-auto w-full rounded-xl border border-gray-300" />
          <figcaption className="text-[13px] text-gray-600">
            What the public sees on your page.{" "}
            Open a demo page:{" "}
            <Link href="/lost-property/demo-organization" className="text-[#1f6b3a] underline">organization</Link> or{" "}
            <Link href="/campus/demo-campus-safety" className="text-[#1f6b3a] underline">campus</Link>
          </figcaption>
        </figure>
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-3.5">
          <h2 className={H2}>Included in every account</h2>
          <ul className="flex list-disc flex-col gap-2.5 pl-5 text-[15.5px] leading-relaxed text-gray-700">
            {INCLUDED.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </div>
      </section>

      {/* Ce que le service ne fait pas */}
      <section className="border-y border-gray-200 bg-[#f6f8f7]">
        <div className="mx-auto max-w-[1120px] px-6 py-14">
          <h2 className={H2}>What the service does not do</h2>
          <p className="mb-8 mt-2 max-w-[680px] text-[16.5px] text-gray-600">Stated plainly, so your team knows where the tool stops.</p>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {NOT_DONE.map((x) => (
              <li key={x.t} className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e8f3ec] text-[#1f6b3a]">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
                    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {/* Style en ligne : la règle globale « path { fill; stroke } » de globals.css
                        (carte des États-Unis) repeindrait sinon ces icônes en blanc. */}
                    {ICON_PATHS[x.icon].map((d) => (
                      <path key={d} d={d} style={{ fill: "none", stroke: "currentColor", strokeWidth: 1.8, cursor: "inherit" }} />
                    ))}
                  </svg>
                </span>
                <h3 className="text-[17px] font-semibold text-gray-900">{x.t}</h3>
                <p className="text-[15px] leading-relaxed text-gray-700">{x.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Confidentialité */}
      <section id="privacy" className="mx-auto max-w-[1120px] px-6 pb-6 pt-16">
        <h2 className={H2}>Privacy and retention</h2>
        <p className="mb-6 mt-2 max-w-[720px] text-[15.5px] text-gray-600">
          Names, email addresses and phone numbers are visible only to your staff. These periods are applied automatically every day.
        </p>
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full min-w-[520px] border-collapse text-[15px]">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-4 py-3 font-semibold">Data</th>
                <th className="px-4 py-3 font-semibold">Deleted</th>
              </tr>
            </thead>
            <tbody>
              {RETENTION.map(([a, b]) => (
                <tr key={a} className="border-t border-gray-200">
                  <td className="px-4 py-3">{a}</td>
                  <td className="px-4 py-3">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-[14.5px]">
          <Link href="/privacy/institutions" className="text-[#1f6b3a] underline">Privacy notice for institutions</Link>
        </p>
      </section>

      {/* Prix */}
      <section className="mx-auto max-w-[1120px] px-6 pb-6 pt-14">
        <div className="flex flex-wrap gap-8 rounded-2xl border border-[#cfe3d6] p-8">
          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-2.5">
            <h2 className={H2}>Price</h2>
            <p className="text-[32px] font-bold text-[#1f6b3a]">$0</p>
            <p className="text-[15.5px] leading-relaxed text-gray-700">
              No card and no contract. Everything listed on this page is included, with 100 photo scans a month.
            </p>
          </div>
          <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-2.5">
            <h3 className="text-[18px] font-semibold">Founding institutions</h3>
            <p className="text-[15.5px] leading-relaxed text-gray-700">
              Paid options may be added later, such as more photo scans or several sites under one account. The first{" "}
              {FOUNDING_PLACES} approved institutions keep every one of them at no cost.
            </p>
            {/* Le compteur n'apparaît qu'à partir de 10 vrais établissements validés :
                avant, « 100 places sur 100 » donnerait l'impression d'un programme vide. */}
            {taken !== null && taken >= 10 && left !== null && (
              <p className="text-[14px] text-gray-600">{left} of {FOUNDING_PLACES} places left.</p>
            )}
            <p className="text-[14.5px]">
              <Link href="/institutions/compare" className="text-[#1f6b3a] underline">How this compares with other lost and found software</Link>
            </p>
          </div>
        </div>
      </section>

      {/* Mise en place */}
      <section id="setup" className="mx-auto max-w-[1120px] px-6 pb-6 pt-14">
        <h2 className={`${H2} mb-7`}>Setting up</h2>
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SETUP.map((s, i) => (
            <li key={s.t} className="flex flex-col gap-2">
              <span className="text-[13px] font-bold text-[#1f6b3a]">Step {i + 1}</span>
              <strong className="text-[16.5px]">{s.t}</strong>
              <span className="text-[15px] leading-relaxed text-gray-700">{s.d}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Questions fréquentes */}
      <section id="faq" className="mx-auto max-w-[1120px] px-6 pb-6 pt-14">
        <h2 className={`${H2} mb-6`}>Questions</h2>
        <div className="divide-y divide-gray-200 rounded-2xl border border-gray-200">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16.5px] font-semibold text-gray-900">
                {f.q}
                <span aria-hidden="true" className="text-[20px] font-normal text-[#1f6b3a] transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2.5 max-w-[820px] text-[15.5px] leading-relaxed text-gray-700">
                {f.a}
                {f.link && (
                  <>
                    {" "}
                    <Link href={f.link.href} className="text-[#1f6b3a] underline">{f.link.label}</Link>.
                  </>
                )}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Inscription : deux portails selon le type d'établissement */}
      <section id="start" className="mx-auto max-w-[1120px] px-6 pb-20 pt-14">
        <div className="flex flex-col gap-6 rounded-[18px] bg-[#14532d] px-6 py-10 md:px-9">
          <div className="flex flex-col gap-2">
            <h2 className="text-[28px] font-bold text-white">Create your institution account</h2>
            <p className="text-[16px] text-emerald-100">
              Questions before you start:{" "}
              <a href="mailto:support@reportlost.org" className="text-white underline">support@reportlost.org</a>
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Link href="/campus/login" className="rounded-xl bg-white px-5 py-4 text-[#14532d] hover:bg-emerald-50">
              <span className="block text-[16.5px] font-semibold">University, college or school</span>
              <span className="mt-0.5 block text-[14px] text-gray-600">Campus lost and found</span>
            </Link>
            <Link href="/org/login" className="rounded-xl bg-white px-5 py-4 text-[#14532d] hover:bg-emerald-50">
              <span className="block text-[16.5px] font-semibold">Museum, venue, hotel, transit or other</span>
              <span className="mt-0.5 block text-[14px] text-gray-600">Front desk or property room</span>
            </Link>
          </div>
        </div>
        <p className="mt-5 text-[13.5px] text-gray-600">
          ReportLost.org is an independent service. It is not affiliated with any institution listed on it. Police
          departments can see the <Link href="/lost-property/demo" className="underline">police department demo</Link>.
        </p>
      </section>
    </main>
  );
}
