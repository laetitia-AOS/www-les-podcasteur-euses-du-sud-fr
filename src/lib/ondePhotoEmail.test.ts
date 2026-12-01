import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  cheminEmail, cheminsEmail, fileReduction, photoEmail, photosDeLEmail, preparerPhotos, ORIGINALE_MAX, PHOTOS_PAS_PRETES,
  type OutilsPhoto,
} from '../../supabase/functions/_shared/onde-photo-email';

const JPG = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3]);
const outils = (o: Partial<OutilsPhoto>): OutilsPhoto => ({
  lireStockee: vi.fn(async () => null),
  produire: vi.fn(async () => JPG),
  stocker: vi.fn(async () => true),
  lireOriginale: vi.fn(async () => null),
  ...o,
});

describe('versions e-mail des photos gardées dans le stockage', () => {
  it('chemin déterministe dans « _email/ », vignette carrée suffixée « _c »', () => {
    expect(cheminEmail('1111/abc.jpg', false)).toBe('_email/1111/abc.jpg__l1120.jpg');
    expect(cheminEmail('depots/2222/x.png', true)).toBe('_email/depots/2222/x.png__l1120_c.jpg');
    expect(cheminsEmail('1111/abc.jpg')).toEqual(['_email/1111/abc.jpg__l1120.jpg', '_email/1111/abc.jpg__l1120_c.jpg']);
  });

  it('sert la version stockée sans réduire ni décoder', async () => {
    const o = outils({ lireStockee: vi.fn(async () => ({ corps: null, taille: '25373' })) });
    const p = await photoEmail(o);
    expect(p?.etat).toBe('stockee');
    expect(o.produire).not.toHaveBeenCalled();
    expect(o.stocker).not.toHaveBeenCalled();
    expect(o.lireOriginale).not.toHaveBeenCalled();
  });

  it('sans version stockée : réduit une fois puis stocke', async () => {
    const o = outils({});
    const p = await photoEmail(o);
    expect(p?.etat).toBe('produite');
    expect(o.produire).toHaveBeenCalledTimes(1);
    expect(o.stocker).toHaveBeenCalledWith(JPG);
  });

  it('réduction impossible : sert l\'originale de moins de 1 Mo plutôt qu\'une erreur', async () => {
    const petite = new Uint8Array(500_000);
    const p = await photoEmail(outils({ produire: async () => { throw new Error('saturé'); }, lireOriginale: async () => ({ octets: petite, type: 'image/jpeg' }) }));
    expect(p?.etat).toBe('originale');
  });

  it('réduction impossible et originale de 1 Mo ou plus : rien n\'est servi', async () => {
    const lourde = new Uint8Array(ORIGINALE_MAX);
    const p = await photoEmail(outils({ produire: async () => { throw new Error('saturé'); }, lireOriginale: async () => ({ octets: lourde, type: 'image/jpeg' }) }));
    expect(p).toBeNull();
  });

  it('stockage refusé : la photo réduite est servie mais n\'est pas comptée comme prête', async () => {
    const p = await photoEmail(outils({ stocker: async () => { throw new Error('refus'); } }));
    expect(p?.etat).toBe('non_stockee');
  });

  it('une seule réduction à la fois dans une instance, demandes identiques partagées', async () => {
    const file = fileReduction(60_000);
    let actives = 0, max = 0, appels = 0;
    const travail = async () => { appels++; actives++; max = Math.max(max, actives); await new Promise((r) => setTimeout(r, 5)); actives--; return JPG; };
    await Promise.all([file('a', travail), file('a', travail), file('b', travail), file('c', travail), file('d', travail)]);
    expect(max).toBe(1);
    expect(appels).toBe(4);
  });
});

describe('préparation des photos avant un test ou un envoi', () => {
  const MEDIA = 'https://abcd.supabase.co/functions/v1/onde-media/11111111-1111-1111-1111-111111111111';
  it('relève chaque photo de l\'e-mail une fois, sans le paramètre v', () => {
    const html = `<img src="${MEDIA}/a.jpg?l=1120&amp;v=abc"><img src="${MEDIA}/b.jpg?l=1120&amp;c=1&amp;v=abc"><img src="${MEDIA}/a.jpg?l=1120&amp;v=abc"><img src="https://www.les-podcasteur-euses-du-sud.fr/logo-pds-email.png">`;
    expect(photosDeLEmail(html)).toEqual([`${MEDIA}/a.jpg?l=1120`, `${MEDIA}/b.jpg?l=1120&c=1`]);
  });

  it('demande les photos une par une et signale celles qui ne sont pas stockées', async () => {
    let actives = 0, max = 0;
    const etats: Record<string, 'stockee' | 'produite' | 'originale'> = { a: 'stockee', b: 'produite', c: 'originale' };
    const bilan = await preparerPhotos(['a', 'b', 'c'], async (u) => {
      actives++; max = Math.max(max, actives);
      await new Promise((r) => setTimeout(r, 3));
      actives--;
      return etats[u];
    }, { pause: async () => {} });
    expect(max).toBe(1);
    expect(bilan).toEqual({ total: 3, prets: 2, manquantes: ['c'] });
  });

  it('réessaie une photo qui a échoué', async () => {
    let n = 0;
    const bilan = await preparerPhotos(['a'], async () => (++n === 1 ? null : 'produite'), { pause: async () => {} });
    expect(bilan.prets).toBe(1);
  });

  it('onde-envoi prépare les photos avant l\'e-mail de test, l\'envoi et la reprise', () => {
    const src = readFileSync('supabase/functions/onde-envoi/index.ts', 'utf8');
    const branche = (debut: string, fin: string) => src.slice(src.indexOf(debut), src.indexOf(fin, src.indexOf(debut)));
    const test = branche('if (action === "test")', 'resendEnvoyer(m');
    expect(test).toMatch(/await preparer\(numero, ctx\)[\s\S]*pasPretes/);
    const envoi = branche('if (action === "envoyer")', 'onde_envoi_demarrer');
    expect(envoi).toMatch(/await preparer\(numero, ctx\)[\s\S]*pasPretes/);
    const reprise = branche('// reprendre', 'await traiter(admin, b.id');
    expect(reprise).toMatch(/await preparer\(numero, ctx\)[\s\S]*pasPretes/);
    expect(PHOTOS_PAS_PRETES).toBe('Photos pas prêtes, réessaie dans une minute.');
  });

  it('onde-media lit la version stockée avant toute réduction', () => {
    const src = readFileSync('supabase/functions/onde-media/index.ts', 'utf8');
    expect(src.indexOf('lireStockee')).toBeLessThan(src.indexOf('imagescript'));
    expect(src).toContain('cheminEmail(objet, carre)');
  });
});
