// app/page.tsx — page d'accueil. La partie serveur calcule les chiffres de la
// bande de confiance (signalements réels publiés aux États-Unis) pour qu'ils
// soient dans le HTML envoyé ; tout le reste est dans components/HomeClient.tsx.
//
// ⚠️ Fichier du site US : toute modification est signalée à Anna avant.
import HomeClient, { type HomeStats } from "@/components/HomeClient";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export const revalidate = 3600;

async function homeStats(): Promise<HomeStats> {
  try {
    // fresh: false : lecture cachable, sinon la page deviendrait dynamique
    // et perdrait son cache (voir lib/supabaseAdmin.ts).
    const sb = getSupabaseAdmin({ fresh: false });
    if (!sb) return { total: null, last30: null };
    const since = new Date(Date.now() - 30 * 86400000).toISOString();
    const [all, recent] = await Promise.all([
      sb.from("lost_items").select("id", { count: "exact", head: true }).eq("country", "US"),
      sb.from("lost_items").select("id", { count: "exact", head: true }).eq("country", "US").gte("created_at", since),
    ]);
    return {
      total: all.error ? null : all.count ?? null,
      last30: recent.error ? null : recent.count ?? null,
    };
  } catch {
    return { total: null, last30: null };
  }
}

export default async function HomePage() {
  const stats = await homeStats();
  return <HomeClient stats={stats} />;
}
