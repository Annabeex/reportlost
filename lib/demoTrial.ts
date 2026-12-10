// lib/demoTrial.ts
//
// Essai réel dans la démo (/institutions/demo/new, /campus/demo/new) : un
// visiteur sans compte photographie un objet, le scan remplit la fiche, il
// l'enregistre, puis le retrouve dans le tableau de bord de démo et sur la
// page publique de démo.
//
// Quatre garde-fous, qui tiennent toute la sécurité de l'essai :
//   1. L'objet n'est visible QUE dans le navigateur qui l'a créé : il porte le
//      jeton du cookie (found_items.demo_token) et il est enregistré avec
//      public_visible = false. La page publique ne le montre donc à personne ;
//      c'est le navigateur du visiteur qui l'ajoute à sa propre vue (voir
//      components/OrgPublicItems.tsx). Le choix « listé ou non » du visiteur
//      est gardé à part (demo_listed).
//   2. Il est supprimé au bout d'un jour, photo comprise (org-maintenance).
//   3. Le scan payant est plafonné par mois pour chaque démo, et le nombre
//      d'objets d'essai par visiteur l'est aussi.
//   4. Seules les deux démos ci-dessous acceptent un essai, écrites en dur.
import type { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";

export const TRIAL_COOKIE = "rl_demo_trial";
/** Durée de vie d'un objet d'essai (supprimé par le ménage quotidien). */
export const TRIAL_HOURS = 24;
/** Objets d'essai par visiteur et par jour. */
export const TRIAL_MAX_ITEMS = 5;
/** Scans par mois et par démo, tous visiteurs confondus (≈ 1 centime chacun). */
export const TRIAL_SCAN_MONTHLY = 300;

export const TRIAL_SLUGS = { venue: "demo-organization", campus: "demo-campus-safety" } as const;
export type TrialKey = keyof typeof TRIAL_SLUGS;

export function trialKey(v: unknown): TrialKey | null {
  return v === "venue" || v === "campus" ? v : null;
}

/** Démo correspondant à un slug public, ou null si ce slug n'accepte pas d'essai. */
export function trialKeyOfSlug(slug: unknown): TrialKey | null {
  const s = String(slug || "").toLowerCase();
  return s === TRIAL_SLUGS.venue ? "venue" : s === TRIAL_SLUGS.campus ? "campus" : null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Jeton du visiteur, seulement s'il a la forme attendue (il entre dans un filtre). */
export function readTrialToken(req: NextRequest): string | null {
  const v = req.cookies.get(TRIAL_COOKIE)?.value || "";
  return UUID.test(v) ? v : null;
}

export function newTrialToken(): string {
  return randomUUID();
}

export function setTrialCookie(res: NextResponse, token: string) {
  res.cookies.set(TRIAL_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: TRIAL_HOURS * 3600,
  });
}
