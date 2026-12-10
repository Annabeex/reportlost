// app/institutions/demo/new/page.tsx — essai réel depuis la démo générique :
// le visiteur photographie un objet, le scan remplit la fiche, il l'enregistre.
// Voir lib/demoTrial.ts pour les garde-fous.
import type { Metadata } from "next";
import PortalNewItem from "@/components/portal/PortalNewItem";

export const metadata: Metadata = {
  title: "Try it — log a found item | ReportLost",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <PortalNewItem demo="venue" />;
}
