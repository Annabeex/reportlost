// app/institutions/demo/page.tsx — tableau de bord de démonstration générique,
// sans compte. Même principe que /campus/demo et /lost-property/demo : lecture
// seule de l'établissement fictif « demo-organization » (voir demo-organization.sql),
// écritures simulées dans le navigateur (lib/portalDemo.ts).
//
// C'est le lien envoyé à tout établissement hors campus (musée, salle,
// commerce…) : ni l'adresse ni le contenu ne disent « campus », « police » ou
// « musée ». Hors de /campus, le portail est celui des structures (scopeOfPath).
import type { Metadata } from "next";
import PortalDashboard from "@/components/portal/PortalDashboard";

export const metadata: Metadata = {
  title: "Demo — ReportLost for organizations",
  // Jamais dans Google : la démo est faite pour un lien qu'on envoie.
  robots: { index: false, follow: false },
};

export default function Page() {
  return <PortalDashboard demo demoVenue />;
}
