import { describe, expect, it } from "vitest";
import { FICHIERS_KIT, TAILLE_MAX_KIT, VERSIONS_KIT, refusSvg, verifierFichierKit } from "../../supabase/functions/_shared/kit-partenaires";

const enc = (s: string) => new TextEncoder().encode(s);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const SVG = `<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 10 10"><defs><linearGradient id="g"><stop offset="0" stop-color="#1432A2"/></linearGradient><path id="p" d="M0 0h10v10z"/></defs><use href="#p" fill="url(#g)"/><use xlink:href="#p" style="fill:url('#g')"/></svg>`;

describe("kit partenaires : emplacements", () => {
  it("9 emplacements fixes : PNG et SVG pour 4 versions, PNG seul pour le carré", () => {
    expect(FICHIERS_KIT).toEqual([
      "PDS_logo_bleu_couleur.png", "PDS_logo_bleu_couleur.svg", "PDS_logo_blanc_couleur.png", "PDS_logo_blanc_couleur.svg",
      "PDS_logo_noir.png", "PDS_logo_noir.svg", "PDS_logo_blanc.png", "PDS_logo_blanc.svg", "PDS_logo_carre_bleu.png",
    ]);
    expect(VERSIONS_KIT.map((v) => v.fond)).toEqual(["clair", "sombre", "clair", "sombre", "aucun"]);
  });
});

describe("kit partenaires : contrôle des fichiers", () => {
  it("accepte un vrai PNG et un SVG propre, au bon emplacement", () => {
    expect(verifierFichierKit("PDS_logo_noir.png", PNG)).toEqual({ ok: true, mime: "image/png" });
    expect(verifierFichierKit("PDS_logo_noir.svg", enc(SVG))).toEqual({ ok: true, mime: "image/svg+xml" });
  });
  it("refuse un nom inconnu, un fichier vide ou de plus de 2 Mo", () => {
    expect(verifierFichierKit("autre.png", PNG).ok).toBe(false);
    expect(verifierFichierKit("../PDS_logo_noir.png", PNG).ok).toBe(false);
    expect(verifierFichierKit("PDS_logo_carre_bleu.svg", enc(SVG)).ok).toBe(false);
    expect(verifierFichierKit("PDS_logo_noir.png", new Uint8Array(0)).ok).toBe(false);
    const gros = new Uint8Array(TAILLE_MAX_KIT + 1); gros.set(PNG);
    expect(verifierFichierKit("PDS_logo_noir.png", gros).ok).toBe(false);
  });
  it("refuse un fichier dont le contenu ne correspond pas au type attendu", () => {
    expect(verifierFichierKit("PDS_logo_noir.png", enc(SVG)).ok).toBe(false);
    expect(verifierFichierKit("PDS_logo_noir.png", new Uint8Array([0xff, 0xd8, 0xff, 0xe0])).ok).toBe(false);
    expect(verifierFichierKit("PDS_logo_noir.svg", PNG).ok).toBe(false);
    expect(verifierFichierKit("PDS_logo_noir.svg", enc("<html><body>bonjour</body></html>")).ok).toBe(false);
  });
  it("refuse un SVG avec script, attribut « on…= » ou lien externe", () => {
    const dans = (x: string) => SVG.replace("</svg>", `${x}</svg>`);
    expect(refusSvg(SVG)).toBeNull();
    for (const mauvais of [
      dans("<script>alert(1)</script>"),
      dans("<SCRIPT src='x.js'/>"),
      dans('<rect onload="alert(1)"/>'),
      dans("<rect\nonclick = 'x()'/>"),
      dans('<a href="https://exemple.test"><rect/></a>'),
      dans('<a href="javascript:alert(1)"><rect/></a>'),
      dans('<image href="https://exemple.test/a.png"/>'),
      dans('<image xlink:href="data:image/svg+xml;base64,AAAA"/>'),
      dans("<use href=//exemple.test/a.svg#x />"),
      dans('<rect style="fill:url(https://exemple.test/a.svg#g)"/>'),
      dans("<style>@import url(https://exemple.test/a.css);</style>"),
      dans("<foreignObject><div/></foreignObject>"),
      SVG.replace("<svg", '<!DOCTYPE svg [<!ENTITY x SYSTEM "file:///etc/passwd">]><svg'),
    ]) {
      expect(refusSvg(mauvais), mauvais.slice(-90)).not.toBeNull();
      expect(verifierFichierKit("PDS_logo_noir.svg", enc(mauvais)).ok).toBe(false);
    }
  });
});
