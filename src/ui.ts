// Loading screen, start screen, results and settings. Everything the player reads or clicks outside the flight itself.
export type Quality = 'low' | 'medium' | 'high';
const Q = new URLSearchParams(location.search);
/** Phones and tablets: thumb controls and lighter pictures, because they have far less memory. */
export const phone = Q.get('touch') === '1' || (navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches);
export interface Prefs { quality: Quality; time: string; sky: string; easy: boolean; invert: boolean; cam: number; volume: number; fps: boolean; }
const KEY = 'wingsuit', $ = (i: string) => document.getElementById(i)!;
const load = (): Prefs => { const d: Prefs = { quality: phone ? 'low' : 'high', time: 'golden', sky: 'broken', easy: true, invert: false, cam: 0, volume: .8, fps: false }; try { return { ...d, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return d; } };
export const prefs = load(); const save = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch {} };
let total = 0, done = 0; const bar = (f: number) => { $('ridge').style.clipPath = `inset(0 ${(100 - f * 100).toFixed(1)}% 0 0)`; $('load').setAttribute('aria-valuenow', String(Math.round(f * 100))); };
/** Counts a download towards the loading line. */
export const track = <T>(p: Promise<T>): Promise<T> => { total++; return p.then(v => { done++; bar(.86 * done / total); return v; }); };
export const progress = bar;
export const failed = (m: string) => { $('load').classList.add('bad'); $('why').textContent = m; };
export const loaded = () => { bar(1); setTimeout(() => $('load').classList.add('gone'), 260); setTimeout(() => $('load').remove(), 1500); };
export interface Act { jump(): void; step(n: number): void; change(k: keyof Prefs): void; pause(open: boolean): void; click(): void; deploy(): void; again(): void; cam(): void; }
const OPTS: [keyof Prefs, string, [any, string][]][] = [
  ['quality', 'Graphics', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]],
  ['time', 'Time of day', [['sunrise', 'Sunrise'], ['morning', 'Morning'], ['midday', 'Midday'], ['golden', 'Golden'], ['evening', 'Evening'], ['moon', 'Moon']]],
  ['sky', 'Sky', [['clear', 'Clear'], ['broken', 'Clouds'], ['fog', 'Sea of fog'], ['overcast', 'Overcast']]],
  ['easy', 'Flying', [[true, 'Easy'], [false, 'Real']]],
  ['cam', 'Camera', [[0, 'Follow'], [1, 'Helmet'], [2, 'Film']]],
  ['invert', 'Pull down to', [[false, 'Climb'], [true, 'Dive']]],
  ['fps', 'Frame rate', [[false, 'Hide'], [true, 'Show']]]];
export class UI { open = false;
  constructor(private act: Act) { const box = $('opts'); for (const [k, name, list] of OPTS) { const row = document.createElement('div'); row.className = 'row' + (list.length > 3 ? ' wide' : ''); row.innerHTML = `<span>${name}</span><div class="seg" role="radiogroup" aria-label="${name}"></div>`; for (const [v, label] of list) { const b = document.createElement('button'); b.textContent = label; b.dataset.k = k; b.dataset.v = String(v); b.setAttribute('role', 'radio'); b.onclick = () => { this.set(k, v); act.click(); }; row.lastElementChild!.append(b); } box.append(row); if (k === 'quality') { const r = document.createElement('label'); r.className = 'row'; r.innerHTML = '<span>Sound</span><input id="vol" type="range" min="0" max="1" step=".01" aria-label="Sound volume">'; box.append(r); } }
    const vol = $('vol') as HTMLInputElement; vol.oninput = () => this.set('volume', +vol.value); /* acts the moment it is touched: a second finger makes no reliable click while the first one steers */ const press = (id: string, f: () => void) => { const b = $(id); b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); f(); }); b.addEventListener('click', e => { if (!e.detail) f(); }); }; press('gear', () => { this.toggle(); act.click(); }); press('chute', () => act.deploy()); press('again', () => act.again()); press('view', () => act.cam()); const touch = (v: boolean) => { document.body.dataset.touch = String(v); }; touch(phone); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touch(true); else if (!phone) touch(false); }, true); const full = $('full'); full.hidden = !document.fullscreenEnabled; full.onclick = () => { act.click(); (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })).catch(() => {}); }; $('close').onclick = () => { this.toggle(false); act.click(); }; $('shade').onclick = () => this.toggle(false); let was = prefs.volume || .8; $('mute').onclick = () => { if (prefs.volume) was = prefs.volume; this.set('volume', prefs.volume ? 0 : was); act.click(); };
    press('jump', () => act.jump()); $('prev').onclick = () => { act.step(-1); act.click(); }; $('next').onclick = () => { act.step(1); act.click(); };
    /* a clicked button must not swallow the next press of Space */ addEventListener('click', e => { const b = (e.target as HTMLElement).closest?.('button'); if (b && !this.open) b.blur(); }); addEventListener('keydown', e => { if (e.code === 'Escape' || (e.code === 'KeyO' && !e.repeat)) this.toggle(e.code === 'Escape' && !this.open ? undefined : !this.open); }); this.paint(); }
  toggle(v = !this.open) { this.open = v; document.body.dataset.panel = String(v); $('panel').toggleAttribute('inert', !v); if (v) $('close').focus({ preventScroll: true }); else (document.activeElement as HTMLElement)?.blur(); this.act.pause(v); }
  /** Changes a setting, remembers it and tells the game. */
  set<K extends keyof Prefs>(k: K, v: Prefs[K], tell = true) { prefs[k] = v; save(); this.paint(); if (tell) this.act.change(k); }
  private paint() { document.querySelectorAll<HTMLElement>('#opts button').forEach(b => b.setAttribute('aria-checked', String(String(prefs[b.dataset.k as keyof Prefs]) === b.dataset.v))); const v = $('vol') as HTMLInputElement; v.value = String(prefs.volume); v.style.setProperty('--v', prefs.volume * 100 + '%'); document.body.dataset.mute = String(!prefs.volume); $('hud').hidden = !prefs.fps; }
  get touch() { return document.body.dataset.touch === 'true'; }
  /** The ring under the steering thumb. */
  stick(org: [number, number] | null, at: [number, number]) { const s = $('stick'); s.dataset.on = String(!!org); if (!org) return; s.style.transform = `translate(${org[0]}px,${org[1]}px)`; $('knob').style.transform = `translate(${at[0] - org[0]}px,${at[1] - org[1]}px)`; }
  private said = '';
  /** One short line of help during the flight; empty hides it. */
  tip(s: string) { if (s === this.said) return; this.said = s; if (s) $('pull').textContent = s; document.body.dataset.tip = String(!!s); }
  /** Start screen: which edge this is. */
  spot(i: number, n: number, name: string, alt: number, drop: number) { $('count').textContent = `${i + 1} / ${n}`; $('title').textContent = name; $('facts').innerHTML = `<b>${alt.toLocaleString('en').replace(',', ' ')}</b> m high<i></i><b>${drop.toLocaleString('en').replace(',', ' ')}</b> m to the valley`; $('go').textContent = 'Jump'; }
  /** After a flight. */
  result(title: string, rows: [string, string][]) { $('count').textContent = 'Flight over'; $('title').textContent = title; $('facts').innerHTML = rows.map(([a, b]) => `<b>${a}</b> ${b}`).join('<i></i>'); $('go').textContent = 'Again'; }
}
