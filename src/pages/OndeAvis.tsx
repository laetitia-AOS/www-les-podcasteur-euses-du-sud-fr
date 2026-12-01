import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";
import { btnPrimary, container } from "@/lib/pds";
import { PAGES } from "@/lib/seo";
import { NOM_ONDE, ondeHref } from "@/lib/onde";
import { AVIS_CHOIX, AVIS_MERCI, ONDE_AVIS, type ValeurAvis } from "../../supabase/functions/_shared/onde-gabarit";

type Etat = { t: "chargement" } | { t: "merci"; slug: string | null } | { t: "trop"; slug: string | null } | { t: "refuse" };

const RE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** Paramètres du lien : identifiant de numéro bien formé et valeur « oui » ou « bof », sinon rien n'est envoyé. */
export const lireAvis = (n: string | null, v: string | null): { numero: string; valeur: ValeurAvis } | null => {
  const choix = AVIS_CHOIX.find((c) => c.valeur === v);
  return n && RE_ID.test(n) && choix ? { numero: n, valeur: choix.valeur } : null;
};

/** Un seul envoi par ouverture de la page, même si elle est dessinée deux fois ou rechargée dans le même onglet. */
const envois = new Map<string, Promise<{ statut: string; slug: string | null }>>();
const cle = (numero: string) => `onde-avis:${numero}`;
const dejaDonne = (numero: string): string | null | undefined => {
  try { const s = sessionStorage.getItem(cle(numero)); return s === null ? undefined : s || null; } catch { return undefined; }
};
const voter = (numero: string, valeur: ValeurAvis) => {
  const deja = envois.get(numero);
  if (deja) return deja;
  const envoi = (async () => {
    const { data, error } = await supabase.rpc("onde_avis_voter", { _numero: numero, _valeur: valeur });
    if (error) throw error;
    const r = (data || {}) as { statut?: string; slug?: string | null };
    return { statut: r.statut || "refuse", slug: r.slug || null };
  })();
  envois.set(numero, envoi);
  envoi.catch(() => envois.delete(numero));
  return envoi;
};

/** /onde/avis?n=<numéro>&v=oui|bof : enregistre un avis anonyme (rien sur la personne) puis remercie. */
const OndeAvis = () => {
  const [params] = useSearchParams();
  const avis = lireAvis(params.get("n"), params.get("v"));
  const numero = avis?.numero;
  const valeur = avis?.valeur;
  const [etat, setEtat] = useState<Etat>(avis ? { t: "chargement" } : { t: "refuse" });

  useEffect(() => {
    if (!numero || !valeur) return setEtat({ t: "refuse" });
    const deja = dejaDonne(numero);
    if (deja !== undefined) return setEtat({ t: "merci", slug: deja });
    let actif = true;
    voter(numero, valeur).then((r) => {
      if (r.statut === "ok") { try { sessionStorage.setItem(cle(numero), r.slug || ""); } catch { /* stockage indisponible : sans effet */ } }
      if (actif) setEtat(r.statut === "ok" ? { t: "merci", slug: r.slug } : r.statut === "trop" ? { t: "trop", slug: r.slug } : { t: "refuse" });
    }).catch(() => { if (actif) setEtat({ t: "refuse" }); });
    return () => { actif = false; };
  }, [numero, valeur]);

  const retour = (slug: string | null) => (
    <Link to={slug ? ondeHref(slug) : PAGES.onde} className={`${btnPrimary} mt-8`}>{slug ? "Revenir au numéro" : "Lire les numéros"}</Link>
  );

  return (
    <>
      <SEOHead title={`Ton avis — ${NOM_ONDE}`} description="Donne ton avis sur un numéro de L'Onde du Sud, la lettre mensuelle des Podcasteur·euses du Sud. Un avis anonyme, en un clic." path={ONDE_AVIS} noindex />
      <Navbar />
      <main className="min-h-screen pt-16 md:pt-[76px] pb-20">
        <div className={`${container} pt-14 max-w-[760px]`} aria-live="polite">
          {etat.t === "chargement" && <p className="font-mono text-muted-foreground">Enregistrement de ton avis…</p>}
          {etat.t === "merci" && (
            <>
              <h1 className="title-page text-[44px] sm:text-[64px]">Merci !</h1>
              <p className="mt-4 text-lg">{AVIS_MERCI}</p>
              {retour(etat.slug)}
            </>
          )}
          {etat.t === "trop" && (
            <>
              <h1 className="title-page text-[44px] sm:text-[64px]">Un instant.</h1>
              <p className="mt-4 text-lg">Beaucoup d'avis arrivent en même temps : le tien n'a pas été enregistré. Réessaie dans une minute en rouvrant le lien.</p>
              {retour(etat.slug)}
            </>
          )}
          {etat.t === "refuse" && (
            <>
              <h1 className="title-page text-[44px] sm:text-[64px]">Avis non enregistré.</h1>
              <p className="mt-4 text-lg">Ce lien ne correspond à aucun numéro publié de {NOM_ONDE}.</p>
              {retour(null)}
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
};

export default OndeAvis;
