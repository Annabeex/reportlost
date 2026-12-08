// app/report-found-item/page.tsx
// Dépôt d'un objet trouvé. Remplace /report?tab=found, qui portait le titre et
// la balise canonique du formulaire de PERTE : pour Google, cette page
// n'existait pas, et la personne qui a trouvé un objet lisait « Create a
// lost-item report ».
import type { Metadata } from "next";
import Link from "next/link";
import FoundItemsForm from "@/components/FoundItemsForm";

export const metadata: Metadata = {
  title: "Report a Found Item | ReportLost",
  description:
    "Found a wallet, keys, a phone or a bag? Describe the item, where and when you found it. The listing is free and hides the photo, so only the real owner can claim it.",
  alternates: { canonical: "https://reportlost.org/report-found-item" },
};

export default function ReportFoundItemPage({
  searchParams,
}: {
  searchParams?: { city?: string };
}) {
  return (
    <main className="w-full">
      <section className="mx-auto max-w-4xl px-4 pb-6 pt-8 sm:pt-10">
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Report a found item</h1>
        <p className="mt-2 text-gray-700">
          Describe what you found, where and when. Publishing a found item is free.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-gray-600">
          The listing shows the type of item, the city and the date. The photo and description stay
          hidden, so the owner has to describe the item to claim it.
        </p>
      </section>

      <section className="mx-auto max-w-4xl px-1 sm:px-4">
        <FoundItemsForm defaultCity={(searchParams?.city || "").trim()} />
      </section>

      <section className="mx-auto mt-8 max-w-4xl px-4">
        <div className="rounded-xl border border-blue-100 bg-blue-50 px-5 py-5">
          <h2 className="text-lg font-semibold text-blue-900">What happens next</h2>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[15px] leading-relaxed text-gray-800">
            <li>Your listing gets its own public page.</li>
            <li>Someone who thinks the item is theirs describes it on that page.</li>
            <li>
              If you left an email, their description reaches you and you decide whether to reply.
              Your address is not shown to them unless you do.
            </li>
          </ol>
        </div>
      </section>

      <section className="mx-auto mb-12 mt-8 max-w-4xl px-4 text-[15px] text-gray-700">
        <p>
          <Link prefetch={false} href="/found" className="text-blue-700 hover:underline">
            Browse found items
          </Link>{" "}
          ·{" "}
          Lost something yourself?{" "}
          <Link prefetch={false} href="/report" className="text-blue-700 hover:underline">
            Create a lost-item report
          </Link>
        </p>
      </section>
    </main>
  );
}
