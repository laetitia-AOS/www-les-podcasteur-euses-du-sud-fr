// E-mails : une photo réduite et JPEG, toujours sous 150 Ko. Aucune image originale n'est servie en remplacement.
// Ce fichier n'importe aucune bibliothèque : l'outil d'image est fourni par l'appelant, parce que la version « npm »
// d'imagescript charge des modules natifs qui font planter la fonction serveur au démarrage.

export const PHOTO_EMAIL_MAX = 150_000;
export const LARGEUR_MAX_EMAIL = 1120;

type ImageLue = {
  width: number;
  height: number;
  resize(largeur: number, hauteur: number): ImageLue;
  cover(largeur: number, hauteur: number): ImageLue;
  encodeJPEG(qualite?: number): Promise<Uint8Array>;
};
export type OutilImage = { decode(octets: Uint8Array): Promise<ImageLue>; RESIZE_AUTO: number };

/** « cote » : vignette carrée de ce côté, recadrée au centre (galerie en rangée). Sans « cote » : largeur ramenée à 1120 au plus. */
export async function jpegEmail(Image: OutilImage, bytes: Uint8Array, cote?: number): Promise<Uint8Array> {
  let image = await Image.decode(bytes);
  if (cote) {
    if (image.width !== cote || image.height !== cote) image = image.cover(cote, cote);
  } else if (image.width > LARGEUR_MAX_EMAIL) image = image.resize(LARGEUR_MAX_EMAIL, Image.RESIZE_AUTO);
  let jpg = await image.encodeJPEG(65);
  for (const qualite of [55, 45, 35]) {
    if (jpg.length < PHOTO_EMAIL_MAX) return jpg;
    jpg = await image.encodeJPEG(qualite);
  }
  // Une photo très détaillée peut encore dépasser la limite : diminuer ses dimensions plutôt que renvoyer l'originale.
  while (jpg.length >= PHOTO_EMAIL_MAX && image.width > 280) {
    image = image.resize(Math.round(image.width * 0.8), Image.RESIZE_AUTO);
    jpg = await image.encodeJPEG(55);
  }
  if (jpg.length >= PHOTO_EMAIL_MAX) throw new Error('La photo réduite reste trop lourde.');
  return jpg;
}
