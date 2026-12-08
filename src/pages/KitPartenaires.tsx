import { useState } from "react";
import { Download } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import BoutonCopier from "@/components/kit/BoutonCopier";
import { btnPrimary, btnSecondary, container, h1Ligne, linkUnderline } from "@/lib/pds";
import { PAGES, PAGES_SEO, SITE_NAME, SITE_URL, breadcrumbLd } from "@/lib/seo";
import {
  COULEURS_KIT, EMAIL_KIT, INSTAGRAM_PDS, LIENS_KIT, LINKEDIN_PDS, MENTION_KIT, TEXTES_KIT, VERSIONS_KIT,
  construireZipKit, telechargerBlob, urlKit, useFichiersKit, type FichierKit,
} from "@/lib/kitPartenaires";

const FOND = { clair: "bg-white", sombre: "bg-encre", aucun: "bg-background" } as const;
const section = "mt-14 md:mt-20 pt-8 border-t-2 border-encre";
const h2 = "title-section text-[34px] sm:text-[44px]";

/** /kit-partenaires : logos, textes, liens et règles d'usage pour les structures partenaires. Aucun formulaire. */
const KitPartenaires = () => {
  const { data: fichiers = [], isLoading } = useFichiersKit();
  const [zip, setZip] = useState<{ etat: "repos" | "prepa" | "pret" | "echec"; blob?: Blob; nom?: string; message?: string }>({ etat: "repos" });
  const present = (nom: string): FichierKit | undefined => fichiers.find((f) => f.nom === nom);
  const versions = VERSIONS_KIT.map((v) => ({ ...v, dispo: v.formats.map((f) => present(`${v.id}.${f}`)).filter(Boolean) as FichierKit[] })).filter((v) => v.dispo.length > 0);
  const carre = present("PDS_logo_carre_bleu.png");

  const toutTelecharger = async () => {
    // Zip déjà prêt : téléchargement immédiat (certains navigateurs bloquent un téléchargement lancé après une attente)
    if (zip.etat === "pret" && zip.blob && zip.nom) return telechargerBlob(zip.blob, zip.nom);
    setZip({ etat: "prepa" });
    try {
      const z = await construireZipKit(fichiers);
      telechargerBlob(z.blob, z.nom);
      setZip({ etat: "pret", blob: z.blob, nom: z.nom, message: `Le zip est prêt (${z.nombre} fichier${z.nombre > 1 ? "s" : ""}). S'il ne s'est pas téléchargé, cliquez de nouveau sur le bouton.` });
    } catch (e) {
      setZip({ etat: "echec", message: e instanceof Error ? e.message : "Le zip n'a pas pu être préparé. Réessayez." });
    }
  };

  const jsonLd = [
    breadcrumbLd([{ name: "Accueil", path: "/" }, { name: "Kit partenaires", path: PAGES.kitPartenaires }]),
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${SITE_URL}/#organisation`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: carre ? urlKit(carre.nom, carre.maj) : `${SITE_URL}/favicon.png`,
      sameAs: [LINKEDIN_PDS, INSTAGRAM_PDS],
    },
  ];

  return (
    <>
      <SEOHead
        title={PAGES_SEO.kitPartenaires.title}
        description={PAGES_SEO.kitPartenaires.description}
        path={PAGES.kitPartenaires}
        image={carre ? urlKit(carre.nom, carre.maj) : undefined}
        jsonLd={jsonLd}
      />
      <Navbar />
      <main className="min-h-screen pt-16 md:pt-[76px] pb-20">
        <div className={`${container} pt-10 md:pt-14`}>
          <h1 className="title-page text-[52px] sm:text-[88px]">
            <span className="block">Kit partenaires</span>
            <span className="sr-only"> — </span>
            <span className={h1Ligne}>Les Podcasteur·euses du Sud</span>
          </h1>
          <p className="mt-4 text-lg max-w-[60ch]">Logos, textes et liens pour présenter l'association dans vos supports.</p>
          <div className="mt-6">
            <button type="button" onClick={toutTelecharger} disabled={isLoading || fichiers.length === 0 || zip.etat === "prepa"} className={btnPrimary}>
              <Download className="w-4 h-4" aria-hidden />
              {zip.etat === "prepa" ? "Préparation du zip…" : "Tout télécharger (.zip)"}
            </button>
            <p className="mt-2 text-sm text-muted-foreground min-h-[1.25rem]" role="status">
              {zip.message || (!isLoading && fichiers.length === 0 ? "Les logos arrivent bientôt sur cette page." : "")}
            </p>
          </div>

          <section aria-labelledby="kit-logos" className={section}>
            <h2 id="kit-logos" className={h2}>Logos</h2>
            {isLoading && <p className="mt-6 text-muted-foreground">Chargement des logos…</p>}
            {!isLoading && versions.length === 0 && (
              <p className="mt-6 max-w-[60ch]">Les logos arrivent bientôt sur cette page. En attendant, demandez-les à <a href={`mailto:${EMAIL_KIT}`} className={linkUnderline}>{EMAIL_KIT}</a>.</p>
            )}
            {versions.length > 0 && (
              <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {versions.map((v) => (
                  <li key={v.id} className="border-2 border-encre bg-surface flex flex-col">
                    <div className={`${FOND[v.fond]} border-b-2 border-encre aspect-[3/2] flex items-center justify-center p-6`}>
                      <img src={urlKit(v.dispo[0].nom, v.dispo[0].maj)} alt={v.alt} loading="lazy" className="max-w-full max-h-full object-contain" />
                    </div>
                    <div className="p-4 flex flex-col gap-3 flex-1">
                      <h3 className="font-bold text-[17px] leading-snug">{v.titre}</h3>
                      <div className="mt-auto flex flex-wrap gap-2">
                        {v.dispo.map((f) => {
                          const format = f.nom.split(".").pop()!.toUpperCase();
                          return (
                            <a key={f.nom} href={urlKit(f.nom, f.maj, true)} download={f.nom} className={`${btnSecondary} px-4`} aria-label={`Télécharger « ${v.titre} » en ${format}`}>
                              <Download className="w-4 h-4" aria-hidden />{format}
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <h3 className="title-section text-[24px] sm:text-[28px] mt-10">Couleurs</h3>
            <ul className="mt-4 grid gap-4 sm:grid-cols-3">
              {COULEURS_KIT.map((c) => (
                <li key={c.hex} className="border-2 border-encre bg-surface flex items-stretch">
                  <span aria-hidden className="w-20 shrink-0 border-r-2 border-encre" style={{ backgroundColor: c.hex }} />
                  <div className="p-3 flex flex-1 flex-wrap items-center justify-between gap-2">
                    <p className="leading-tight"><span className="block font-bold">{c.nom}</span><span className="font-mono text-sm">{c.hex}</span></p>
                    <BoutonCopier texte={c.hex} label="Copier" nom={`${c.nom} ${c.hex}`} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="kit-textes" className={section}>
            <h2 id="kit-textes" className={h2}>Textes de présentation</h2>
            <div className="mt-6 grid gap-5">
              {TEXTES_KIT.map((t) => (
                <article key={t.id} className="border-2 border-encre bg-surface p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-mono text-sm uppercase tracking-wide">{t.titre}</h3>
                    <BoutonCopier texte={t.paragraphes.join("\n\n")} nom={t.titre} />
                  </div>
                  <div className="mt-3 space-y-3 text-[17px] leading-relaxed max-w-[75ch]">
                    {t.paragraphes.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section aria-labelledby="kit-liens" className={section}>
            <h2 id="kit-liens" className={h2}>Mention et liens</h2>
            <div className="mt-6 border-2 border-encre bg-surface p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
              <p><span className="block font-mono text-sm uppercase tracking-wide text-muted-foreground">Mention type</span><span className="text-[19px] font-bold">{MENTION_KIT}</span></p>
              <BoutonCopier texte={MENTION_KIT} label="Copier la mention" />
            </div>
            <ul className="mt-5 border-t border-filet divide-y divide-filet border-b">
              {LIENS_KIT.map((l) => (
                <li key={l.nom} className="py-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <p className="min-w-0">
                    <span className="block font-bold">{l.nom}</span>
                    <a href={l.url} target={l.url.startsWith(SITE_URL) ? undefined : "_blank"} rel="noopener noreferrer" className="font-mono text-sm underline underline-offset-4 break-all">{l.affiche}</a>
                  </p>
                  <BoutonCopier texte={l.url} label="Copier le lien" nom={l.nom} />
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="kit-regles" className={section}>
            <h2 id="kit-regles" className={h2}>Règles d'usage</h2>
            <ul className="mt-6 space-y-3 text-[17px] leading-relaxed max-w-[75ch] list-disc pl-5 marker:text-accent">
              <li>Usage libre du logo, de la mention et des textes de cette page pour un partenariat en cours.</li>
              <li>
                Validation préalable pour tout support signé par les deux structures (visuel commun, communiqué, programme imprimé) ou tout texte qui fait parler l'association : envoyez-le à{" "}
                <a href={`mailto:${EMAIL_KIT}`} className={linkUnderline}>{EMAIL_KIT}</a>. Sans réponse sous 5 jours ouvrés, c'est validé.
              </li>
              <li>Ne pas déformer, recolorer ni recadrer le logo ; laisser un espace libre autour ; ne pas l'afficher à moins de 120 px de large à l'écran.</li>
              <li>Écrire le nom avec le point médian : « Podcasteur·euses ».</li>
            </ul>
          </section>

          <section aria-labelledby="kit-contact" className={section}>
            <h2 id="kit-contact" className={h2}>Contact</h2>
            <p className="mt-4 text-[19px]">
              Une question, un usage à valider : <a href={`mailto:${EMAIL_KIT}`} className={linkUnderline}>{EMAIL_KIT}</a>
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default KitPartenaires;
