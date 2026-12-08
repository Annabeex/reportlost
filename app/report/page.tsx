// app/report/page.tsx
import ClientReportForm from "@/components/ClientReportForm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Report a Lost Item",
  description:
    "Use this form to submit a lost item report and share key details to help the search process.",

  // Les variantes ?tab=... sont regroupées par la balise canonique ci-dessous :
  // inutile d'ajouter un noindex, qui supprimerait la page des résultats au
  // lieu de dédoublonner ses variantes.

  // ✅ consolide toutes les variantes sur une URL canonique
  alternates: {
    canonical: "https://reportlost.org/report",
  },
};

export default function ReportPage({
  searchParams,
}: {
  searchParams?: { tab?: string; category?: string; city?: string; item?: string };
}) {
  const tabParam = (searchParams?.tab || "").toLowerCase();
  // Le dépôt d'objet trouvé a sa propre page (titre, canonique, contenu).
  if (tabParam === "found") {
    const city = (searchParams?.city || "").trim();
    redirect(city ? `/report-found-item?city=${encodeURIComponent(city)}` : "/report-found-item");
  }
  const initialTab = "lost";

  // Catégorie à pré-remplir (ex: wallet, keys, phone…)
  const initialCategory =
    (searchParams?.category || "").trim().toLowerCase() || undefined;

  return (
    <main className="w-full">
      <section className="mx-auto max-w-4xl px-4 pt-8 pb-10 sm:pt-10 sm:pb-12">
        <h1 className="text-2xl font-bold text-gray-900">Create a lost-item report</h1>
        <p className="mt-2 text-gray-700">
          Add details about the item and where it was last seen. You can review the available search options after submitting your report.
        </p>
      </section>
      <ClientReportForm
        // Pré-remplissage venu de l'amorce des pages villes (?city=…&item=…).
        // L'objet est lu directement dans l'URL par ReportForm.
        defaultCity={(searchParams?.city || "").trim()}
        initialTab={initialTab}
        compact
        initialCategory={initialCategory}
      />
    </main>
  );
}
