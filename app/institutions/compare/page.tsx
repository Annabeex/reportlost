// app/institutions/compare/page.tsx — comparatif des logiciels d'objets
// trouvés, pour un responsable qui cherche « Chargerback alternative » ou
// « free lost and found software », et pour les assistants IA qui répondent
// à ces questions.
//
// ⚠️ Règles de ce comparatif (publicité comparative, droit américain) :
//   - uniquement des faits publics, chacun relié à sa source ci-dessous ;
//   - aucune appréciation sur les concurrents, aucune donnée inventée : ce que
//     les sources ne disent pas est écrit « Not stated in the sources checked » ;
//   - nos propres limites sont écrites aussi clairement que celles des autres ;
//   - CHECKED_ON est mis à jour à chaque vérification des sources.
import type { Metadata } from "next";
import Link from "next/link";

const CHECKED_ON = "December 10, 2026";
const CHECKED_ISO = "2026-12-10";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Lost and found software compared: Chargerback, Boomerang, Crowdfind and free options",
  description:
    "Who pays, what it costs and who handles shipping, for the main lost and found software used in the United States: Chargerback, Boomerang, iLost, Crowdfind, ReclaimHub, it'sFOUND and ReportLost.org.",
  alternates: { canonical: "https://reportlost.org/institutions/compare" },
};

type Src = { label: string; href: string };
type Row = {
  name: string;
  ours?: boolean;
  institution: string;
  owner: string;
  shipping: string;
  forWhom: string;
  src: Src[];
};

const NS = "Not stated in the sources checked";

const S = {
  cbFree: { label: "Chargerback", href: "https://chargerback.com/" },
  cbG2: { label: "G2, Chargerback compared", href: "https://www.g2.com/compare/chargerback-vs-lost-and-found-software-have-it-back" },
  cbCust: { label: "Capterra, Chargerback", href: "https://www.capterra.co.uk/software/173213/chargerback" },
  cbHow: { label: "Chargerback, How it works", href: "https://www.chargerback.com/how-it-works.asp" },
  cbSupport: { label: "Chargerback, Support", href: "https://www.chargerback.com/support.asp" },
  boModel: { label: "Dealroom, Boomerang", href: "https://app.dealroom.co/companies/boomerang_business_productivity_software_" },
  boUser: { label: "Travel Weekly", href: "https://www.travelweekly.com/Travel-News/Airline-News/Discovering-tech-solutions-airport-lost-and-founds" },
  boCust: { label: "CB Insights, Boomerang", href: "https://www.cbinsights.com/compare/boomerang-6-vs-lost-and-found-software" },
  boPrice: { label: "G2, Boomerang pricing", href: "https://www.g2.com/products/boomerang-returns-ltd-boomerang/pricing" },
  ilShip: { label: "iLost support, shipping", href: "https://support.ilost.co/en/articles/341080-how-can-i-have-the-found-item-shipped-to-the-owner" },
  ilReturn: { label: "iLost support, return options", href: "https://support.ilost.co/en/articles/341052-what-is-the-process-for-retrieving-my-found-property" },
  cfPrice: { label: "Software Advice, Crowdfind", href: "https://www.softwareadvice.co.uk/software/325430/crowdfind" },
  rhPrice: { label: "Capterra, ReclaimHub", href: "https://www.capterra.ca/software/173214/reclaimhub" },
  rhCust: { label: "SoftwareReview, ReclaimHub", href: "https://softwarereview.com/s/reclaimhub" },
  ifPrice: { label: "Software Advice, it'sFOUND", href: "https://www.softwareadvice.com/lost-and-found/itsfound-profile/" },
  hibPrice: { label: "G2, Lost and Found Software (Have it Back)", href: "https://www.g2.com/products/lost-and-found-software-have-it-back/pricing" },
};

const ROWS: Row[] = [
  {
    name: "ReportLost.org",
    ours: true,
    institution: "Free. No card, no contract.",
    owner: "Nothing to check the list, send a claim or contact the office.",
    shipping: "Not offered. The owner collects the item at the desk, or the office ships it its own way.",
    forWhom: "Universities, museums, venues and offices in the United States that keep a paper log or a spreadsheet today.",
    src: [{ label: "ReportLost.org for institutions", href: "/institutions" }],
  },
  {
    name: "Chargerback",
    institution: "Free for the business when items are shipped through Chargerback.",
    owner: "Pays a fee and the return shipping by card when the item is sent back.",
    shipping: "Built in: the business prints the shipping label.",
    forWhom: "Hotels, resorts, airlines, airports, ski resorts, amusement parks, stadiums and public transportation.",
    src: [S.cbFree, S.cbG2, S.cbHow, S.cbSupport, S.cbCust],
  },
  {
    name: "Boomerang",
    institution: "Monthly subscription. Price not published.",
    owner: "No cost except shipping, depending on the venue's policy.",
    shipping: "Built in.",
    forWhom: "Airports, stadiums, concert venues, theme parks, hotels and gyms.",
    src: [S.boModel, S.boPrice, S.boUser, S.boCust],
  },
  {
    name: "iLost for Business",
    institution: NS,
    owner: "Pays the shipping fee when the item is shipped; pickup appointments are also possible.",
    shipping: "Built in, if the organization offers it.",
    forWhom: NS,
    src: [S.ilShip, S.ilReturn],
  },
  {
    name: "Crowdfind",
    institution: "Price on request.",
    owner: NS,
    shipping: NS,
    forWhom: "Airports, educational institutions and venues.",
    src: [S.cfPrice],
  },
  {
    name: "ReclaimHub",
    institution: "$18 a month or $180 a year, plus $5 a month per additional user.",
    owner: NS,
    shipping: NS,
    forWhom: "Hotels, universities and corporate offices.",
    src: [S.rhPrice, S.rhCust],
  },
  {
    name: "it'sFOUND",
    institution: "From $79 a month per venue.",
    owner: NS,
    shipping: NS,
    forWhom: NS,
    src: [S.ifPrice],
  },
  {
    name: "Lost and Found Software (Have it Back)",
    institution: "Free up to 1,500 new entries a year.",
    owner: NS,
    shipping: NS,
    forWhom: NS,
    src: [S.hibPrice],
  },
];

const FITS: { t: string; d: string }[] = [
  {
    t: "You want shipping handled and paid online by the owner",
    d: "Chargerback, Boomerang and iLost include a return shipping step. ReportLost.org does not.",
  },
  {
    t: "You run an airport or a large venue with a high volume of items",
    d: "Boomerang and Chargerback describe this kind of client. Ask each of them for a quote and for the fees paid by the owner.",
  },
  {
    t: "You keep a paper log, a spreadsheet or an email inbox today",
    d: "ReportLost.org gives you a free inventory, a public page people check before they come to the desk, and a claim form. You can import your spreadsheet as a CSV file.",
  },
];

const LIMITS = [
  "No shipping or payment step: items are collected at your desk.",
  "No connection to other systems (ticketing, student ID cards, property management).",
  "100 photo scans a month per account.",
  "Available in the United States only.",
  "The institution portal opened in 2026: there are no published reviews yet.",
];

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Lost and found software compared",
  dateModified: CHECKED_ISO,
  author: { "@type": "Organization", name: "ReportLost.org", url: "https://reportlost.org" },
  publisher: { "@type": "Organization", name: "ReportLost.org", url: "https://reportlost.org" },
  mainEntityOfPage: "https://reportlost.org/institutions/compare",
};

const H2 = "text-[26px] font-bold tracking-tight text-gray-900";

function SrcLinks({ src }: { src: Src[] }) {
  return (
    <span className="text-[12.5px] text-gray-500">
      {src.map((s, i) => (
        <span key={s.href}>
          {i > 0 && " · "}
          {s.href.startsWith("/") ? (
            <Link href={s.href} className="underline">{s.label}</Link>
          ) : (
            <a href={s.href} rel="nofollow noopener" target="_blank" className="underline">{s.label}</a>
          )}
        </span>
      ))}
    </span>
  );
}

export default function ComparePage() {
  return (
    <main className="bg-white text-gray-900">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />

      <section className="border-b border-gray-200 bg-[#f6f8f7]">
        <div className="mx-auto max-w-[1120px] px-6 py-14">
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#1f6b3a]">
            <Link href="/institutions" className="hover:underline">Free lost and found software</Link>
          </p>
          <h1 className="mt-4 max-w-[860px] text-[34px] font-bold leading-[1.15] tracking-tight md:text-[40px]">
            Lost and found software compared: who pays, what it costs, who handles shipping
          </h1>
          <p className="mt-4 max-w-[760px] text-[17px] leading-relaxed text-gray-700">
            The main tools used by lost and found offices in the United States, from their public pages and software
            directories. Checked on {CHECKED_ON}. Prices and terms change: confirm them with each company.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1120px] px-6 pt-12">
        <h2 className={H2}>At a glance</h2>
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full min-w-[920px] border-collapse text-left text-[14.5px]">
            <thead>
              <tr className="bg-gray-50 align-bottom">
                <th className="w-[15%] px-4 py-3 font-semibold">Tool</th>
                <th className="w-[19%] px-4 py-3 font-semibold">Cost for the institution</th>
                <th className="w-[22%] px-4 py-3 font-semibold">Cost for the owner of the item</th>
                <th className="w-[18%] px-4 py-3 font-semibold">Return shipping</th>
                <th className="w-[26%] px-4 py-3 font-semibold">Clients described</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.name} className={`border-t border-gray-200 align-top ${r.ours ? "bg-[#f3f9f5]" : ""}`}>
                  <th scope="row" className="px-4 py-3.5 font-semibold">
                    {r.name}
                    {r.ours && <span className="mt-0.5 block text-[12.5px] font-normal text-[#1f6b3a]">This site</span>}
                  </th>
                  {[r.institution, r.owner, r.shipping].map((v, i) => (
                    <td key={i} className={`px-4 py-3.5 ${v === NS ? "text-gray-400" : "text-gray-800"}`}>{v}</td>
                  ))}
                  <td className="px-4 py-3.5">
                    <span className={r.forWhom === NS ? "text-gray-400" : "text-gray-800"}>{r.forWhom}</span>
                    <span className="mt-1.5 block"><SrcLinks src={r.src} /></span>
                  </td>
                </tr>
              ))}
              <tr className="border-t border-gray-200 align-top">
                <th scope="row" className="px-4 py-3.5 font-semibold">No software</th>
                <td className="px-4 py-3.5 text-gray-800">Staff time.</td>
                <td className="px-4 py-3.5 text-gray-800">Usually nothing, apart from shipping if the office offers it.</td>
                <td className="px-4 py-3.5 text-gray-800">Arranged case by case.</td>
                <td className="px-4 py-3.5 text-gray-800">Many offices: a paper log, a spreadsheet, a phone line and an email inbox.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="mx-auto max-w-[1120px] px-6 pt-14">
        <h2 className={H2}>Which kind of tool fits your office</h2>
        <ul className="mt-6 grid gap-5 md:grid-cols-3">
          {FITS.map((f) => (
            <li key={f.t} className="flex flex-col gap-2 rounded-2xl border border-gray-200 p-6">
              <h3 className="text-[17px] font-semibold">{f.t}</h3>
              <p className="text-[15px] leading-relaxed text-gray-700">{f.d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-[1120px] px-6 pt-14">
        <div className="flex flex-wrap gap-10 rounded-2xl border border-gray-200 bg-[#f6f8f7] p-8">
          <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-3">
            <h2 className={H2}>What ReportLost.org includes</h2>
            <ul className="flex list-disc flex-col gap-2 pl-5 text-[15.5px] leading-relaxed text-gray-700">
              <li>A found-item inventory with reference numbers, storage location and holding deadlines.</li>
              <li>Logging from a photo: the scan suggests the item type and a description, staff correct it.</li>
              <li>A public page listing a category, the date and the place of each item, with a claim form.</li>
              <li>Claims reviewed by your staff, side by side when several people claim the same item.</li>
              <li>Printable posters with QR codes, CSV import and export, a team of up to 30 staff.</li>
            </ul>
          </div>
          <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-3">
            <h2 className={H2}>What it does not do</h2>
            <ul className="flex list-disc flex-col gap-2 pl-5 text-[15.5px] leading-relaxed text-gray-700">
              {LIMITS.map((x) => <li key={x}>{x}</li>)}
            </ul>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <Link href="/institutions" className="rounded-[10px] bg-[#1f6b3a] px-[22px] py-3.5 text-[16px] font-semibold text-white hover:bg-[#14532d]">
            See ReportLost.org for institutions
          </Link>
          <Link href="/institutions/demo/new" className="text-[15px] font-semibold text-[#1f6b3a] underline">
            Try it with a real item, no account needed
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-[1120px] px-6 pb-20 pt-14">
        <h2 className="text-[18px] font-semibold">How this comparison was made</h2>
        <p className="mt-2 max-w-[820px] text-[14.5px] leading-relaxed text-gray-600">
          Each entry comes from the company&apos;s own pages or from software directories (G2, Capterra, Software
          Advice), linked under each tool, checked on {CHECKED_ON}. Where those sources say nothing, the table says so.
          To correct an entry, contact{" "}
          <a href="mailto:support@reportlost.org" className="underline">support@reportlost.org</a>.
        </p>
        <p className="mt-3 max-w-[820px] text-[13.5px] text-gray-500">
          Chargerback, Boomerang, iLost, Crowdfind, ReclaimHub, it&apos;sFOUND and Have it Back are trademarks of their
          respective owners. ReportLost.org is not affiliated with these companies.
        </p>
      </section>
    </main>
  );
}
