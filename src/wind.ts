// Moving air: a light valley breeze, lift on the windward side of slopes, thermals over sunny ground, and gusts.
import { clamp, smooth, type V } from './flight';
export class Wind { dir: V = [.94, 0, -.34]; speed = 4; sun: V = [0, 1, 0]; on = true; constructor(private h: (x: number, z: number) => number) {}
  at(p: V, t: number, agl: number): V { if (!this.on) return [0, 0, 0]; const [x, y, z] = p, H = this.h, e = 45, gx = (H(x + e, z) - H(x - e, z)) / (2 * e), gz = (H(x, z + e) - H(x, z - e)) / (2 * e), s = this.speed * (.6 + .4 * smooth(0, 400, agl));
    const near = Math.exp(-agl / 170), rise = clamp((this.dir[0] * gx + this.dir[2] * gz) * this.speed, -2.5, 6) * near; // air pushed up or down by the slope
    const g = 1 / Math.hypot(gx, 1, gz), lit = clamp((-gx * this.sun[0] + this.sun[1] - gz * this.sun[2]) * g, 0, 1), cell = Math.sin(x * .011 + 1.3) * Math.sin(z * .013 + .4) + .5 * Math.sin(x * .023 - z * .019);
    const th = clamp(cell - .35, 0, 1) * lit * 3.4 * smooth(10, 90, agl) * smooth(1500, 500, agl); const a = .25 + .9 * near, n = (i: number) => Math.sin(t * (1.3 + i * .37) + x * .021 + i * 9) * .5 + Math.sin(t * (3.1 + i * .7) + z * .047 + y * .03 + i * 4) * .32 + Math.sin(t * (7.3 + i) + y * .09 + i) * .15;
    return [this.dir[0] * s + n(0) * a, rise + th + n(1) * a * .8, this.dir[2] * s + n(2) * a]; } }
