"use client";

// Générateur d'affiche animal perdu — 100% côté navigateur (gratuit, aucune donnée envoyée).
// Photo chargée en data-URL, QR code mailto généré localement, export PNG
// (html-to-image, repli html2canvas) et PDF au format US Letter (jspdf).
//
// Trois styles au choix (onglets au-dessus de l'aperçu) : Classic, Bold, Photo first.
// Chaque affiche est dessinée à sa taille réelle d'impression (816 × 1056 px,
// soit 8,5 × 11 in à 96 px/in) puis réduite à l'écran pour l'aperçu. La capture
// se fait à taille réelle : l'aperçu et le fichier sont identiques.
// Maquettes de référence : canevas Claude « Affiche animal perdu — nouvelles maquettes ».

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Anton } from "next/font/google";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });
const DISPLAY = anton.style.fontFamily;

const ANIMALS = ["DOG", "CAT", "BIRD", "RABBIT", "PET", "OTHER"] as const;

// Taille réelle de l'affiche : US Letter, 8,5 × 11 in à 96 px/in.
const PAGE_W = 816;
const PAGE_H = 1056;

type PosterStyle = "classic" | "bold" | "photo";
const STYLES: { id: PosterStyle; name: string; hint: string }[] = [
  { id: "classic", name: "Classic", hint: "Red and navy" },
  { id: "bold", name: "Bold", hint: "Yellow and black" },
  { id: "photo", name: "Photo first", hint: "Big photo, red" },
];

// Exemple affiché tant que le champ correspondant est vide : la personne voit
// le rendu final immédiatement, et chaque exemple disparaît dès qu'elle tape.
const EXAMPLE = {
  petName: "Luna",
  photo: "/images/lost-pet-example.jpg",
  description: "Small brown terrier mix, red collar, white patch on chest",
  lastSeen: "Maple Street & 5th Ave",
  date: "July 10, 2026",
  phone: "(512) 555-0123",
  note: "She's shy, please don't chase her, just call",
  reward: "$200 REWARD",
};

// Taille de police qui fait tenir un texte sur une ligne dans `width` px.
// Anton est une capitale étroite : environ 0,47 em par caractère.
function fitSize(text: string, width: number, max: number, min: number, em = 0.47) {
  const n = Math.max(1, text.length);
  return Math.max(min, Math.min(max, Math.floor(width / (n * em))));
}

// « $200 reward » -> « $200 » (pour la pastille du style Bold). Null si pas de montant.
function rewardAmount(text: string): string | null {
  const m = text.match(/\$\s?\d[\d,.]*\s?k?|\d[\d,.]*\s?k?\s?\$/i);
  if (!m) return null;
  const digits = m[0].replace(/[$\s]/g, "");
  return `$${digits}`;
}

type PosterData = {
  animal: string;
  name: string;
  photoSrc: string;
  photoError: boolean;
  onPhotoError: () => void;
  description: string;
  lastSeen: string;
  date: string;
  phone: string;
  note: string | null;
  reward: string | null;
  qrDataUrl: string | null;
  qrCaption: string;
};

const clamp = (lines: number): React.CSSProperties => ({
  display: "-webkit-box",
  WebkitLineClamp: lines,
  WebkitBoxOrient: "vertical",
  overflow: "hidden",
});

function Photo({ d, radius, border }: { d: PosterData; radius: number; border?: string }) {
  const box: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    borderRadius: radius,
    boxSizing: "border-box",
    border,
  };
  if (d.photoError) {
    return (
      <div style={{ ...box, background: "#ECE9E2", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 96 }}>
        🐾
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={d.photoSrc} alt="Lost pet" onError={d.onPhotoError} style={{ ...box, objectFit: "cover", display: "block" }} />
  );
}

function Qr({ d, size, caption }: { d: PosterData; size: number; caption: string }) {
  if (!d.qrDataUrl) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flex: "none" }}>
      <div style={{ background: "#FFFFFF", borderRadius: 14, padding: 10 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={d.qrDataUrl} alt="QR code to email the owner" style={{ width: size, height: size, display: "block" }} />
      </div>
      <div style={{ maxWidth: size + 40, fontSize: 13, fontWeight: 600, lineHeight: 1.2, textAlign: "center", color: caption }}>
        {d.qrCaption}
      </div>
    </div>
  );
}

const FOOTER = "Free poster by ReportLost.org · lost & found assistance in the USA";

// ---- Style 1 : Classic (l'affiche historique, redessinée à la taille Letter) ----
function ClassicPoster({ d }: { d: PosterData }) {
  return (
    <div style={{ width: PAGE_W, height: PAGE_H, display: "flex", flexDirection: "column", background: "#FFFFFF", color: "#111827", overflow: "hidden" }}>
      <div style={{ background: "#DC2626", color: "#FFFFFF", padding: "34px 48px 22px", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <div style={{ fontSize: fitSize(`LOST ${d.animal}`, 720, 92, 56, 0.8), fontWeight: 900, lineHeight: 1, letterSpacing: "0.12em" }}>LOST {d.animal}</div>
        <div style={{ background: "#FFFFFF", color: "#DC2626", borderRadius: 999, padding: "8px 34px 10px", fontSize: 36, fontWeight: 800, maxWidth: 680, ...clamp(1) }}>“{d.name}”</div>
      </div>
      <div style={{ flex: 1, minHeight: 0, padding: "28px 48px 24px", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <div style={{ position: "relative", width: "100%", flex: "1 1 auto", minHeight: 220, borderRadius: 22, boxShadow: "0 2px 14px rgba(0,0,0,0.16)" }}>
          <Photo d={d} radius={22} border="8px solid #FFFFFF" />
        </div>
        <div style={{ margin: 0, fontSize: 27, fontWeight: 800, textAlign: "center", lineHeight: 1.2, ...clamp(3) }}>{d.description}</div>
        <div style={{ margin: 0, fontSize: 20, textAlign: "center", ...clamp(2) }}>
          <b>Last seen:</b> {d.lastSeen}, {d.date}
        </div>
        {d.note && (
          <div style={{ background: "#FEF9C3", border: "1px solid #FACC15", borderRadius: 10, padding: "8px 18px", fontSize: 19, fontStyle: "italic", maxWidth: 680, textAlign: "center", ...clamp(2) }}>“{d.note}”</div>
        )}
        {d.reward && (
          <div style={{ background: "#DC2626", color: "#FFFFFF", borderRadius: 999, padding: "10px 30px", fontSize: 26, fontWeight: 800, letterSpacing: "0.03em" }}>{d.reward.toUpperCase()}</div>
        )}
      </div>
      <div style={{ background: "#0F172A", color: "#FFFFFF", padding: "24px 48px 40px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
          <div style={{ fontSize: 17, fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase" }}>If you see {d.name}, please call</div>
          <div style={{ fontSize: fitSize(d.phone, 560, 50, 30, 0.62), fontWeight: 800, lineHeight: 1.1 }}>{d.phone}</div>
          <div style={{ fontSize: 12, color: "#CBD5E1", marginTop: 6 }}>{FOOTER}</div>
        </div>
        <Qr d={d} size={92} caption="#E2E8F0" />
      </div>
    </div>
  );
}

// ---- Style 2 : Bold (jaune et noir, contraste de signalisation) ----
function BoldPoster({ d }: { d: PosterData }) {
  const amount = d.reward ? rewardAmount(d.reward) : null;
  const title = `LOST ${d.animal}`;
  return (
    <div style={{ width: PAGE_W, height: PAGE_H, display: "flex", flexDirection: "column", background: "#FFFFFF", color: "#111111", overflow: "hidden" }}>
      <div style={{ background: "#FFD60A", padding: "40px 48px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
          <div style={{ fontSize: 17, fontWeight: 800, letterSpacing: "0.24em", textTransform: "uppercase" }}>Have you seen me?</div>
          <div style={{ fontFamily: DISPLAY, fontSize: fitSize(title, d.reward ? 540 : 720, 144, 72), lineHeight: 0.9, letterSpacing: "0.01em", textTransform: "uppercase" }}>{title}</div>
        </div>
        {d.reward && (
          <div style={{ width: 156, height: 156, flex: "none", borderRadius: "50%", background: "#111111", color: "#FFD60A", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transform: "rotate(-8deg)", textAlign: "center", padding: 14, boxSizing: "border-box" }}>
            {amount ? (
              <>
                <div style={{ fontFamily: DISPLAY, fontSize: fitSize(amount, 120, 52, 30, 0.5), lineHeight: 1 }}>{amount}</div>
                <div style={{ fontSize: 16, fontWeight: 800, letterSpacing: "0.2em" }}>REWARD</div>
              </>
            ) : (
              <div style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.15, ...clamp(4) }}>{d.reward.toUpperCase()}</div>
            )}
          </div>
        )}
      </div>
      <div style={{ flex: 1, minHeight: 0, padding: "28px 40px 24px", display: "flex", flexDirection: "column", gap: 22 }}>
        <div style={{ position: "relative", width: "100%", flex: "1 1 auto", minHeight: 220 }}>
          <Photo d={d} radius={28} />
          <div style={{ position: "absolute", left: 20, bottom: 20, maxWidth: 640, background: "#111111", color: "#FFFFFF", borderRadius: 999, padding: "10px 26px 12px", fontFamily: DISPLAY, fontSize: fitSize(d.name, 580, 46, 26, 0.5), lineHeight: 1, letterSpacing: "0.04em", textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.name}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14, padding: "0 8px", flex: "none" }}>
          <div style={{ fontSize: 29, fontWeight: 800, lineHeight: 1.18, letterSpacing: "-0.01em", ...clamp(3) }}>{d.description}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px 26px", fontSize: 19, fontWeight: 500, color: "#2B2B2B" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
              <span style={clamp(2)}><b style={{ fontWeight: 800 }}>Last seen</b> {d.lastSeen}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
              <span>{d.date}</span>
            </div>
          </div>
          {d.note && <div style={{ fontSize: 19, fontStyle: "italic", fontWeight: 500, color: "#3A3A3A", ...clamp(2) }}>“{d.note}”</div>}
        </div>
      </div>
      <div style={{ background: "#111111", color: "#FFFFFF", padding: "24px 40px 34px 48px", display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
            <div style={{ fontSize: 17, fontWeight: 800, letterSpacing: "0.22em", textTransform: "uppercase", color: "#FFD60A" }}>If you see {d.name}, call or text</div>
            <div style={{ fontFamily: DISPLAY, fontSize: fitSize(d.phone, 580, 82, 44), lineHeight: 1.05, letterSpacing: "0.01em" }}>{d.phone}</div>
          </div>
          <Qr d={d} size={92} caption="#D9D9D9" />
        </div>
        <div style={{ borderTop: "1px solid #3A3A3A", paddingTop: 10, fontSize: 12, color: "#BDBDBD" }}>{FOOTER}</div>
      </div>
    </div>
  );
}

// ---- Style 3 : Photo first (grande photo pleine largeur, rouge) ----
function PhotoFirstPoster({ d }: { d: PosterData }) {
  const RED = "#D62839";
  // Nom long : il passe sur sa propre ligne, « Last seen » en dessous.
  const longName = d.name.length > 9;
  return (
    <div style={{ width: PAGE_W, height: PAGE_H, display: "flex", flexDirection: "column", background: "#FFFFFF", color: "#14141A", overflow: "hidden" }}>
      <div style={{ position: "relative", width: PAGE_W, flex: "1 1 auto", minHeight: 360 }}>
        <Photo d={d} radius={0} />
        <div style={{ position: "absolute", left: 0, top: 40, background: RED, color: "#FFFFFF", padding: "14px 28px 16px 48px", fontFamily: DISPLAY, fontSize: fitSize(`MISSING ${d.animal}`, 520, 72, 48), lineHeight: 1, letterSpacing: "0.02em", textTransform: "uppercase" }}>Missing {d.animal}</div>
        {d.reward &&
          (rewardAmount(d.reward) ? (
            <div style={{ position: "absolute", right: 40, top: 52, background: "#FFFFFF", color: "#14141A", borderRadius: 999, padding: "10px 22px 12px", fontFamily: DISPLAY, fontSize: 34, lineHeight: 1, letterSpacing: "0.03em", textTransform: "uppercase", whiteSpace: "nowrap" }}>{rewardAmount(d.reward)} reward</div>
          ) : (
            <div style={{ position: "absolute", right: 40, top: 52, maxWidth: 230, background: "#FFFFFF", color: "#14141A", borderRadius: 16, padding: "10px 18px", fontSize: 18, fontWeight: 800, lineHeight: 1.2, textTransform: "uppercase", textAlign: "center", ...clamp(3) }}>{d.reward}</div>
          ))}
      </div>
      <div style={{ flex: "none", padding: "28px 48px 24px", display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", flexDirection: longName ? "column" : "row", alignItems: longName ? "flex-start" : "flex-end", justifyContent: "space-between", gap: longName ? 10 : 24 }}>
          <div style={{ fontFamily: DISPLAY, fontSize: fitSize(d.name, longName ? 720 : 360, 116, 48), lineHeight: 0.9, color: RED, textTransform: "uppercase", letterSpacing: "0.01em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%", minWidth: 0 }}>{d.name}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 3, textAlign: longName ? "left" : "right", paddingBottom: 4, maxWidth: longName ? 720 : 380, flex: "none" }}>
            <div style={{ fontSize: 14, fontWeight: 800, letterSpacing: "0.2em", textTransform: "uppercase", color: "#55555C" }}>Last seen</div>
            <div style={{ fontSize: 21, fontWeight: 800, ...clamp(2) }}>{d.lastSeen}</div>
            <div style={{ fontSize: 18, fontWeight: 500, color: "#33333A" }}>{d.date}</div>
          </div>
        </div>
        <div style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.2, ...clamp(3) }}>{d.description}</div>
        {d.note && <div style={{ fontSize: 18, fontStyle: "italic", fontWeight: 500, color: "#3A3A40", ...clamp(2) }}>“{d.note}”</div>}
      </div>
      <div style={{ background: RED, color: "#FFFFFF", padding: "24px 40px 34px 48px", display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
            <div style={{ fontSize: 17, fontWeight: 800, letterSpacing: "0.22em", textTransform: "uppercase" }}>Seen {d.name}? Call or text</div>
            <div style={{ fontFamily: DISPLAY, fontSize: fitSize(d.phone, 580, 86, 44), lineHeight: 1.05, letterSpacing: "0.01em" }}>{d.phone}</div>
          </div>
          <Qr d={d} size={96} caption="#FFFFFF" />
        </div>
        <div style={{ borderTop: "1px solid rgba(255,255,255,0.45)", paddingTop: 10, fontSize: 12, fontWeight: 500 }}>{FOOTER}</div>
      </div>
    </div>
  );
}

export default function LostPetPosterMaker() {
  const [posterStyle, setPosterStyle] = useState<PosterStyle>("classic");
  const [animal, setAnimal] = useState<(typeof ANIMALS)[number]>("DOG");
  const [petName, setPetName] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [lastSeen, setLastSeen] = useState("");
  const [date, setDate] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [reward, setReward] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState(false);
  // Champs optionnels : dès que la personne y touche, l'exemple ne revient plus
  // (champ vidé = section masquée sur l'affiche)
  const [noteTouched, setNoteTouched] = useState(false);
  const [rewardTouched, setRewardTouched] = useState(false);

  const posterRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const scalerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.62);

  const emailValid = /\S+@\S+\.\S+/.test(email.trim());

  // Aperçu : l'affiche garde sa taille réelle, seule son échelle à l'écran change.
  useLayoutEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const update = () => setScale(Math.min(1, el.clientWidth / PAGE_W));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // QR code -> mailto (généré localement avec la lib qrcode déjà présente).
  // Sans email : un QR de démonstration (vers cette page) pour montrer le rendu final.
  useEffect(() => {
    let cancelled = false;
    async function gen() {
      try {
        const QRCode = (await import("qrcode")).default;
        const target = emailValid
          ? `mailto:${email.trim()}?subject=${encodeURIComponent(
              `Found ${animal.toLowerCase()}${petName ? `, ${petName}` : ""}`
            )}`
          : "https://reportlost.org/lost-pet-poster";
        const url = await QRCode.toDataURL(target, { margin: 1, width: 240 });
        if (!cancelled) setQrDataUrl(url);
      } catch {
        if (!cancelled) setQrDataUrl(null);
      }
    }
    gen();
    return () => {
      cancelled = true;
    };
  }, [email, emailValid, animal, petName]);

  function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoError(false);
      setPhoto(String(reader.result));
    };
    reader.readAsDataURL(f);
  }

  async function capture(): Promise<HTMLCanvasElement | null> {
    const el = posterRef.current;
    const scaler = scalerRef.current;
    if (!el) return null;
    // Capture à taille réelle : on retire la réduction d'aperçu le temps de la capture
    // (html2canvas mesure l'élément avec sa transformation), puis on la remet.
    const prevTransform = scaler?.style.transform ?? "";
    if (scaler) scaler.style.transform = "none";
    try {
      try {
        await (document as any).fonts?.ready;
      } catch {}
      // 1) html-to-image : le navigateur rasterise lui-même le DOM (fidèle au pixel)
      try {
        const { toCanvas } = await import("html-to-image");
        return await toCanvas(el, { pixelRatio: 2, width: PAGE_W, height: PAGE_H, backgroundColor: "#ffffff", cacheBust: true });
      } catch (e) {
        console.warn("html-to-image indisponible, repli html2canvas:", e);
      }
      // 2) Repli : html2canvas
      const html2canvas = (await import("html2canvas")).default;
      return await html2canvas(el, { scale: 2, width: PAGE_W, height: PAGE_H, backgroundColor: "#ffffff", useCORS: true });
    } finally {
      if (scaler) scaler.style.transform = prevTransform;
    }
  }

  function track(event: string) {
    // Compteur anonyme (nom de l'événement uniquement, jamais le contenu de l'affiche)
    try {
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event }),
        keepalive: true,
      }).catch(() => {});
    } catch {}
  }

  const fileBase = `lost-${animal.toLowerCase()}${petName ? "-" + petName.toLowerCase().replace(/[^a-z0-9]+/g, "-") : ""}-poster`;

  async function downloadPng() {
    setDownloading("png");
    try {
      const canvas = await capture();
      if (!canvas) return;
      const a = document.createElement("a");
      a.download = `${fileBase}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
      track("poster_png");
      track(`poster_style_${posterStyle}`);
    } finally {
      setDownloading(null);
    }
  }

  async function downloadPdf() {
    setDownloading("pdf");
    try {
      const canvas = await capture();
      if (!canvas) return;
      const { jsPDF } = await import("jspdf");
      // US Letter, pleine page : l'affiche est dessinée exactement à ce format.
      const pdf = new jsPDF({ orientation: "portrait", unit: "in", format: "letter" });
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 8.5, 11);
      pdf.save(`${fileBase}.pdf`);
      track("poster_pdf");
      track(`poster_style_${posterStyle}`);
    } finally {
      setDownloading(null);
    }
  }

  const name = petName || EXAMPLE.petName;
  const data: PosterData = {
    animal,
    name,
    photoSrc: photo || EXAMPLE.photo,
    photoError,
    onPhotoError: () => setPhotoError(true),
    description: description || EXAMPLE.description,
    lastSeen: lastSeen || EXAMPLE.lastSeen,
    date: date || EXAMPLE.date,
    phone: phone || EXAMPLE.phone,
    note: note || (!noteTouched ? EXAMPLE.note : "") || null,
    reward: reward || (!rewardTouched ? EXAMPLE.reward : "") || null,
    qrDataUrl,
    qrCaption: emailValid ? "Scan to email the owner" : "Add your email to activate this QR code",
  };

  const inputCls = "w-full rounded border border-gray-300 px-3 py-2 text-sm";

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {/* ---- Formulaire ---- */}
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-gray-500">Animal</label>
            <select className={inputCls} value={animal} onChange={(e) => setAnimal(e.target.value as any)}>
              {ANIMALS.map((a) => (
                <option key={a} value={a}>
                  {a.charAt(0) + a.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">Pet name</label>
            <input className={inputCls} placeholder="Luna" value={petName} onChange={(e) => setPetName(e.target.value)} />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-gray-500">Photo (a clear, recent one)</label>
          <input type="file" accept="image/*" onChange={onPhoto} className="mt-1 block w-full text-sm" />
        </div>

        <div>
          <label className="text-xs font-medium text-gray-500">Description (breed, color, size, distinctive marks)</label>
          <textarea
            className={`${inputCls} h-20`}
            placeholder="Small brown terrier mix, red collar, white patch on chest"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-gray-500">Last seen (place)</label>
            <input className={inputCls} placeholder="Maple Street & 5th Ave, Austin TX" value={lastSeen} onChange={(e) => setLastSeen(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">Date</label>
            <input className={inputCls} placeholder="July 10, 2026" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-gray-500">Phone (large on the poster)</label>
            <input className={inputCls} placeholder="(512) 555-0123" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">Email (creates the QR code)</label>
            <input className={inputCls} placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-gray-500">Personal note (optional)</label>
            <input
              className={inputCls}
              placeholder="She's shy, please don't chase, just call"
              value={note}
              onChange={(e) => {
                setNoteTouched(true);
                setNote(e.target.value);
              }}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">Reward (optional)</label>
            <input
              className={inputCls}
              placeholder="$200 reward"
              value={reward}
              onChange={(e) => {
                setRewardTouched(true);
                setReward(e.target.value);
              }}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            onClick={downloadPng}
            disabled={!!downloading}
            className="rounded-lg bg-green-600 px-6 py-3 font-bold text-white shadow-md transition hover:bg-green-700 disabled:opacity-50"
          >
            {downloading === "png" ? "Preparing…" : "⬇️ Download PNG (free)"}
          </button>
          <button
            onClick={downloadPdf}
            disabled={!!downloading}
            className="rounded-lg border border-gray-300 bg-white px-6 py-3 font-bold text-gray-700 shadow-sm transition hover:bg-gray-100 disabled:opacity-50"
          >
            {downloading === "pdf" ? "Preparing…" : "🖨️ Download PDF (print-ready)"}
          </button>
        </div>
        <p className="text-xs text-gray-500">
          100% free — the poster is created in your browser. Your photo and details are never uploaded to our servers.
          The PDF is US Letter size (8.5 × 11 in).
        </p>
      </div>

      {/* ---- Choix du style + aperçu de l'affiche ---- */}
      <div>
        <p className="mb-2 text-sm font-semibold text-gray-700">Choose a poster style</p>
        <div className="mb-4 grid grid-cols-3 gap-2" role="group" aria-label="Poster style">
          {STYLES.map((s) => {
            const on = s.id === posterStyle;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                onClick={() => setPosterStyle(s.id)}
                className={`flex min-h-[52px] flex-col items-center justify-center rounded-xl border-2 px-2 py-1.5 transition ${
                  on ? "border-slate-900 bg-slate-900 text-white" : "border-gray-300 bg-white text-slate-900 hover:border-slate-500"
                }`}
              >
                <span className="text-sm font-extrabold">{s.name}</span>
                <span className={`text-[11px] font-medium ${on ? "text-slate-300" : "text-slate-500"}`}>{s.hint}</span>
              </button>
            );
          })}
        </div>
        <p className="mb-2 text-center text-xs text-gray-500">
          👀 Example preview, your edits replace it live
        </p>
        <div ref={frameRef} className="mx-auto w-full max-w-[520px]">
          <div
            className="overflow-hidden border border-gray-200 bg-white shadow-lg"
            style={{ width: "100%", height: Math.round(PAGE_H * scale) }}
          >
            <div ref={scalerRef} style={{ width: PAGE_W, height: PAGE_H, transform: `scale(${scale})`, transformOrigin: "0 0" }}>
              <div ref={posterRef} style={{ width: PAGE_W, height: PAGE_H }}>
                {posterStyle === "classic" && <ClassicPoster d={data} />}
                {posterStyle === "bold" && <BoldPoster d={data} />}
                {posterStyle === "photo" && <PhotoFirstPoster d={data} />}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
