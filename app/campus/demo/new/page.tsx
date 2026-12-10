// app/campus/demo/new/page.tsx — essai réel depuis la démo campus.
// Voir lib/demoTrial.ts pour les garde-fous.
import type { Metadata } from "next";
import PortalNewItem from "@/components/portal/PortalNewItem";

export const metadata: Metadata = {
  title: "Try it — log a found item | Campus Lost & Found",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <PortalNewItem demo="campus" />;
}
