// app/most-commonly-lost-items/page.tsx
// Étude « What People Lose Most » : 1 886 signalements américains (juil. 2025 – déc. 2026).
// Chiffres calculés à partir de lost_items (country = 'US'), doublons retirés, classement par mots-clés
// sur le titre. Données publiées : public/research/reportlost-lost-item-reports-2025-2026.csv
import type { Metadata } from "next";

const PAGE_URL = "https://reportlost.org/most-commonly-lost-items";
const CSV_PATH = "/research/reportlost-lost-item-reports-2025-2026.csv";
const CHART_PATH = "/research/most-commonly-lost-items.svg";
const DOI = "10.5281/zenodo.24981532";
const DOI_URL = `https://doi.org/${DOI}`;

export const metadata: Metadata = {
  title: "What People Lose Most: 1,886 Lost-Item Reports, Analyzed | ReportLost",
  description:
    "Wallets account for 31% of the 1,886 U.S. lost-item reports filed on ReportLost.org between July 2025 and December 2026. What people lose, where, and when, with the method and the data.",
  alternates: { canonical: PAGE_URL },
};

const items: [string, string, number, string][] = [
  ["1", "Wallets", 582, "30.9%"],
  ["2", "Keys and key fobs", 255, "13.5%"],
  ["3", "Bags and luggage", 196, "10.4%"],
  ["4", "Jewelry and watches", 185, "9.8%"],
  ["5", "Phones", 127, "6.7%"],
  ["6", "Other electronics", 126, "6.7%"],
  ["7", "IDs, cards and documents", 90, "4.8%"],
  ["8", "Glasses and sunglasses", 80, "4.2%"],
  ["9", "Clothing and accessories", 65, "3.4%"],
  ["10", "Toys and children's items", 25, "1.3%"],
  ["11", "Sports and outdoor gear", 19, "1.0%"],
  ["12", "Pets", 17, "0.9%"],
  ["13", "Medical items (hearing aids, dentures, medication)", 16, "0.8%"],
  ["14", "Cash", 7, "0.4%"],
  ["—", "Other or unclassified", 96, "5.1%"],
];

const places: [string, number, string][] = [
  ["Street or sidewalk", 253, "28.8%"],
  ["Downtown / city center", 123, "14.0%"],
  ["Parking lot or garage", 109, "12.4%"],
  ["On public or private transport", 87, "9.9%"],
  ["Park", 67, "7.6%"],
  ["Shopping mall", 60, "6.8%"],
  ["Bar", 45, "5.1%"],
  ["Beach", 27, "3.1%"],
  ["Restaurant", 22, "2.5%"],
  ["Gas station", 18, "2.1%"],
  ["Other listed places (cafes, airports, stores, bus stops, stations, trails, gyms, theaters, campuses)", 66, "7.5%"],
];

const weekdays: [string, number, string][] = [
  ["Saturday", 407, "22.8%"],
  ["Friday", 305, "17.0%"],
  ["Monday", 237, "13.2%"],
  ["Sunday", 230, "12.9%"],
  ["Thursday", 217, "12.1%"],
  ["Tuesday", 199, "11.1%"],
  ["Wednesday", 194, "10.8%"],
];

const states: [string, number, string, string, string][] = [
  ["California", 274, "Wallets (29%)", "Keys (15%)", "Jewelry and watches (9%)"],
  ["Florida", 174, "Wallets (25%)", "Phones (11%)", "Keys (11%)"],
  ["New York", 101, "Wallets (29%)", "Bags and luggage (13%)", "Keys (12%)"],
  ["Texas", 90, "Wallets (48%)", "Keys (11%)", "Jewelry and watches (10%)"],
  ["Pennsylvania", 75, "Wallets (35%)", "Keys (17%)", "Other electronics (12%)"],
  ["South Carolina", 73, "Wallets (25%)", "Jewelry and watches (22%)", "Glasses and sunglasses (14%)"],
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Dataset",
  name: "ReportLost.org U.S. lost-item reports, July 2025 to December 2026",
  description:
    "Anonymized record-level data on 1,886 lost-item reports filed on ReportLost.org for losses in the United States: month of report, state, item category, place type, transport mode, time of day and day of the week.",
  url: PAGE_URL,
  identifier: DOI_URL,
  sameAs: "https://zenodo.org/records/24981532",
  license: "https://creativecommons.org/licenses/by/4.0/",
  creator: { "@type": "Organization", name: "ReportLost", url: "https://reportlost.org" },
  temporalCoverage: "2025-07-21/2026-12-08",
  spatialCoverage: "United States",
  distribution: [
    {
      "@type": "DataDownload",
      encodingFormat: "text/csv",
      contentUrl: `https://reportlost.org${CSV_PATH}`,
    },
  ],
};

const th = "border-b border-gray-300 px-3 py-2 text-left font-semibold";
const td = "border-b border-gray-200 px-3 py-2";
const tdNum = "border-b border-gray-200 px-3 py-2 text-right tabular-nums";

export default function MostCommonlyLostItemsPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-12 text-gray-800">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <h1 className="text-3xl font-bold mb-4">
        What People Lose Most: 1,886 Lost-Item Reports, Analyzed
      </h1>
      <p className="text-sm text-gray-500 mb-8">
        ReportLost study &middot; Data as of December 8, 2026
      </p>

      <p className="text-lg mb-8">
        Wallets are the item people report losing most often: 582 of 1,886 reports (31%) filed on
        ReportLost.org between July 2025 and December 2026 were for a wallet. We analyzed every U.S.
        report, from all 50 states, to see what goes missing, where, and when.
      </p>

      <h2 className="text-xl font-semibold mb-4">Key findings</h2>
      <ul className="list-disc pl-5 mb-8 space-y-2">
        <li>
          <strong>Nearly 1 in 3 reports is a lost wallet.</strong> Wallets come first by a wide
          margin, ahead of keys (14%), bags (10%) and jewelry (10%).
        </li>
        <li>
          <strong>Four kinds of items make up almost two thirds of all reports.</strong> Wallets,
          keys, bags and jewelry together account for 65% of reports.
        </li>
        <li>
          <strong>More than half of lost jewelry is a ring.</strong> Rings appear in 99 of 185
          jewelry reports, and 32 jewelry reports mention a wedding or engagement ring.
        </li>
        <li>
          <strong>Saturday is the worst day.</strong> Saturday accounts for 23% of losses with a
          known date, about twice as many as a Tuesday or a Wednesday.
        </li>
        <li>
          <strong>People act fast.</strong> More than half of reports (56%) are filed within 2 days
          of the loss, and 79% within a week.
        </li>
      </ul>

      <figure className="mb-10">
        <img
          src={CHART_PATH}
          width={1200}
          height={700}
          alt="Bar chart: wallets 30.9%, keys and key fobs 13.5%, bags and luggage 10.4%, jewelry and watches 9.8%, phones 6.7%, other electronics 6.7%, IDs, cards and documents 4.8%, glasses and sunglasses 4.2%, clothing and accessories 3.4%, toys and children's items 1.3%."
          className="w-full h-auto rounded-lg border border-gray-200"
          loading="lazy"
        />
      </figure>

      <h2 className="text-xl font-semibold mb-4">The most commonly lost items</h2>
      <p className="mb-4">
        Each report is counted once, under the first item named in its title. Reports that name
        several items (61 of them, such as &ldquo;phone and wallet with ID&rdquo;) are counted under
        the first one.
      </p>
      <div className="overflow-x-auto mb-4">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr>
              <th className={th}>Rank</th>
              <th className={th}>Item</th>
              <th className={`${th} text-right`}>Reports</th>
              <th className={`${th} text-right`}>Share of all reports</th>
            </tr>
          </thead>
          <tbody>
            {items.map(([rank, name, n, share]) => (
              <tr key={name}>
                <td className={td}>{rank}</td>
                <td className={td}>{name}</td>
                <td className={tdNum}>{n.toLocaleString("en-US")}</td>
                <td className={tdNum}>{share}</td>
              </tr>
            ))}
            <tr>
              <td className={td}></td>
              <td className={`${td} font-semibold`}>Total</td>
              <td className={`${tdNum} font-semibold`}>1,886</td>
              <td className={`${tdNum} font-semibold`}>100%</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mb-10 text-sm text-gray-600">
        The small number of pet reports should not be read as a measure of how often pets go
        missing: this study covers reports filed through ReportLost&apos;s lost-item form.
      </p>

      <h2 className="text-xl font-semibold mb-4">Inside the top categories</h2>
      <ul className="list-disc pl-5 mb-10 space-y-2">
        <li>
          <strong>Jewelry means rings.</strong> Rings appear in 99 of the 185 jewelry reports
          (54%). Thirty-two jewelry reports mention a wedding or engagement ring.
        </li>
        <li>
          <strong>One lost key in four is a car key.</strong> At least 64 of the 255 key reports
          (25%) mention a car, a key fob or a vehicle brand.
        </li>
        <li>
          <strong>Purses lead the bags.</strong> Purses and handbags make up 93 of the 196 bag
          reports (47%), backpacks 50 (26%) and luggage 15 (8%).
        </li>
        <li>
          <strong>Cameras outnumber earbuds.</strong> Among electronics other than phones, cameras
          appear in 55 of 126 reports (44%), laptops and tablets in 33, and earbuds or headphones
          in 18.
        </li>
      </ul>

      <h2 className="text-xl font-semibold mb-4">Where things get lost</h2>
      <p className="mb-4">
        Most losses happen in ordinary public places, not in transit: the street, downtown areas
        and parking lots account for 55% of reports with a known place. This section covers the 877
        reports where the person picked one of the listed place types; the others chose
        &ldquo;Other&rdquo; or left the question blank.
      </p>
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr>
              <th className={th}>Place</th>
              <th className={`${th} text-right`}>Reports</th>
              <th className={`${th} text-right`}>Share</th>
            </tr>
          </thead>
          <tbody>
            {places.map(([name, n, share]) => (
              <tr key={name}>
                <td className={td}>{name}</td>
                <td className={tdNum}>{n}</td>
                <td className={tdNum}>{share}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mb-3">What goes missing depends on the place:</p>
      <ul className="list-disc pl-5 mb-4 space-y-2">
        <li>
          <strong>Parking lots:</strong> half of the reports (53 of 109) are wallets.
        </li>
        <li>
          <strong>Bars:</strong> wallets lead (16 of 45), followed by keys (9).
        </li>
        <li>
          <strong>Beaches:</strong> sunglasses and glasses come first (10 of 27), ahead of jewelry
          (5) and phones (4).
        </li>
        <li>
          <strong>Gas stations:</strong> 15 of the 18 reports are wallets. The number is small, but
          the pattern is clear.
        </li>
      </ul>
      <p className="mb-10">
        On public transport and rideshares, buses come first (32 reports), ahead of Uber and Lyft
        rides (21) and subways (11).
      </p>

      <h2 className="text-xl font-semibold mb-4">When things get lost</h2>
      <p className="mb-4">Losses peak at the weekend and in the second half of the day.</p>
      <div className="overflow-x-auto mb-2">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr>
              <th className={th}>Day of the loss</th>
              <th className={`${th} text-right`}>Reports</th>
              <th className={`${th} text-right`}>Share</th>
            </tr>
          </thead>
          <tbody>
            {weekdays.map(([name, n, share]) => (
              <tr key={name}>
                <td className={td}>{name}</td>
                <td className={tdNum}>{n}</td>
                <td className={tdNum}>{share}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mb-4 text-sm text-gray-600">
        Based on the 1,789 reports filed within 60 days of the loss date given by the person.
      </p>
      <ul className="list-disc pl-5 mb-10 space-y-2">
        <li>
          <strong>Afternoon and evening:</strong> 52% of losses with a known time happen between 2
          PM and 10 PM. Only 7% happen between 6 AM and 10 AM.
        </li>
        <li>
          <strong>Late night:</strong> 20% happen between 10 PM and 6 AM. At night, wallets make up
          37% of reports and bags 17%.
        </li>
        <li>
          <strong>Speed of reporting:</strong> the median report is filed 2 days after the loss;
          56% are filed within 2 days and 79% within a week.
        </li>
      </ul>

      <h2 className="text-xl font-semibold mb-4">State snapshot</h2>
      <p className="mb-4">
        Wallets are the most reported item in each of the six states with the most reports. The
        number of reports per state reflects where ReportLost is used, not how careless people are
        in that state.
      </p>
      <div className="overflow-x-auto mb-2">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr>
              <th className={th}>State</th>
              <th className={`${th} text-right`}>Reports</th>
              <th className={th}>Most reported item</th>
              <th className={th}>Second</th>
              <th className={th}>Third</th>
            </tr>
          </thead>
          <tbody>
            {states.map(([name, n, a, b, c]) => (
              <tr key={name}>
                <td className={td}>{name}</td>
                <td className={tdNum}>{n}</td>
                <td className={td}>{a}</td>
                <td className={td}>{b}</td>
                <td className={td}>{c}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mb-10 text-sm text-gray-600">
        With fewer than 100 reports in most states, these shares are indicative only.
      </p>

      <h2 className="text-xl font-semibold mb-4">How to avoid becoming a statistic</h2>
      <ul className="list-disc pl-5 mb-10 space-y-2">
        <li>
          <strong>Do a pocket check at the riskiest moments.</strong> Leaving a bar, a restaurant
          or a gas station, and getting into the car in a parking lot: these are the places where
          wallets go missing most.
        </li>
        <li>
          <strong>Leave rings at home for the beach and the gym.</strong> Rings are the most
          reported piece of jewelry, and at the beach, glasses and jewelry are the items reported
          most.
        </li>
        <li>
          <strong>Keep a spare car key or fob.</strong> One lost key in four in our reports is a
          car key.
        </li>
        <li>
          <strong>Start with the place itself.</strong> Most people report a loss within 2 days.
          Contact the place where you think you lost the item, then check the lost and found
          services listed in your city guide, for example{" "}
          <a href="/lost-and-found/ca/los-angeles" className="text-blue-600 hover:underline">
            Lost and found in Los Angeles
          </a>
          .
        </li>
        <li>
          <strong>For a lost pet, use posters.</strong> ReportLost&apos;s{" "}
          <a href="/lost-pet-poster" className="text-blue-600 hover:underline">
            free lost pet poster maker
          </a>{" "}
          creates a print-ready poster with a photo, a description and a QR code.
        </li>
      </ul>

      <h2 className="text-xl font-semibold mb-4">Methodology and limitations</h2>
      <ul className="list-disc pl-5 mb-10 space-y-2">
        <li>
          <strong>Source.</strong> All lost-item reports filed on ReportLost.org for a loss in the
          United States between July 21, 2025 and December 8, 2026: 1,912 reports from all 50
          states.
        </li>
        <li>
          <strong>Duplicates.</strong> Reports with the same item name, city and loss date were
          counted once (26 removed), leaving 1,886 reports.
        </li>
        <li>
          <strong>Item categories.</strong> Each report was classified from the item name typed by
          the person, using keyword rules (for example &ldquo;wallet&rdquo;,
          &ldquo;billfold&rdquo; or &ldquo;card holder&rdquo; for wallets). When a title names
          several items, the first one decides the category. Titles matching no rule (96, or 5%)
          are counted as &ldquo;Other or unclassified&rdquo;.
        </li>
        <li>
          <strong>Places, times and days.</strong> Place types come from the 877 reports where a
          listed place was selected, times of day from the 1,415 reports with a time slot, and
          days of the week from the 1,789 reports filed within 60 days of the loss.
        </li>
        <li>
          <strong>Growth of the site.</strong> 73% of the reports were filed after July 1, 2026, as
          ReportLost grew. For that reason, this study does not compare months or seasons.
        </li>
        <li>
          <strong>Who is counted.</strong> These are people who chose to report a loss on
          ReportLost.org, not a random sample of Americans. Items that people do not bother to
          report, or report elsewhere, are under-represented.
        </li>
        <li>
          <strong>Privacy.</strong> No names, contact details, addresses or free-text descriptions
          were used or published. Only aggregated figures and the anonymized file below are
          published.
        </li>
      </ul>

      <h2 className="text-xl font-semibold mb-4">Using this data</h2>
      <p className="mb-4">
        Journalists, researchers and bloggers are welcome to use these figures and tables, with
        credit to ReportLost.org and a link to this page. The anonymized data (one row per report:
        month, state, item category, place type, transport mode, time of day and day of the week)
        is available under the{" "}
        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          className="text-blue-600 hover:underline"
          rel="license"
        >
          CC BY 4.0 license
        </a>
        :{" "}
        <a href={CSV_PATH} className="text-blue-600 hover:underline" download>
          download the data (CSV)
        </a>
        . The same data is archived on Zenodo with a permanent identifier:{" "}
        <a href={DOI_URL} className="text-blue-600 hover:underline">
          doi:{DOI}
        </a>
        .
      </p>
      <p className="mb-4">
        For questions about the study or an interview, contact Anais Bouriaud, Founder of
        ReportLost.org, at{" "}
        <a href="mailto:support@reportlost.org" className="text-blue-600 hover:underline">
          support@reportlost.org
        </a>
        .
      </p>
    </main>
  );
}
