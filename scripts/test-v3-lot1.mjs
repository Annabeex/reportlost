// scripts/test-v3-lot1.mjs
// Test du gabarit V3 sur 50 guides V1 (groupe « v3 » de test-v3-lot1.csv),
// comparés à 50 guides témoins laissés tels quels (groupe « temoin »).
// Sélection (3 déc. 2026, Search Console 3 mois) : guides V1 entre la 4e et la
// 15e place, au moins 30 impressions, moins de 5 clics ; paires de pages
// d'impressions voisines, tirées au sort entre les deux groupes.
//
//   node scripts/test-v3-lot1.mjs --dry          → liste, rien n'est appelé
//   node scripts/test-v3-lot1.mjs --preview 3    → rédige 3 guides SANS les enregistrer
//                                                  (fichiers dans _travail/apercus-v3/)
//   node scripts/test-v3-lot1.mjs                → régénère les 50 en V3 (sauvegarde avant)
//   node scripts/test-v3-lot1.mjs --restore      → remet les 50 dans leur version d'avant
//
// Identifiants lus dans .env.local / .env (ADMIN_USER / ADMIN_PASS).
import fs from "fs";

const BASE = process.env.SITE_URL || "https://reportlost.org";
const args = process.argv.slice(2);
const DRY = args.includes("--dry");
const RESTORE = args.includes("--restore");
const pIdx = args.indexOf("--preview");
const PREVIEW = pIdx >= 0 ? Math.max(1, Number(args[pIdx + 1] || 3)) : 0;
const DELAY_MS = 3000;

const env =
  (fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8") : "") +
  "\n" +
  (fs.existsSync(".env") ? fs.readFileSync(".env", "utf8") : "");
const user = env.match(/ADMIN_USER=([^\s]+)/)?.[1];
const pass = env.match(/ADMIN_PASS=([^\s]+)/)?.[1];
const headers = { "Content-Type": "application/json" };
if (user && pass) headers.Authorization = "Basic " + Buffer.from(`${user}:${pass}`).toString("base64");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Même slug que les URL du site (lib/slugify)
const slugify = (s) =>
  String(s || "").toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");

const lot = fs.readFileSync("scripts/test-v3-lot1.csv", "utf8").trim().split("\n").slice(1)
  .map((l) => { const [groupe, page] = l.split(","); return { groupe, page }; })
  .filter((r) => r.groupe === "v3");

// Liste des villes avec leur guide, pour retrouver le nom exact et la version
const listRes = await fetch(`${BASE}/api/admin/city-guide?cities=1&limit=50000`, { headers });
if (!listRes.ok) {
  console.error("Liste des villes inaccessible :", listRes.status, (await listRes.text()).slice(0, 200));
  process.exit(1);
}
const { cities } = await listRes.json();
const byPage = new Map(
  (cities || []).filter((c) => c.guide_status).map((c) => [`${String(c.state).toLowerCase()}/${slugify(c.city)}`, c])
);

const todo = [];
for (const r of lot) {
  const c = byPage.get(r.page);
  if (!c) { console.log(`  ⚠️  ${r.page} : guide introuvable, ignoré`); continue; }
  if (c.verified) { console.log(`  ⚠️  ${r.page} : guide relu à la main, ignoré`); continue; }
  todo.push({ ...r, city: c.city, state: c.state, tone: c.tone_version });
}
console.log(`📋 ${todo.length} guides du groupe V3 retrouvés sur ${lot.length}.`);

if (DRY) {
  todo.forEach((t, i) => console.log(`  ${String(i + 1).padStart(2)}. ${t.city} (${t.state}) · version actuelle ${t.tone}`));
  process.exit(0);
}

if (RESTORE) {
  let ok = 0;
  for (const t of todo) {
    const res = await fetch(`${BASE}/api/admin/city-guide-restore`, {
      method: "POST", headers, body: JSON.stringify({ state: t.state, city: String(t.city).toLowerCase() }),
    });
    const j = await res.json().catch(() => ({}));
    console.log(`  ${res.ok ? "↩️ " : "❌"} ${t.city} (${t.state}) ${res.ok ? "restauré" : j.error || res.status}`);
    if (res.ok) ok++;
  }
  console.log(`\n${ok}/${todo.length} guides remis dans leur version d'avant.`);
  process.exit(0);
}

const batch = PREVIEW ? todo.slice(0, PREVIEW) : todo.filter((t) => t.tone !== 3);
if (PREVIEW) fs.mkdirSync("_travail/apercus-v3", { recursive: true });
console.log(PREVIEW ? `\n🔎 Aperçu de ${batch.length} guide(s), rien n'est enregistré :\n` : `\n🏙️  ${batch.length} guide(s) à passer en V3 :\n`);

let ok = 0, ko = 0;
for (const [i, t] of batch.entries()) {
  process.stdout.write(`  ${i + 1}/${batch.length} ${t.city} (${t.state}) … `);
  try {
    const res = await fetch(`${BASE}/api/admin/city-guide-generate`, {
      method: "POST", headers,
      body: JSON.stringify({ city: t.city, state: t.state, tone: 3, autoPublish: true, preview: !!PREVIEW }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.ok) { console.log(`❌ ${j.error || res.status}`); ko++; }
    else {
      if (PREVIEW) {
        const f = `_travail/apercus-v3/${t.page.replace("/", "-")}.json`;
        fs.writeFileSync(f, JSON.stringify(j.guide, null, 2));
        console.log(`✅ ${f}`);
      } else console.log("✅ publié en V3");
      ok++;
    }
  } catch (e) { console.log(`❌ ${e.message}`); ko++; }
  await sleep(DELAY_MS);
}
console.log(`\n${ok} réussi(s), ${ko} échec(s).`);
if (!PREVIEW && ok) console.log("Bilan à 28 jours : comparer le groupe v3 et le groupe témoin dans la Search Console.");
