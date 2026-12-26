// Wingsuit flight model. No rendering code here, so it can be tested on its own.
// Body axes: R right, U out of the back, F towards the head. Angles in radians, SI units.
export type V = [number, number, number];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const add = (a: V, b: V, s = 1): V => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const mul = (a: V, s: number): V => [a[0] * s, a[1] * s, a[2] * s];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V) => Math.sqrt(dot(a, a));
export const norm = (a: V): V => mul(a, 1 / (len(a) || 1));
export const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x;
export const smooth = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const D = Math.PI / 180, G = 9.81, MASS = 86, AREA = 1.62;
export interface Input { pitch: number; roll: number; } // pitch +1 = pull (flare), -1 = dive; roll +1 = right
/** Lift and drag against angle of attack: about 2.6 to 1 at best glide, stalling past roughly 33 degrees. */
export function polar(a: number) { const s = smooth(32 * D, 46 * D, Math.abs(a)), x = clamp(a, -20 * D, 40 * D); const cl0 = .1 + 2.2 * x - 1.05 * Math.max(0, x - 14 * D) ** 1.6, cl = cl0 * (1 - s) + .55 * Math.sin(2 * a) * s, cd = (.105 + .3 * cl0 * cl0) * (1 - s) + (.15 + 1.05 * Math.sin(a) ** 2) * s; return { cl, cd, stall: s }; }
export class Flight {
  p: V = [0, 0, 0]; v: V = [0, 0, 0]; R: V = [1, 0, 0]; U: V = [0, 1, 0]; F: V = [0, 0, -1]; w: V = [0, 0, 0]; // w: pitch, yaw, roll rates
  t = 0; inflate = 0; alpha = 0; beta = 0; stall = 0; air = 0; g = 1; bank = 0; easy = true; stick: Input = { pitch: 0, roll: 0 };
  /** Stand on the edge facing a compass heading (degrees). */
  stand(p: V, heading: number) { const h = heading * D, f: V = [Math.sin(h), 0, -Math.cos(h)]; this.p = [...p]; this.v = [0, 0, 0]; this.F = norm(add([0, 1, 0], f, .12)); this.R = norm(cross(f, [0, 1, 0])); this.U = cross(this.R, this.F); this.w = [0, 0, 0]; this.t = 0; this.inflate = 0; this.alpha = this.beta = this.stall = this.air = this.bank = 0; this.g = 1; this.stick = { pitch: 0, roll: 0 }; this.fwd = f; }
  fwd: V = [0, 0, -1];
  jump() { this.v = add(mul(this.fwd, 4.2), [0, 1, 0], 1.1); }
  step(dt: number, input: Input, wind: V) {
    this.t += dt; const ease = 1 - Math.exp(-dt * 7), k = this.stick; k.pitch += (input.pitch - k.pitch) * ease; k.roll += (input.roll - k.roll) * ease;
    const rel = add(this.v, wind, -1), sp = len(rel), vh = norm(rel), rho = 1.225 * Math.exp(-this.p[1] / 9000), q = .5 * rho * sp * sp; this.air = sp;
    this.inflate += (smooth(7, 21, sp) - this.inflate) * (1 - Math.exp(-dt * 4.5));
    const a = this.alpha = Math.atan2(-dot(rel, this.U), dot(rel, this.F)), b = this.beta = sp > 2 ? Math.asin(clamp(dot(vh, this.R), -1, 1)) : 0; const c = polar(a); this.stall = c.stall * smooth(12, 22, sp);
    const S = AREA * (.42 + .58 * this.inflate), up = norm(cross(this.R, vh)), side = norm(cross(vh, up)); const fold = Math.abs(k.roll) * .05;
    let f = add(mul(up, q * S * c.cl * (.25 + .75 * this.inflate) * (1 - fold)), vh, -q * S * (c.cd + .35 * b * b + fold * .3)); f = add(f, side, -q * S * .55 * b); this.g = len(f) / (MASS * G);
    this.v = add(add(this.v, f, dt / MASS), [0, -G * dt, 0]); this.p = add(this.p, this.v, dt);
    // Steering. Control strength grows with air pressure; near standstill only body movement helps a little.
    const n = clamp(q / 1150, 0, 1.7), auth = .16 + n * .84; const sinB = clamp(-this.R[1], -1, 1), bank = this.bank = Math.atan2(sinB, this.U[1] >= 0 ? Math.sqrt(1 - sinB * sinB) : -Math.sqrt(1 - sinB * sinB)); const e = this.easy;
    let at = k.pitch >= 0 ? (10 + k.pitch * (e ? 15 : 34)) * D : (10 + k.pitch * (e ? 9 : 13)) * D;
    // A trained pilot damps the slow up-and-down swing without thinking; hands-off trim does the same.
    if (sp > 8) at += clamp((-20 * D - Math.asin(clamp(this.v[1] / (len(this.v) || 1), -1, 1))) * .55, -7 * D, 17 * D) * (1 - Math.abs(k.pitch)) * this.inflate;
    if (e) { at += Math.abs(Math.sin(bank)) * 7 * D * (k.pitch > -.3 ? 1 : 0); at = Math.min(at, 29 * D); at -= smooth(33, 24, sp) * 9 * D * this.inflate; }
    let pr = clamp((at - a) * 4.2, -2.4, 2.4) * Math.min(1, n * 1.6), rr: number, yr = b * 3.4 * Math.min(1.2, n * 1.4 + .08);
    if (n < .35) { const th = Math.asin(clamp(this.F[1], -1, 1)); pr += clamp((-24 * D - th) * 1.7, -1.7, 1.2) * (1 - n / .35); }
    if (e) rr = clamp((k.roll * 64 * D - bank) * 3.6, -2.6, 2.6) * Math.min(1, auth * 1.2); else { rr = k.roll * 1.9 * auth * (1 - .92 * smooth(45 * D, 75 * D, bank * Math.sign(k.roll))) + Math.sin(bank) * .10 * n * smooth(75 * D, 50 * D, Math.abs(bank)) - Math.sign(bank) * Math.max(0, Math.abs(bank) - 70 * D) * 3.2 * (1 - this.stall); /* the body balances itself while slow, and shallow banks settle slowly */ rr -= bank * (2.6 * Math.max(0, 1 - n / .45) + .3 * smooth(20 * D, 8 * D, Math.abs(bank))) * (1 - Math.abs(k.roll)); if (this.stall > .1) rr += this.stall * (1.5 * Math.sin(this.t * 1.7) + 2.2 * Math.sin(bank) + 1.2 * k.roll); }
    const lag = 1 - Math.exp(-dt * 9); this.w[0] += (pr - this.w[0]) * lag; this.w[1] += (yr - this.w[1]) * lag; this.w[2] += (rr - this.w[2]) * lag * .85;
    const [wp, wy, wr] = this.w; let F = this.F, U = this.U, R = this.R; const F2 = add(add(F, U, wp * dt), R, wy * dt), U2 = add(add(U, F, -wp * dt), R, wr * dt); this.F = norm(F2); this.R = norm(cross(this.F, U2)); this.U = cross(this.R, this.F);
  }
}
