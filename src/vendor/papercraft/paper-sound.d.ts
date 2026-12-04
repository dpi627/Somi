// Types for the parts of the vendored papercraft paper-sound.js that Somi uses.

export interface FlapVoicing {
  readonly [key: string]: number
}

export const FLAP_PRESETS: { readonly warm: FlapVoicing; readonly crisp: FlapVoicing; readonly soft: FlapVoicing }

export function hashSeed(...parts: Array<string | number>): number

export function flapParams(
  options: { size?: number; up?: boolean; seed?: number; lastSt?: number | null },
  voicing?: FlapVoicing,
): { st: number; pitch: number; dur: number; level: number; synthSeed: number }

/** One paper flap as a mono buffer peaking near 1; multiply by flapParams().level. Pure and seeded. */
export function synthFlap(
  options: { size?: number; up?: boolean; pitch?: number; dur?: number; seed?: number; air?: number; sr?: number },
  voicing?: FlapVoicing,
): Float32Array
