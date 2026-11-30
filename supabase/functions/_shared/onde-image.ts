// E-mails : une photo réduite et JPEG, toujours sous 150 Ko. Aucune image originale n'est servie en remplacement.
import { Image } from 'npm:imagescript@1.3.0';

export const PHOTO_EMAIL_MAX = 150_000;
export async function jpegEmail(bytes: Uint8Array): Promise<Uint8Array> {
  const image = await Image.decode(bytes);
  if (image.width > 1120) image.resize(1120, Image.RESIZE_AUTO);
  let jpg = await image.encodeJPEG(65);
  for (const qualite of [55, 45, 35]) {
    if (jpg.length < PHOTO_EMAIL_MAX) return jpg;
    jpg = await image.encodeJPEG(qualite);
  }
  // Une photo très détaillée peut encore dépasser la limite : diminuer ses dimensions plutôt que renvoyer l'originale.
  while (jpg.length >= PHOTO_EMAIL_MAX && image.width > 280) {
    image.resize(Math.round(image.width * 0.8), Image.RESIZE_AUTO);
    jpg = await image.encodeJPEG(55);
  }
  if (jpg.length >= PHOTO_EMAIL_MAX) throw new Error('La photo réduite reste trop lourde.');
  return jpg;
}
