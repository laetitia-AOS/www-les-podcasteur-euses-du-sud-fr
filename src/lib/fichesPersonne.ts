// Fiches d'une même personne (profil, podcasts, studio ou structure) : la même adresse e-mail les relie.
type FicheMinimale = {
  id: string;
  email: string | null;
  nom_podcast?: string | null;
  visible_sans_adhesion?: boolean | null;
};

const norm = (e: string | null | undefined) => (e || "").trim().toLowerCase();

/**
 * Seul le retrait du profil provisoire visible en attente d'adhésion retire aussi ses podcasts et son studio.
 * Un podcast, un studio ou le profil d'une personne déjà adhérente se retire toujours seul.
 */
export const fichesARetirer = <T extends FicheMinimale>(toutes: T[], fiche: T): string[] => {
  const profilEnAttente = fiche.visible_sans_adhesion === true && /^[—–\-.\s]+$/.test(fiche.nom_podcast || "");
  const e = norm(fiche.email);
  if (!profilEnAttente || !e) return [fiche.id];
  return [fiche.id, ...toutes.filter((f) => f.id !== fiche.id && norm(f.email) === e).map((f) => f.id)];
};
