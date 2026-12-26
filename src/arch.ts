// The rock arch across the canyon: a real solid, so you can fly under it.
import * as THREE from 'three/webgpu';
import { Fn, positionGeometry, normalGeometry, varying, normalize, vec4, length, float } from './tsl';
import { U, type N } from './shared'; import type { Terrain } from './terrain';

export function arch(d: { pos: Float32Array; nor: Float32Array; ix: Uint32Array }, t: Terrain) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(d.nor, 3)); g.setIndex(new THREE.BufferAttribute(d.ix, 1)); g.computeBoundingSphere();
  const m = new THREE.NodeMaterial(); m.side = THREE.DoubleSide; const p = varying(positionGeometry, 'aP') as N, n = varying(normalGeometry, 'aN') as N, r = varying(positionGeometry.sub(U.cam), 'aR') as N; m.fragmentNode = Fn(() => vec4(t.rock(p.toVar(), normalize(n).toVar(), r.toVar(), float(.38)).min(4000), length(r)))(); return new THREE.Mesh(g, m); }
