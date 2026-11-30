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
    const reduced = await jpegEmail(original);
    expect(reduced.length).toBeLessThan(150_000);
    expect(PHOTO_EMAIL_MAX).toBe(150_000);
    const result = await Image.decode(reduced);
    expect(result.width).toBeLessThanOrEqual(1120);
    expect(result.height).toBeGreaterThan(0);
  });
  it('ne renvoie jamais des octets originaux si le fichier est illisible', async () => {
    await expect(jpegEmail(new Uint8Array([1, 2, 3]))).rejects.toThrow();
  });
});
