// Physically based sky (Rayleigh, Mie, ozone, multiple scattering), computed once per sun position.
export type V3 = [number, number, number];
const RG = 6360e3, RT = 6460e3;
export const BR: V3 = [5.802e-6, 13.558e-6, 33.1e-6], HR = 8000, HM = 1200;
const OZ: V3 = [0.65e-6, 1.881e-6, 0.085e-6];
export const SUN: V3 = [15.9, 20, 20.7];
export const params = { mie: 1.0e-5, g: 0.8 };
const mExt = () => params.mie * 1.11;
const ext = (h: number, o: V3) => { const r = Math.exp(-h / HR), m = Math.exp(-h / HM) * mExt(), z = Math.max(0, 1 - Math.abs(h - 25e3) / 15e3); for (let i = 0; i < 3; i++) o[i] = BR[i] * r + m + OZ[i] * z; };
const ray = (r: number, mu: number, R: number) => { const d = r * r * (mu * mu - 1) + R * R; return d < 0 ? -1 : -r * mu + Math.sqrt(d); };
const hitG = (r: number, mu: number) => { const d = r * r * (mu * mu - 1) + RG * RG; if (d < 0 || mu >= 0) return -1; return -r * mu - Math.sqrt(d); };
const TW = 128, TH = 48; let tl = new Float32Array(0), ms = new Float32Array(0); const MS = 16;
function buildT() { tl = new Float32Array(TW * TH * 3); const e: V3 = [0, 0, 0];
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const h = 100e3 * (j / (TH - 1)) ** 2, r = RG + h + 1, s = i / (TW - 1) * 2 - 1, mu = Math.sign(s) * s * s; const t = hitG(r, mu) > 0 ? -1 : ray(r, mu, RT); const o: V3 = [0, 0, 0];
    if (t > 0) { let p = 0; const n = 48; for (let k = 0; k < n; k++) { const q = ((k + 1) / n) ** 2 * t, c = (p + q) / 2; ext(Math.max(0, Math.sqrt(r * r + c * c + 2 * r * mu * c) - RG), e); for (let c2 = 0; c2 < 3; c2++) o[c2] += e[c2] * (q - p); p = q; } }
    for (let c = 0; c < 3; c++) tl[(j * TW + i) * 3 + c] = t > 0 ? Math.exp(-o[c]) : 0; } }
export function trans(h: number, mu: number, o: V3) { const y = Math.sqrt(Math.max(0, Math.min(1, h / 100e3))) * (TH - 1), x = (Math.sign(mu) * Math.sqrt(Math.abs(mu)) * .5 + .5) * (TW - 1); const j = Math.min(TH - 2, y | 0), i = Math.min(TW - 2, x | 0), fx = x - i, fy = y - j, a = (j * TW + i) * 3, b = a + TW * 3;
  for (let c = 0; c < 3; c++) o[c] = (tl[a + c] * (1 - fx) + tl[a + 3 + c] * fx) * (1 - fy) + (tl[b + c] * (1 - fx) + tl[b + 3 + c] * fx) * fy; }
function buildMS() { ms = new Float32Array(MS * MS * 3); const e: V3 = [0, 0, 0], T: V3 = [0, 0, 0];
  for (let j = 0; j < MS; j++) for (let i = 0; i < MS; i++) { const h = 60e3 * (j / (MS - 1)) ** 2 + 10, r = RG + h, mus = i / (MS - 1) * 2 - 1, L = [0, 0, 0], F = [0, 0, 0]; const n = 48;
    for (let d = 0; d < n; d++) { const mu = 1 - 2 * (d + .5) / n, ph = d * 2.39996, cs = mu * mus + Math.sqrt(1 - mu * mu) * Math.sqrt(1 - mus * mus) * Math.cos(ph); const g = hitG(r, mu), t = g > 0 ? g : ray(r, mu, RT), od = [0, 0, 0], N = 14;
      for (let k = 0; k < N; k++) { const p = (k / N) ** 2 * t, q = ((k + 1) / N) ** 2 * t, c = (p + q) / 2, dt = q - p, r2 = Math.sqrt(r * r + c * c + 2 * r * mu * c), h2 = Math.max(0, r2 - RG); ext(h2, e); trans(h2, (r * mus + c * cs) / r2, T);
        for (let x = 0; x < 3; x++) { const s = BR[x] * Math.exp(-h2 / HR) + params.mie * Math.exp(-h2 / HM), a = Math.exp(-od[x] - e[x] * dt / 2); L[x] += a * s * T[x] * dt / (4 * Math.PI) / n; F[x] += a * s * dt / n; od[x] += e[x] * dt; } }
      if (g > 0) { trans(0, mus, T); for (let x = 0; x < 3; x++) L[x] += Math.exp(-od[x]) * T[x] * Math.max(0, mus) * .25 / Math.PI / n; } }
    for (let x = 0; x < 3; x++) ms[(j * MS + i) * 3 + x] = L[x] / (1 - Math.min(.95, F[x])); } }
export function multi(h: number, mu: number, o: V3) { const y = Math.sqrt(Math.max(0, Math.min(1, h / 60e3))) * (MS - 1), x = (mu * .5 + .5) * (MS - 1), j = Math.min(MS - 2, y | 0), i = Math.min(MS - 2, x | 0), fx = x - i, fy = y - j, a = (j * MS + i) * 3, b = a + MS * 3; for (let c = 0; c < 3; c++) o[c] = (ms[a + c] * (1 - fx) + ms[a + 3 + c] * fx) * (1 - fy) + (ms[b + c] * (1 - fx) + ms[b + 3 + c] * fx) * fy; }
export const LW = 192, LH = 128;
/** Sky radiance; row 0 is straight down, last row is the zenith, columns run with azimuth (0 = east, turning south). */
export function buildSky(sun: V3, camH: number) { if (!tl.length) { buildT(); buildMS(); }
  const o = new Float32Array(LW * LH * 4), r = RG + camH, e: V3 = [0, 0, 0], T: V3 = [0, 0, 0], M: V3 = [0, 0, 0], g = params.g;
  for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) { const v = (j + .5) / LH * 2 - 1, el = Math.sign(v) * v * v * Math.PI / 2, az = (i + .5) / LW * Math.PI * 2, mu = Math.sin(el), ce = Math.cos(el), cs = ce * Math.cos(az) * sun[0] + mu * sun[1] + ce * Math.sin(az) * sun[2];
    const pr = 3 / (16 * Math.PI) * (1 + cs * cs), pm = 3 / (8 * Math.PI) * (1 - g * g) * (1 + cs * cs) / ((2 + g * g) * (1 + g * g - 2 * g * cs) ** 1.5); const gh = hitG(r, mu), t = gh > 0 ? gh : ray(r, mu, RT), od = [0, 0, 0], L = [0, 0, 0], N = 28;
    for (let k = 0; k < N; k++) { const p = (k / N) ** 2 * t, q = ((k + 1) / N) ** 2 * t, c = (p + q) / 2, dt = q - p, r2 = Math.sqrt(r * r + c * c + 2 * r * mu * c), h = Math.max(0, r2 - RG), ms2 = (r * sun[1] + c * cs) / r2; ext(h, e); trans(h, ms2, T); multi(h, ms2, M); const dr = Math.exp(-h / HR), dm = Math.exp(-h / HM) * params.mie;
      for (let x = 0; x < 3; x++) { const s = (BR[x] * dr * pr + dm * pm) * T[x] + (BR[x] * dr + dm) * M[x]; L[x] += Math.exp(-od[x]) * s * (1 - Math.exp(-e[x] * dt)) / e[x]; od[x] += e[x] * dt; } }
    for (let x = 0; x < 3; x++) o[(j * LW + i) * 4 + x] = L[x] * SUN[x]; o[(j * LW + i) * 4 + 3] = 1; }
  return o; }
/** Irradiance on six axis-aligned faces: +x -x +y -y +z -z. Below the horizon counts as zero. */
export function ambientCube(sky: Float32Array) { const o = Array.from({ length: 6 }, () => [0, 0, 0] as V3);
  for (let j = LH / 2; j < LH; j++) { const v = (j + .5) / LH * 2 - 1, el = v * v * Math.PI / 2, dEl = 2 * v * Math.PI / 2 * 2 / LH, ce = Math.cos(el), se = Math.sin(el), dw = dEl * ce * Math.PI * 2 / LW; for (let i = 0; i < LW; i++) { const az = (i + .5) / LW * Math.PI * 2, d = [ce * Math.cos(az), se, ce * Math.sin(az)], p = (j * LW + i) * 4; for (let a = 0; a < 3; a++) { const f = d[a] > 0 ? a * 2 : a * 2 + 1, w = Math.abs(d[a]) * dw; for (let x = 0; x < 3; x++) o[f][x] += sky[p + x] * w; } } }
  return o; }
