// app/campus/demo/page.tsx — tableau de bord de démonstration du portail
// universitaire, sans compte. Même principe que /lost-property/demo : lecture
// seule de l'établissement fictif « demo-campus-safety » (voir demo-campus.sql),
// écritures simulées dans le navigateur (lib/portalDemo.ts).
//
// Pas de collision avec /campus/<slug> : un segment statique prime toujours,
// et « demo » figure dans RESERVED_SLUGS (lib/orgScope.ts).
import type { Metadata } from "next";
import PortalDashboard from "@/components/portal/PortalDashboard";

export const metadata: Metadata = {
  title: "Demo — Campus Lost & Found",
  // Jamais dans Google : la démo est faite pour un lien qu'on envoie.
  robots: { index: false, follow: false },
};

export default function Page() {
  return <PortalDashboard demo />;
}
