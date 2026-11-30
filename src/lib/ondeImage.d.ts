// Les fonctions Deno utilisent un import npm: versionné ; les tests du site résolvent le même paquet via Vitest.
declare module 'npm:imagescript@1.3.0' {
  export { Image } from 'imagescript';
}
