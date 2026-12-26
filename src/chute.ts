// Parachute flight: pilot chute, opening, then a 21 m² ram-air canopy that is steered, braked and flared.
import { add, mul, cross, norm, len, dot, smooth, type V, type Input, type Flight } from './flight.ts';
const G = 9.81, MASS = 90, AREA = 21, D = Math.PI / 180, PULL = .55, FILL = 2.1;
export class Chute { t = 0; open = 0; brake = 0; dive = 0; turn = 0; bank = 0; head = 0; axis: V = [0, 1, 0]; load = 1; peak = 0; sink = 0; private held = 0; stalled = 0;
  constructor(f: Flight) { const h = Math.hypot(f.v[0], f.v[2]) > 2 ? f.v : f.fwd; this.head = Math.atan2(h[0], -h[2]); }
  get fwd(): V { return [Math.sin(this.head), 0, -Math.cos(this.head)]; }
  get right(): V { return [Math.cos(this.head), 0, Math.sin(this.head)]; }
  /** agl: height of the body centre above ground, used only by Easy mode's landing help. */
  step(f: Flight, dt: number, inp: Input, wind: V, agl: number) { this.t += dt;
    if (this.t < PULL) { f.step(dt, { pitch: 0, roll: 0 }, wind); this.axis = norm(mul(f.v, -1)); return; } // pilot chute out, lines stretching
    f.t += dt; const e = (r: number) => 1 - Math.exp(-dt * r), rel = add(f.v, wind, -1), sp = len(rel), vh: V = sp > .1 ? mul(rel, 1 / sp) : [0, -1, 0], q = .5 * 1.225 * Math.exp(-f.p[1] / 9000) * sp * sp;
    const o = this.open = Math.min(1, this.open + dt / FILL * (.7 + .6 * this.open)), on = smooth(.75, 1, o); let pull = Math.max(0, inp.pitch); if (f.easy && inp.pitch > -.3 && agl - .98 < 2.6) pull = 1; // Easy mode flares for you
    this.brake += (pull * on - this.brake) * e(5); this.dive += (Math.max(0, -inp.pitch) * on - this.dive) * e(3); this.turn += (inp.roll * on - this.turn) * e(3.2);
    this.held = !f.easy && this.brake > .93 && sp < 11 ? this.held + dt : Math.max(0, this.held - dt * 2); this.stalled += ((this.held > 2.5 ? 1 : 0) - this.stalled) * e(3);
    const b = this.brake, d = this.dive, w = Math.abs(this.turn), S = AREA * (.03 + .97 * o ** 2.4); let cl = (.60 + .62 * b - .17 * d) * (1 - .7 * this.stalled), cd = .235 + .25 * b * b - .03 * d + .05 * w + .5 * this.stalled; cl *= smooth(.2, 1, o); cd += (1 - o) * .85; const over = smooth(15, 26, sp); cl *= 1 - .75 * over; cd += .5 * over; // too fast: the canopy is still squashed and mostly brakes
    this.bank += (this.turn * (38 + 14 * d) * D - this.bank) * e(3.4); const R = this.right, up = norm(cross(R, vh)), side = norm(cross(vh, up)), lift = add(mul(up, Math.cos(this.bank)), side, Math.sin(this.bank)); let F = add(mul(lift, q * S * cl), vh, -q * S * cd); const mag = len(F), lim = 4.1 * MASS * G; if (mag > lim) F = mul(F, lim / mag); // the slider keeps the opening soft
    this.load = f.g = len(F) / (MASS * G); this.peak = Math.max(this.peak, this.load); f.v = add(add(f.v, F, dt / MASS), [0, -G * dt, 0]); f.p = add(f.p, f.v, dt); this.sink = -f.v[1];
    const hs = Math.hypot(rel[0], rel[2]); if (hs > 1.5) { let k = Math.atan2(rel[0], -rel[2]) - this.head; k = Math.atan2(Math.sin(k), Math.cos(k)); this.head += k * e(6 * smooth(1.5, 5, hs)); }
    this.axis = norm(add(this.axis, add(norm(F), this.axis, -1), e(3 + 3 * o))); // the body swings under the canopy
    this.body(f, e(1.2 + 4.5 * o)); f.air = sp; f.bank = this.bank; f.stall = 0; f.alpha = f.beta = 0; f.inflate += (.12 - f.inflate) * e(1.5); f.w = [0, 0, 0]; f.stick = { pitch: b - d, roll: this.turn }; f.fwd = this.fwd; }
  /** Turns the body so that it hangs along the lines, facing the way the canopy flies. */
  body(f: Flight, k: number) { const A = this.axis, F = norm(add(f.F, add(A, f.F, -1), k)), back = mul(this.fwd, -1); let U = add(f.U, add(back, f.U, -1), k); if (len(U) < .05) U = this.right; U = norm(add(U, F, -dot(U, F))); f.F = F; f.U = U; f.R = norm(cross(F, U)); f.U = cross(f.R, F); }
}
/** What kind of landing was it? */
export const judge = (sink: number, ground: number, flat: number, water: boolean): 'clean' | 'hard' | 'crash' => water || flat < .72 || sink > 6.4 || ground > 15 ? 'crash' : sink < 3 && ground < 11 && flat > .86 ? 'clean' : 'hard';

