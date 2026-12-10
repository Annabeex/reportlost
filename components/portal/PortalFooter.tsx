// components/portal/PortalFooter.tsx
//
// Pied de page des écrans des établissements (portails et démos), sur le
// modèle de celui des pages publiques (components/orgPublic/ListPage.tsx) :
// le nom de l'établissement à gauche, une mention discrète de ReportLost à
// droite. Le pied de page de reportlost.org n'a rien à faire ici (voir
// components/SiteChrome.tsx).
import Link from "next/link";

type OrgLike = { id?: string; name?: string | null; city?: string | null; state_id?: string | null } | null | undefined;

export default function PortalFooter({
  org,
  orgs,
  activeId,
  demo = false,
}: {
  org?: OrgLike;
  /** À défaut d'org : la liste du sélecteur et l'établissement actif. */
  orgs?: { id: string; name: string; city?: string | null }[];
  activeId?: string;
  /** En démo, le lien invite à créer sa propre page. */
  demo?: boolean;
}) {
  const o: OrgLike = org || orgs?.find((x) => String(x.id) === String(activeId));
  const lieu = [o?.city, o?.state_id].filter(Boolean).join(", ");
  return (
    <footer className="mt-auto border-t border-gray-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-[12.5px] text-gray-500">
        <p>
          {o?.name ? (
            <>
              Lost and found service of {o.name}
              {lieu ? `, ${lieu}` : ""}.{" "}
            </>
          ) : null}
          <Link href="/privacy/institutions" className="underline hover:text-gray-700">Privacy notice</Link>
        </p>
        <p>
          Powered by ReportLost.org
          {demo ? (
            <>
              {" · "}
              <Link href="/institutions" className="underline hover:text-gray-700">Create a page for your office</Link>
            </>
          ) : null}
        </p>
      </div>
    </footer>
  );
}
