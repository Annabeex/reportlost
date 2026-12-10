"use client";
// app/auth/confirm/page.tsx — lien des e-mails de connexion (confirmation
// d'inscription, mot de passe oublié, changement d'adresse).
//
// Pourquoi cette page : le lien par défaut de Supabase pointe vers
// <projet>.supabase.co, un domaine sans rapport avec l'expéditeur
// (support@reportlost.org). Gmail marque ce genre d'e-mail comme dangereux.
// Les modèles d'e-mail (Supabase → Authentication → Emails) envoient donc ici :
//   /auth/confirm?token_hash=…&type=signup|recovery|email_change&next=<adresse de retour>
// La page vérifie le jeton dans le navigateur (la session du portail vit dans
// le navigateur, pas dans un cookie), puis renvoie vers « next ».
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

const TYPES: EmailOtpType[] = ["signup", "recovery", "email_change", "email", "invite", "magiclink"];

/** Adresse de retour : uniquement une page de ce site, jamais un domaine tiers. */
function safeNext(raw: string | null): string {
  const v = String(raw || "").trim();
  if (!v) return "/institutions";
  try {
    const u = new URL(v, window.location.origin);
    if (u.origin !== window.location.origin) return "/institutions";
    return u.pathname + u.search;
  } catch {
    return "/institutions";
  }
}

function Confirm() {
  const params = useSearchParams();
  const [error, setError] = useState(false);

  useEffect(() => {
    const token_hash = params.get("token_hash") || "";
    const type = params.get("type") as EmailOtpType;
    if (!token_hash || !TYPES.includes(type)) { setError(true); return; }
    let next = safeNext(params.get("next"));
    // Mot de passe oublié : l'écran de connexion doit s'ouvrir sur « nouveau mot de passe ».
    if (type === "recovery") next += (next.includes("?") ? "&" : "?") + "reset=1";
    supabaseBrowser.auth
      .verifyOtp({ token_hash, type })
      .then(({ error: e }) => {
        if (e) setError(true);
        else window.location.replace(next);
      })
      .catch(() => setError(true));
  }, [params]);

  return (
    <main className="mx-auto max-w-md px-6 py-20">
      {error ? (
        <>
          <h1 className="text-2xl font-bold text-gray-900">This link no longer works</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-gray-700">
            It has expired or was already used. Sign in again, or ask for a new link from the sign-in page.
          </p>
          <p className="mt-5 flex flex-wrap gap-4 text-[15px]">
            <Link href="/campus/login" className="text-[#1f6b3a] underline">Campus sign in</Link>
            <Link href="/org/login" className="text-[#1f6b3a] underline">Organization sign in</Link>
          </p>
        </>
      ) : (
        <p className="text-[15px] text-gray-600">Confirming…</p>
      )}
    </main>
  );
}

export default function Page() {
  // useSearchParams exige une frontière Suspense dans une page Next.js 14.
  return (
    <Suspense fallback={<main className="mx-auto max-w-md px-6 py-20 text-[15px] text-gray-600">Confirming…</main>}>
      <Confirm />
    </Suspense>
  );
}
