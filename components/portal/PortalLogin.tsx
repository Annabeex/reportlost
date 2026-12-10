"use client";
// Connexion / inscription. Écran commun, vocabulaire du portail d'entrée.
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabaseBrowser";
import { usePortal, portalFetch } from "@/lib/portal";
import { setActiveOrgId } from "@/components/OrgSwitcher";
import { portalBase, type OrgScope } from "@/lib/orgScope";

export default function PortalLogin() {
  const router = useRouter();
  const { scope, base, otherBase, words } = usePortal();
  // forgot  : demander le lien de réinitialisation
  // newpass : arrivé par ce lien, choisir un nouveau mot de passe
  const [mode, setMode] = useState<"signin" | "signup" | "forgot" | "newpass">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Invitation d'un collègue : le lien du mail arrive ici avec ?invite=<token>.
  // Lu dans window.location plutôt que useSearchParams, qui imposerait une
  // frontière Suspense à une page par ailleurs statique.
  const [invite, setInvite] = useState<{ token: string; email: string; org_name: string } | null>(null);

  const acceptInvite = useCallback(
    async (token: string): Promise<boolean> => {
      const r = await portalFetch(scope, "/api/org/invite", { method: "POST", body: JSON.stringify({ token }) });
      const j = await r.json().catch(() => null);
      if (!r.ok) {
        setMsg(j?.error || "This invitation could not be accepted.");
        return false;
      }
      const target: OrgScope = j?.scope === "campus" || j?.scope === "agency" ? j.scope : scope;
      setActiveOrgId(target, String(j.org_id || ""));
      router.push(`${portalBase(target)}/dashboard`);
      return true;
    },
    [router, scope]
  );

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("invite") || "";
    if (!token) return;
    let alive = true;
    (async () => {
      const r = await fetch(`/api/org/invite?token=${encodeURIComponent(token)}`);
      const j = await r.json().catch(() => null);
      if (!alive) return;
      if (!r.ok || !j?.ok) {
        setMsg(
          j?.state === "expired"
            ? "This invitation has expired. Ask your colleague to send a new one."
            : "This invitation link is no longer valid."
        );
        return;
      }
      setInvite({ token, email: j.email, org_name: j.org_name });
      setEmail(j.email);
      setMode("signup");
      // Déjà connecté (retour du mail de confirmation, par exemple) : on
      // rejoint l'établissement sans redemander le mot de passe.
      const { data: { session } } = await supabaseBrowser.auth.getSession();
      if (alive && session) await acceptInvite(token);
    })();
    return () => { alive = false; };
  }, [acceptInvite]);

  // Retour par /auth/confirm (lien des e-mails sur le domaine du site) : le
  // jeton est déjà vérifié là-bas, l'événement PASSWORD_RECOVERY a eu lieu sur
  // l'autre page. « ?reset=1 » + une session ouverte = choisir le mot de passe.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("reset") !== "1") return;
    supabaseBrowser.auth.getSession().then(({ data: { session } }) => {
      if (session) { setMode("newpass"); setPassword(""); setMsg(null); }
    });
  }, []);

  // Retour du mail « mot de passe oublié » : Supabase ouvre une session
  // temporaire et le signale par l'événement PASSWORD_RECOVERY. On ne redirige
  // PAS vers le tableau de bord : la personne doit d'abord choisir son mot de passe.
  useEffect(() => {
    const { data: sub } = supabaseBrowser.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setMode("newpass");
        setPassword("");
        setMsg(null);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      if (mode === "forgot") {
        const { error } = await supabaseBrowser.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}${base}/login`,
        });
        if (error) throw error;
        // Même message que l'adresse existe ou non : l'écran ne doit pas
        // permettre de deviner qui a un compte.
        setMsg("If an account exists for this address, a link to choose a new password is on its way. It is valid for one hour.");
      } else if (mode === "newpass") {
        const { error } = await supabaseBrowser.auth.updateUser({ password });
        if (error) throw error;
        router.push(`${base}/dashboard`);
      } else if (mode === "signup") {
        const { data: su, error } = await supabaseBrowser.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}${base}/login${invite ? `?invite=${encodeURIComponent(invite.token)}` : ""}`,
          },
        });
        if (error) throw error;
        // Adresse déjà inscrite : Supabase répond sans erreur, sans identité, et
        // n'envoie AUCUN e-mail. Sans ce cas, la personne attend un message qui
        // ne viendra jamais.
        if (su?.user && Array.isArray(su.user.identities) && su.user.identities.length === 0) {
          setMsg("This address already has an account. Sign in below, or use “Forgot your password?”. No new email was sent.");
          setMode("signin");
          return;
        }
        setMsg("Account created. Check your inbox to confirm your email, then sign in.");
        setMode("signin");
      } else {
        const { error } = await supabaseBrowser.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (invite) {
          await acceptInvite(invite.token);
          return;
        }
        router.push(`${base}/dashboard`);
      }
    } catch (err: any) {
      setMsg(err?.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-2xl font-bold text-gray-900">
        {mode === "forgot" ? "Reset your password" : mode === "newpass" ? "Choose a new password" : mode === "signin" ? words.signinTitle : words.signupTitle}
      </h1>
      <p className="mt-1 text-sm text-gray-600">{words.loginSubtitle}</p>
      {invite && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-900">
          You are invited to join <b>{invite.org_name}</b>. Sign in, or create your account, with{" "}
          <b>{invite.email}</b>.
        </div>
      )}
      <form onSubmit={submit} className="mt-6 space-y-4">
        {mode !== "newpass" && (
        <div>
          <label className="block font-medium mb-1">Work email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400" />
        </div>
        )}
        {mode !== "forgot" && (
        <div>
          <label className="block font-medium mb-1">{mode === "newpass" ? "New password" : "Password"}</label>
          <input type="password" required minLength={mode === "signin" ? undefined : 8} value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400" />
          {mode === "signin" && (
            <button type="button" className="mt-1.5 text-sm text-gray-500 underline hover:text-gray-800"
              onClick={() => { setMode("forgot"); setMsg(null); }}>
              Forgot your password?
            </button>
          )}
        </div>
        )}
        {msg && <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800">{msg}</div>}
        <button type="submit" disabled={busy}
          className="w-full rounded-lg bg-gradient-to-r from-[#26723e] to-[#2ea052] px-4 py-2.5 font-semibold text-white shadow disabled:opacity-60">
          {busy ? "…" : mode === "forgot" ? "Send me the link" : mode === "newpass" ? "Save and open my dashboard" : mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>
      <button type="button" className="mt-4 block text-sm text-emerald-700 underline"
        onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMsg(null); }}>
        {mode === "signin" ? "No account yet? Create one" : mode === "signup" ? "Already have an account? Sign in" : "Back to sign in"}
      </button>

      {/* Se tromper de portail est l'erreur la plus probable ici : on ne laisse
          personne bloqué devant un formulaire qui refusera son compte. */}
      <p className="mt-6 border-t border-gray-100 pt-4 text-xs text-gray-500">
        {scope === "campus"
          ? "Museum, venue, hotel, transit or police department? "
          : "University, college or school district? "}
        <Link href={`${otherBase}/login`} className="underline hover:text-gray-800">
          {scope === "campus" ? "Use the organization portal" : "Use the campus portal"}
        </Link>
        {" · "}
        <Link href="/privacy/institutions" className="underline hover:text-gray-800">Privacy notice</Link>
      </p>
    </main>
  );
}
