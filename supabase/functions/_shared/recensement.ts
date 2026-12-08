// « On se compte » — recensement du podcast indépendant.
// Questions, choix autorisés et nettoyage des envois : une seule liste pour le site, la fonction serveur et les tests.
// Aucune dépendance : ce fichier est lu par le navigateur, par Deno et par les tests.

export type Choix = { readonly v: string; readonly l: string };
export type Question = {
  /** Numéro affiché (Q1…Q23). */
  readonly n: string;
  /** Colonne de `recensement_reponses`. */
  readonly col: string;
  readonly titre: string;
  readonly type: "un" | "plusieurs";
  readonly choix: readonly Choix[];
  readonly max?: number;
  readonly requis?: boolean;
};

const c = (v: string, l: string): Choix => ({ v, l });

type Dep = readonly [code: string, nom: string];
export type Region = { readonly v: string; readonly l: string; readonly groupe: "metropole" | "outremer" | "autre"; readonly deps?: readonly Dep[] };

export const REGIONS: readonly Region[] = [
  { v: "auvergne-rhone-alpes", l: "Auvergne-Rhône-Alpes", groupe: "metropole", deps: [["01", "Ain"], ["03", "Allier"], ["07", "Ardèche"], ["15", "Cantal"], ["26", "Drôme"], ["38", "Isère"], ["42", "Loire"], ["43", "Haute-Loire"], ["63", "Puy-de-Dôme"], ["69", "Rhône"], ["73", "Savoie"], ["74", "Haute-Savoie"]] },
  { v: "bourgogne-franche-comte", l: "Bourgogne-Franche-Comté", groupe: "metropole", deps: [["21", "Côte-d'Or"], ["25", "Doubs"], ["39", "Jura"], ["58", "Nièvre"], ["70", "Haute-Saône"], ["71", "Saône-et-Loire"], ["89", "Yonne"], ["90", "Territoire de Belfort"]] },
  { v: "bretagne", l: "Bretagne", groupe: "metropole", deps: [["22", "Côtes-d'Armor"], ["29", "Finistère"], ["35", "Ille-et-Vilaine"], ["56", "Morbihan"]] },
  { v: "centre-val-de-loire", l: "Centre-Val de Loire", groupe: "metropole", deps: [["18", "Cher"], ["28", "Eure-et-Loir"], ["36", "Indre"], ["37", "Indre-et-Loire"], ["41", "Loir-et-Cher"], ["45", "Loiret"]] },
  { v: "corse", l: "Corse", groupe: "metropole", deps: [["2A", "Corse-du-Sud"], ["2B", "Haute-Corse"]] },
  { v: "grand-est", l: "Grand Est", groupe: "metropole", deps: [["08", "Ardennes"], ["10", "Aube"], ["51", "Marne"], ["52", "Haute-Marne"], ["54", "Meurthe-et-Moselle"], ["55", "Meuse"], ["57", "Moselle"], ["67", "Bas-Rhin"], ["68", "Haut-Rhin"], ["88", "Vosges"]] },
  { v: "hauts-de-france", l: "Hauts-de-France", groupe: "metropole", deps: [["02", "Aisne"], ["59", "Nord"], ["60", "Oise"], ["62", "Pas-de-Calais"], ["80", "Somme"]] },
  { v: "ile-de-france", l: "Île-de-France", groupe: "metropole", deps: [["75", "Paris"], ["77", "Seine-et-Marne"], ["78", "Yvelines"], ["91", "Essonne"], ["92", "Hauts-de-Seine"], ["93", "Seine-Saint-Denis"], ["94", "Val-de-Marne"], ["95", "Val-d'Oise"]] },
  { v: "normandie", l: "Normandie", groupe: "metropole", deps: [["14", "Calvados"], ["27", "Eure"], ["50", "Manche"], ["61", "Orne"], ["76", "Seine-Maritime"]] },
  { v: "nouvelle-aquitaine", l: "Nouvelle-Aquitaine", groupe: "metropole", deps: [["16", "Charente"], ["17", "Charente-Maritime"], ["19", "Corrèze"], ["23", "Creuse"], ["24", "Dordogne"], ["33", "Gironde"], ["40", "Landes"], ["47", "Lot-et-Garonne"], ["64", "Pyrénées-Atlantiques"], ["79", "Deux-Sèvres"], ["86", "Vienne"], ["87", "Haute-Vienne"]] },
  { v: "occitanie", l: "Occitanie", groupe: "metropole", deps: [["09", "Ariège"], ["11", "Aude"], ["12", "Aveyron"], ["30", "Gard"], ["31", "Haute-Garonne"], ["32", "Gers"], ["34", "Hérault"], ["46", "Lot"], ["48", "Lozère"], ["65", "Hautes-Pyrénées"], ["66", "Pyrénées-Orientales"], ["81", "Tarn"], ["82", "Tarn-et-Garonne"]] },
  { v: "pays-de-la-loire", l: "Pays de la Loire", groupe: "metropole", deps: [["44", "Loire-Atlantique"], ["49", "Maine-et-Loire"], ["53", "Mayenne"], ["72", "Sarthe"], ["85", "Vendée"]] },
  { v: "provence-alpes-cote-d-azur", l: "Provence-Alpes-Côte d'Azur", groupe: "metropole", deps: [["04", "Alpes-de-Haute-Provence"], ["05", "Hautes-Alpes"], ["06", "Alpes-Maritimes"], ["13", "Bouches-du-Rhône"], ["83", "Var"], ["84", "Vaucluse"]] },
  { v: "guadeloupe", l: "Guadeloupe", groupe: "outremer" },
  { v: "martinique", l: "Martinique", groupe: "outremer" },
  { v: "guyane", l: "Guyane", groupe: "outremer" },
  { v: "la-reunion", l: "La Réunion", groupe: "outremer" },
  { v: "mayotte", l: "Mayotte", groupe: "outremer" },
  { v: "polynesie-francaise", l: "Polynésie française", groupe: "outremer" },
  { v: "nouvelle-caledonie", l: "Nouvelle-Calédonie", groupe: "outremer" },
  { v: "saint-martin", l: "Saint-Martin", groupe: "outremer" },
  { v: "saint-barthelemy", l: "Saint-Barthélemy", groupe: "outremer" },
  { v: "saint-pierre-et-miquelon", l: "Saint-Pierre-et-Miquelon", groupe: "outremer" },
  { v: "wallis-et-futuna", l: "Wallis-et-Futuna", groupe: "outremer" },
  { v: "monaco", l: "Monaco", groupe: "autre" },
  { v: "etranger", l: "Étranger", groupe: "autre" },
];

export const GROUPES_REGIONS = [
  { groupe: "metropole", l: "France métropolitaine" },
  { groupe: "outremer", l: "Outre-mer" },
  { groupe: "autre", l: "Ailleurs" },
] as const;

export const regionLabel = (v?: string | null) => REGIONS.find((r) => r.v === v)?.l ?? "";
/** Départements proposés pour une région : seulement là où il y en a plusieurs. */
export const departementsDe = (region?: string | null): readonly Dep[] => REGIONS.find((r) => r.v === region)?.deps ?? [];

/** Régions orientées vers les Podcasteur·euses du Sud. */
export const REGIONS_PDS = ["provence-alpes-cote-d-azur", "corse", "monaco"] as const;

export const Q_REGION: Question = { n: "Q5", col: "region", titre: "Ta région de résidence", type: "un", requis: true, choix: REGIONS.map((r) => c(r.v, r.l)) };

const Q = {
  roles: { n: "Q1", col: "roles", titre: "Quel(s) rôle(s) as-tu ?", type: "plusieurs", requis: true, choix: [c("auteur", "Auteur/autrice (écriture)"), c("realisateur", "Réalisateur/réalisatrice"), c("producteur", "Producteur/productrice"), c("animateur", "Animateur/animatrice"), c("technicien", "Technicien·ne (montage, mixage)"), c("autre", "Autre")] },
  anciennete: { n: "Q2", col: "anciennete", titre: "Depuis quand fais-tu du podcast ?", type: "un", choix: [c("moins_1_an", "Moins d'1 an"), c("1_3_ans", "1-3 ans"), c("3_5_ans", "3-5 ans"), c("plus_5_ans", "Plus de 5 ans")] },
  age: { n: "Q3", col: "age", titre: "Ta tranche d'âge", type: "un", choix: [c("moins_25", "Moins de 25"), c("25_34", "25-34"), c("35_44", "35-44"), c("45_54", "45-54"), c("55_plus", "55 et plus")] },
  genre: { n: "Q4", col: "genre", titre: "Tu es", type: "un", choix: [c("femme", "Une femme"), c("homme", "Un homme"), c("non_binaire_autre", "Non-binaire ou autre"), c("sans_reponse", "Je préfère ne pas répondre")] },
  lieu: { n: "Q7", col: "lieu_enregistrement", titre: "Où enregistres-tu principalement ?", type: "un", choix: [c("chez_moi", "Chez moi"), c("studio_perso", "Studio perso"), c("studio_loue", "Studio loué"), c("lieu_partage", "Lieu partagé (tiers-lieu, radio asso, médiathèque)"), c("mobilite", "En mobilité")] },
  cadres: { n: "Q8", col: "cadres", titre: "Dans quel cadre exerces-tu ?", type: "plusieurs", choix: [c("autoentrepreneur", "Régime des autoentrepreneurs"), c("societe", "Société (numéro Siren)"), c("association", "Association"), c("salarie", "Salarié·e (convention collective, accord d'entreprise)"), c("intermittent", "Intermittent·e"), c("benevole", "Bénévole, sans statut"), c("autre", "Autre")] },
  activite: { n: "Q9", col: "activite_principale", titre: "Le podcast est-il ton activité principale ?", type: "un", choix: [c("oui", "Oui"), c("secondaire_remuneree", "Non, activité secondaire rémunérée"), c("benevole", "Non, activité bénévole")] },
  heures: { n: "Q10", col: "heures_mois", titre: "Combien d'heures par mois consacres-tu au podcast ?", type: "un", choix: [c("moins_10", "Moins de 10"), c("10_30", "10-30"), c("30_60", "30-60"), c("plus_60", "Plus de 60")] },
  diffusion: { n: "Q11", col: "diffusion", titre: "Mode de diffusion", type: "un", choix: [c("natif", "Podcast natif"), c("replay", "Podcast replay"), c("les_deux", "Les deux")] },
  nb: { n: "Q12", col: "nb_podcasts", titre: "Combien de podcasts actifs portes-tu ?", type: "un", choix: [c("1", "1"), c("2_3", "2-3"), c("4_plus", "4 et plus")] },
  format: { n: "Q13", col: "format", titre: "Format", type: "un", choix: [c("series", "Séries"), c("unitaires", "Unitaires"), c("les_deux", "Les deux")] },
  genres: { n: "Q14", col: "genres", titre: "Genres", type: "plusieurs", choix: [c("interview", "Interview/talk"), c("documentaire", "Documentaire"), c("fiction", "Fiction sonore"), c("chronique", "Chronique"), c("information", "Information"), c("educatif", "Éducatif"), c("divertissement", "Divertissement"), c("autre", "Autre")] },
  clients: { n: "Q15", col: "clients", titre: "Pour qui produis-tu ?", type: "plusieurs", choix: [c("propre", "Ton propre podcast"), c("marque", "Une marque ou entreprise"), c("collectivite", "Une collectivité ou institution"), c("association", "Une association"), c("media", "Un média ou une radio"), c("studio", "Un studio de production")] },
  sources: { n: "Q16", col: "revenus_sources", titre: "En 2026, quelles ont été tes sources de revenus liées au podcast ?", type: "plusieurs", choix: [c("droits_auteur", "Droits d'auteur"), c("salaire", "Salaire"), c("prime_ecriture", "Prime à l'écriture"), c("pige", "Pige"), c("ogc", "Rémunération des OGC (SCAM, SACD)"), c("facture", "Facture"), c("sponsoring", "Sponsoring/publicité"), c("dons", "Dons/abonnements d'auditeurs"), c("subventions", "Subventions"), c("aucune", "Aucune")] },
  montant: { n: "Q17", col: "revenu_montant", titre: "En 2026, combien le podcast t'a-t-il rapporté ?", type: "un", choix: [c("0", "0 €"), c("moins_1000", "Moins de 1 000 €"), c("1000_5000", "1 000-5 000 €"), c("5000_15000", "5 000-15 000 €"), c("15000_30000", "15 000-30 000 €"), c("plus_30000", "Plus de 30 000 €"), c("sans_reponse", "Je préfère ne pas répondre")] },
  part: { n: "Q18", col: "revenu_part", titre: "Quelle part de ton revenu total cela représente-t-il ?", type: "un", choix: [c("0", "0 %"), c("moins_25", "Moins de 25 %"), c("25_50", "25-50 %"), c("50_75", "50-75 %"), c("plus_75", "Plus de 75 %")] },
  ogc: { n: "Q19", col: "ogc", titre: "Es-tu adhérent·e d'un OGC (SCAM, SACD) ?", type: "un", choix: [c("oui", "Oui"), c("non", "Non"), c("ne_sait_pas", "Je ne sais pas ce que c'est")] },
  aide: { n: "Q20", col: "aide_publique", titre: "As-tu déjà demandé une aide publique pour ton podcast ?", type: "un", choix: [c("jamais", "Jamais"), c("obtenue", "Oui, obtenue"), c("refusee", "Oui, refusée"), c("en_cours", "Demande en cours")] },
  aupres: { n: "Q21", col: "aide_aupres", titre: "Si oui, auprès de qui ?", type: "plusieurs", choix: [c("region", "Région"), c("drac", "DRAC"), c("departement", "Département"), c("ville", "Ville"), c("cnc", "CNC"), c("autre", "Autre")] },
  besoins: { n: "Q22", col: "besoins", titre: "Tes 3 besoins prioritaires", type: "plusieurs", max: 3, choix: [c("financement", "Financement"), c("formation", "Formation"), c("studio", "Studio/matériel"), c("diffusion", "Diffusion/visibilité"), c("juridique", "Juridique/droits"), c("reseau", "Mise en réseau"), c("audience", "Mesure d'audience"), c("tarifs", "Tarifs/rémunération")] },
  membre: { n: "Q23", col: "reseau_membre", titre: "Fais-tu partie d'un réseau ou d'un collectif de podcasteurs ?", type: "un", choix: [c("non", "Non"), c("oui", "Oui")] },
} as const satisfies Record<string, Question>;

export const QUESTIONS = Q;

/** Les 6 étapes (après la question préalable Q0). Le département (Q6) et les champs libres sont dessinés à part. */
export const ETAPES: ReadonlyArray<{ readonly titre: string; readonly questions: readonly Question[] }> = [
  { titre: "Toi et le podcast", questions: [Q.roles, Q.anciennete, Q.age, Q.genre] },
  { titre: "Territoire", questions: [Q_REGION, Q.lieu] },
  { titre: "Statut", questions: [Q.cadres, Q.activite, Q.heures] },
  { titre: "Production", questions: [Q.diffusion, Q.nb, Q.format, Q.genres, Q.clients] },
  { titre: "Économie", questions: [Q.sources, Q.montant, Q.part, Q.ogc] },
  { titre: "Besoins", questions: [Q.aide, Q.aupres, Q.besoins, Q.membre] },
];

/** Toutes les questions à choix, dans l'ordre (sert au nettoyage et aux tests). */
export const TOUTES: readonly Question[] = ETAPES.flatMap((e) => e.questions);

export const MAX_RESEAU_NOM = 200;
export const MAX_COMMENTAIRE = 1000;
/** Champ piège des formulaires : invisible, donc rempli seulement par un robot. */
export const CHAMP_PIEGE = "site_web";

export type Reponse = Record<string, string | string[] | null>;
export type Resultat<T> = { ok: true; donnees: T } | { ok: false; erreur: string };

const estObjet = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);

/** Texte libre : sans balise ni caractère de contrôle, espaces resserrés, longueur bornée. */
export const nettoyerTexte = (x: unknown, max: number): string | null => {
  if (typeof x !== "string") return null;
  // deno-lint-ignore no-control-regex
  const t = x.replace(/[<>\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max).trim();
  return t || null;
};

const RE_EMAIL = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/;
export const nettoyerEmail = (x: unknown): string | null => {
  if (typeof x !== "string") return null;
  const e = x.trim().toLowerCase();
  return e.length <= 255 && RE_EMAIL.test(e) ? e : null;
};

/** Lien d'écoute : http ou https seulement, sans espace ni guillemet. */
export const nettoyerLien = (x: unknown): string | null => {
  if (typeof x !== "string") return null;
  const l = x.trim();
  if (l.length > 500 || !/^https?:\/\/[^\s<>"'`\\]+$/i.test(l)) return null;
  try {
    const u = new URL(l);
    return (u.protocol === "http:" || u.protocol === "https:") && u.hostname.includes(".") ? l : null;
  } catch { return null; }
};

export const nettoyerTelephone = (x: unknown): string | null | undefined => {
  if (x === undefined || x === null || x === "") return null;
  if (typeof x !== "string") return undefined;
  const t = x.trim();
  if (!t) return null;
  return /^[0-9+ ().-]{6,30}$/.test(t) ? t : undefined;
};

/** Réponse au questionnaire : seuls les choix prévus passent ; toute valeur inconnue fait refuser l'envoi. */
export const nettoyerReponse = (brut: unknown): Resultat<Reponse> => {
  if (!estObjet(brut)) return { ok: false, erreur: "Réponse illisible." };
  const d: Reponse = {};
  for (const q of TOUTES) {
    const x = brut[q.col];
    const codes = q.choix.map((ch) => ch.v);
    if (q.type === "un") {
      if (x === undefined || x === null || x === "") d[q.col] = null;
      else if (typeof x === "string" && codes.includes(x)) d[q.col] = x;
      else return { ok: false, erreur: `Réponse non prévue à la question ${q.n}.` };
    } else {
      if (x === undefined || x === null) d[q.col] = [];
      else if (Array.isArray(x) && x.every((v) => typeof v === "string" && codes.includes(v))) {
        const uniques = [...new Set(x as string[])];
        if (q.max && uniques.length > q.max) return { ok: false, erreur: `${q.max} choix au maximum à la question ${q.n}.` };
        d[q.col] = uniques;
      } else return { ok: false, erreur: `Réponse non prévue à la question ${q.n}.` };
    }
    if (q.requis && (!d[q.col] || (d[q.col] as string | string[]).length === 0)) return { ok: false, erreur: `La question ${q.n} est obligatoire.` };
  }
  // Q6 : un département de la région choisie, sinon rien
  const dep = brut.departement;
  if (dep === undefined || dep === null || dep === "") d.departement = null;
  else if (typeof dep === "string" && departementsDe(d.region as string).some(([code]) => code === dep)) d.departement = dep;
  else return { ok: false, erreur: "Ce département ne correspond pas à la région choisie." };
  // Q21 n'a de sens que si une aide a été demandée
  if (!d.aide_publique || d.aide_publique === "jamais") d.aide_aupres = [];
  d.reseau_nom = d.reseau_membre === "oui" ? nettoyerTexte(brut.reseau_nom, MAX_RESEAU_NOM) : null;
  d.commentaire = nettoyerTexte(brut.commentaire, MAX_COMMENTAIRE);
  return { ok: true, donnees: d };
};

export type Visible = { nom: string; nom_podcast: string; lien_ecoute: string; region: string; email: string; telephone: string | null };

export const nettoyerVisible = (brut: unknown): Resultat<Visible> => {
  if (!estObjet(brut)) return { ok: false, erreur: "Formulaire illisible." };
  const nom = nettoyerTexte(brut.nom, 120);
  const nom_podcast = nettoyerTexte(brut.nom_podcast, 160);
  const lien_ecoute = nettoyerLien(brut.lien_ecoute);
  const email = nettoyerEmail(brut.email);
  const telephone = nettoyerTelephone(brut.telephone);
  const region = typeof brut.region === "string" && REGIONS.some((r) => r.v === brut.region) ? brut.region : null;
  if (!nom) return { ok: false, erreur: "Indique ton nom." };
  if (!nom_podcast) return { ok: false, erreur: "Indique le nom de ton podcast." };
  if (!lien_ecoute) return { ok: false, erreur: "Le lien d'écoute doit être une adresse complète, qui commence par https://." };
  if (!region) return { ok: false, erreur: "Choisis ta région." };
  if (!email) return { ok: false, erreur: "Adresse e-mail invalide." };
  if (telephone === undefined) return { ok: false, erreur: "Numéro de téléphone invalide." };
  if (brut.consentement !== true) return { ok: false, erreur: "Coche la case d'accord pour envoyer le formulaire." };
  return { ok: true, donnees: { nom, nom_podcast, lien_ecoute, region, email, telephone } };
};

export const nettoyerResultats = (brut: unknown): Resultat<{ email: string }> => {
  if (!estObjet(brut)) return { ok: false, erreur: "Formulaire illisible." };
  const email = nettoyerEmail(brut.email);
  if (!email) return { ok: false, erreur: "Adresse e-mail invalide." };
  if (brut.consentement !== true) return { ok: false, erreur: "Coche la case d'accord pour recevoir les résultats." };
  return { ok: true, donnees: { email } };
};

export type Reseau = {
  nom: string; portee: "regionale" | "nationale"; regions: string[]; ville: string | null; lien: string; relation: "anime" | "connait";
  contact_nom: string | null; contact_email: string | null; contact_telephone: string | null;
};

/** Formulaire « Ajoute ton réseau » : le contact n'est demandé, et gardé, que pour la personne qui anime le réseau. */
export const nettoyerReseau = (brut: unknown): Resultat<Reseau> => {
  if (!estObjet(brut)) return { ok: false, erreur: "Formulaire illisible." };
  const nom = nettoyerTexte(brut.nom, 160);
  if (!nom) return { ok: false, erreur: "Indique le nom du réseau." };
  // Réseau national : « France entière », aucune liste de régions n'est gardée.
  if (brut.portee !== undefined && brut.portee !== "regionale" && brut.portee !== "nationale") return { ok: false, erreur: "Précise si le réseau est national ou régional." };
  const portee = brut.portee === "nationale" ? "nationale" : "regionale";
  const codes = REGIONS.map((r) => r.v);
  const r = portee === "nationale" ? [] : brut.regions;
  if (!Array.isArray(r) || (portee === "regionale" && r.length === 0)) return { ok: false, erreur: "Choisis au moins une région couverte par le réseau." };
  if (!r.every((v) => typeof v === "string" && codes.includes(v))) return { ok: false, erreur: "Une région n'est pas dans la liste." };
  const regions = [...new Set(r as string[])];
  // Lien obligatoire (site, Instagram ou LinkedIn) : sans lui, l'équipe ne peut pas vérifier le réseau.
  const lienBrut = typeof brut.lien === "string" ? brut.lien.trim() : "";
  if (!lienBrut) return { ok: false, erreur: "Indique le lien du réseau : son site, son Instagram ou son LinkedIn." };
  const lien = nettoyerLien(lienBrut);
  if (!lien) return { ok: false, erreur: "Le lien doit être une adresse complète, qui commence par https://." };
  const relation = brut.relation === "anime" || brut.relation === "connait" ? brut.relation : null;
  if (!relation) return { ok: false, erreur: "Précise si tu animes ce réseau ou si tu le connais." };
  const ville = nettoyerTexte(brut.ville, 120);
  if (relation === "connait") return { ok: true, donnees: { nom, portee, regions, ville, lien, relation, contact_nom: null, contact_email: null, contact_telephone: null } };
  const contact_nom = nettoyerTexte(brut.contact_nom, 120);
  const contact_email = nettoyerEmail(brut.contact_email);
  const contact_telephone = nettoyerTelephone(brut.contact_telephone);
  if (!contact_nom) return { ok: false, erreur: "Indique ton nom pour qu'on puisse te recontacter." };
  if (!contact_email) return { ok: false, erreur: "Adresse e-mail invalide." };
  if (contact_telephone === undefined) return { ok: false, erreur: "Numéro de téléphone invalide." };
  return { ok: true, donnees: { nom, portee, regions, ville, lien, relation, contact_nom, contact_email, contact_telephone } };
};

/** Paramètre ?reseau= : un identifiant simple, sinon rien. La base décide ensuite s'il correspond à un réseau connu. */
export const relaisPropre = (x: unknown): string | null => {
  if (typeof x !== "string") return null;
  const s = x.trim().toLowerCase();
  return /^[a-z0-9][a-z0-9-]{0,59}$/.test(s) ? s : null;
};

export const SITE_RECENSEMENT = "https://www.les-podcasteur-euses-du-sud.fr";
export const CHEMIN_RECENSEMENT = "/recensement";
export const CHEMIN_QUESTIONNAIRE = "/recensement/questionnaire";

/** Lien à partager : la page du recensement, avec le même réseau relais que la personne. */
export const lienPartage = (relais?: string | null): string => {
  const r = relaisPropre(relais);
  return `${SITE_RECENSEMENT}${CHEMIN_RECENSEMENT}${r ? `?reseau=${r}` : ""}`;
};

export const messagePartage = (relais?: string | null): string =>
  `Salut, je viens de répondre au recensement des producteurs et productrices de podcasts. C'est anonyme et ça prend 8-9 minutes. Le but : que la filière ait enfin des chiffres pour défendre nos besoins auprès des financeurs. Plus on est nombreux, plus ça pèse. Tu peux le faire et le passer à ton tour ? ${lienPartage(relais)}`;

export const CONSENTEMENT_VISIBLE =
  "J'accepte que les Podcasteur·euses du Sud affichent le nom de mon podcast, sa région et son lien d'écoute après validation, et transmettent mes coordonnées au réseau de podcasteurs de ma région (Les Podcasts des Outre-mer si je vis en Outre-mer). Mes coordonnées ne sont jamais publiées.";
export const CONSENTEMENT_RESULTATS =
  "J'accepte que les Podcasteur·euses du Sud m'écrivent à cette adresse pour m'envoyer les résultats du recensement.";
