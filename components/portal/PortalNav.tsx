"use client";
// components/portal/PortalNav.tsx
//
// En-tête commune aux deux portails. Le nom de marque et les liens changent
// selon /campus ou /org, mais la disposition reste la même : un agent qui
// gère les deux ne doit pas avoir à réapprendre l'écran.

import type { ReactNode } from "react";
import Link from "next/link";
import OrgSwitcher from "@/components/OrgSwitcher";
import SupportChat from "@/components/portal/SupportChat";
import { usePortal } from "@/lib/portal";

export default function PortalNav({
  current,
  demo = false,
  demoBase,
  pending = 0,
  orgs,
  activeId,
  onChangeOrg,
  crossPortal = 0,
}: {
  current: "review" | "inventory" | "new" | "team" | "import";
  /** Écran de démonstration : les autres écrans exigent un compte, leurs
   *  liens renverraient le visiteur sur la page de connexion. */
  demo?: boolean;
  /** Démo avec essai réel (/institutions/demo, /campus/demo) : l'inventaire et
   *  « Log an item » restent ouverts, vers les écrans de la démo. */
  demoBase?: string;
  pending?: number;
  orgs: { id: string; name: string; type: string; city?: string | null }[];
  activeId: string;
  onChangeOrg: (id: string) => void;
  /** Nombre d'établissements que le compte gère dans l'AUTRE portail. */
  crossPortal?: number;
}) {
  const { base, otherBase, words, other } = usePortal();

  // En démo, seuls l'inventaire et la saisie ont un écran sans compte.
  const demoHref = (key: typeof current) =>
    demoBase ? (key === "inventory" ? demoBase : key === "new" ? `${demoBase}/new` : null) : null;
  const link = (key: typeof current, href: string, label: ReactNode) =>
    current === key ? (
      <span key={key} className="font-bold text-gray-900">{label}</span>
    ) : demo && demoHref(key) ? (
      <Link key={key} href={demoHref(key)!} className="hover:text-gray-900">{label}</Link>
    ) : demo ? (
      <span key={key} title="Available with an account. The demo is read-only." className="cursor-not-allowed text-gray-400">
        {label}
      </span>
    ) : (
      <Link key={key} href={href} className="hover:text-gray-900">{label}</Link>
    );

  return (
    <div className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-4">
        <span className="text-[19px] font-bold tracking-tight">
          ReportLost <span className="font-semibold text-gray-400">{words.brandSuffix}</span>
        </span>
        <nav className="flex flex-wrap gap-x-5 gap-y-1 text-[14.5px] text-gray-600">
          {link("review", `${base}/review`, (
            <>
              To review
              {pending > 0 && (
                <span className="ml-1.5 rounded-full bg-amber-500 px-2 py-0.5 text-[11.5px] font-bold text-white">
                  {pending}
                </span>
              )}
            </>
          ))}
          {link("inventory", `${base}/dashboard`, "Inventory")}
          {link("new", `${base}/items/new`, "Log an item")}
          {link("team", `${base}/team`, "Team")}
        </nav>
        <div className="flex items-center gap-3">
          {/* Fenêtre de discussion avec ReportLost (administrateurs seulement ;
              en démo, rien n'est envoyé). Elle se place en bas à droite. */}
          <SupportChat demo={demo} />
          <OrgSwitcher orgs={orgs} activeId={activeId} onChange={onChangeOrg} />
          {crossPortal > 0 && (
            <Link href={`${otherBase}/dashboard`} className="text-[13px] text-gray-400 underline hover:text-gray-700">
              {other === "campus" ? "Campus portal" : "Organization portal"}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
