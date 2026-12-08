import { Link } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import { AdminOnglets, Panneau, useOnglet, type Onglet } from "@/components/admin/AdminOnglets";
import TableauBord from "@/components/admin/recensement/TableauBord";
import Fiches from "@/components/admin/recensement/Fiches";
import Reseaux from "@/components/admin/recensement/Reseaux";
import Exports from "@/components/admin/recensement/Exports";
import Reglages from "@/components/admin/recensement/Reglages";
import { CHEMIN_RECENSEMENT } from "@/lib/recensement";
import { useEtatRecensement, useFichesVisibles, useReseauxAdmin } from "@/lib/recensementAdmin";

/** Contenu rendu seulement une fois la personne reconnue admin par AdminLayout (les lectures ne partent pas avant). */
const Contenu = () => {
  const { data: fiches = [] } = useFichesVisibles();
  const { data: reseaux = [] } = useReseauxAdmin();
  const { data: etat } = useEtatRecensement();
  const onglets: Onglet[] = [
    { id: "tableau", label: "Tableau de bord" },
    { id: "fiches", label: "Fiches « Être visible »", compte: fiches.filter((f) => f.statut === "en_attente").length },
    { id: "reseaux", label: "Réseaux", compte: reseaux.filter((r) => r.statut === "en_attente").length },
    { id: "exports", label: "Exports CSV" },
    { id: "reglages", label: "Réglages" },
  ];
  const [courant, changer] = useOnglet(onglets);
  return (
    <>
      {etat && !etat.ouvert && (
        <p role="status" className="mb-5 border-2 border-encre bg-accent text-accent-foreground px-4 py-3 font-bold">
          Le questionnaire est fermé : plus aucune réponse n'est enregistrée. Il se rouvre dans l'onglet « Réglages ».
        </p>
      )}
      <AdminOnglets onglets={onglets} courant={courant} onChange={changer} label="Rubriques du recensement" />
      <Panneau id={courant}>
        {courant === "tableau" && <TableauBord />}
        {courant === "fiches" && <Fiches />}
        {courant === "reseaux" && <Reseaux />}
        {courant === "exports" && <Exports />}
        {courant === "reglages" && <Reglages />}
      </Panneau>
    </>
  );
};

/** Admin → On se compte : chiffres, fiches visibles, réseaux, exports et réglages du recensement. Réservé aux admins. */
const AdminRecensement = () => (
  <AdminLayout
    titre="On se compte"
    description={<>Le recensement du podcast indépendant. Page publique : <Link to={CHEMIN_RECENSEMENT} className="underline underline-offset-4">/recensement</Link>.</>}
  >
    <Contenu />
  </AdminLayout>
);

export default AdminRecensement;
