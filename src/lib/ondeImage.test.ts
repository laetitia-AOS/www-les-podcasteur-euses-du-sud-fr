import { describe, expect, it } from 'vitest';
import { Image } from 'imagescript';
import { jpegEmail, PHOTO_EMAIL_MAX } from '../../supabase/functions/_shared/onde-image';

describe('photos e-mail légères', () => {
  it('compresse une grande photo JPEG sous 150 Ko, largeur maximale 1120', async () => {
    const image = new Image(1600, 1000);
    let x = 47;
    for (let i = 0; i < image.bitmap.length; i += 4) {
      x = (x * 1664525 + 1013904223) >>> 0;
      image.bitmap[i] = x & 255;
      image.bitmap[i + 1] = (x >>> 8) & 255;
      image.bitmap[i + 2] = (x >>> 16) & 255;
      image.bitmap[i + 3] = 255;
    }
    const original = await image.encodeJPEG(95);
    expect(original.length).toBeGreaterThan(150_000);
    const reduced = await jpegEmail(Image as never, original);
    expect(reduced.length).toBeLessThan(150_000);
    expect(PHOTO_EMAIL_MAX).toBe(150_000);
    const result = await Image.decode(reduced);
    expect(result.width).toBeLessThanOrEqual(1120);
    expect(result.height).toBeGreaterThan(0);
  });
  it('recadre une photo large en vignette carrée de 352 px, centrée', async () => {
    // Bandes : rouge à gauche, vert au centre, bleu à droite. Le recadrage centré ne garde que du vert.
    const image = new Image(1200, 400);
    for (let x = 1; x <= 1200; x++) {
      const couleur = x <= 400 ? 0xff0000ff : x <= 800 ? 0x00ff00ff : 0x0000ffff;
      for (let y = 1; y <= 400; y++) image.setPixelAt(x, y, couleur);
    }
    const vignette = await Image.decode(await jpegEmail(Image as never, await image.encodeJPEG(90), 352));
    expect([vignette.width, vignette.height]).toEqual([352, 352]);
    for (const [x, y] of [[20, 176], [176, 176], [330, 176]]) {
      const [r, v, b] = Image.colorToRGBA(vignette.getPixelAt(x, y));
      expect(v).toBeGreaterThan(200);
      expect(r).toBeLessThan(60);
      expect(b).toBeLessThan(60);
    }
  });
  it('laisse telle quelle la taille d\'une vignette déjà carrée de 352 px', async () => {
    const image = new Image(352, 352).fill(0x1530b8ff);
    const vignette = await Image.decode(await jpegEmail(Image as never, await image.encodeJPEG(90), 352));
    expect([vignette.width, vignette.height]).toEqual([352, 352]);
  });
  it('la fonction partagée ne charge aucune bibliothèque (la version npm fait planter la fonction serveur)', async () => {
    const { readFileSync } = await import('node:fs');
    expect(readFileSync('supabase/functions/_shared/onde-image.ts', 'utf8')).not.toMatch(/^import /m);
    expect(readFileSync('supabase/functions/onde-media/index.ts', 'utf8')).not.toContain('npm:imagescript');
  });
  it('ne renvoie jamais des octets originaux si le fichier est illisible', async () => {
    await expect(jpegEmail(Image as never, new Uint8Array([1, 2, 3]))).rejects.toThrow();
  });
});
