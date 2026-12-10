// lib/orgNotify.ts — à qui écrire quand un établissement doit être prévenu.
//
// L'adresse publique de l'établissement d'abord (souvent une boîte partagée
// du bureau). À défaut, ses administrateurs. ReportLost (support@) seulement
// en dernier recours, pour qu'une réclamation ne se perde jamais.
import type { SupabaseClient } from "@supabase/supabase-js";

export type NotifyMode = "each" | "daily" | "off";

export function notifyMode(v: unknown): NotifyMode {
  return v === "daily" || v === "off" ? v : "each";
}

export async function orgRecipients(sb: SupabaseClient, org: { id: string; public_email?: string | null }): Promise<string[]> {
  if (org.public_email) return [org.public_email];
  const { data } = await sb.from("org_members").select("user_id").eq("org_id", org.id).eq("role", "admin").limit(5);
  const emails: string[] = [];
  for (const m of data || []) {
    try {
      const { data: u } = await sb.auth.admin.getUserById((m as any).user_id);
      if (u?.user?.email) emails.push(u.user.email);
    } catch {}
  }
  return emails.length ? emails : ["support@reportlost.org"];
}
