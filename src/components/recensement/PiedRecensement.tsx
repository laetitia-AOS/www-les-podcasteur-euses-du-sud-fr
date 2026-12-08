import { Link } from "react-router-dom";
import MentionDonnees from "./MentionDonnees";

/** Pied des pages du recensement, à la place du pied du site : la mention données et un lien discret vers l'accueil. */
const PiedRecensement = () => (
  <footer>
    <MentionDonnees />
    <p className="mt-6 text-sm text-muted-foreground">
      <Link to="/" className="inline-flex min-h-[44px] items-center underline underline-offset-4 hover:text-foreground">Site des Podcasteur·euses du Sud</Link>
    </p>
  </footer>
);

export default PiedRecensement;
