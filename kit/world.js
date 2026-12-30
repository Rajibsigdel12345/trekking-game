// Places every model along the chosen trail. The lists themselves are in src/trails/south.js and north.js.
import * as THREE from 'three';
import { trail, useTrail, height, rawHeight, pathX, pathY, BRIDGES, bridgeAt, pads, smooth, fbm, groundChunk, groundMaterial, massifMesh, moraineMesh, CHUNK } from './terrain.js';
import { wind } from './models.js';

export const altitude = t => { const A = trail.altitudes; for (let i = 1; i < A.length; i++) if (t <= A[i][0]) { const [a, b] = [A[i - 1], A[i]]; return b[1] + (a[1] - b[1]) * (b[0] - Math.max(t, A[0][0])) / (b[0] - a[0]); } return A[A.length - 1][1]; };
export const place = t => trail.place(t);

const SIZE = { house_a: [8.7, 7.4], house_b: [7.1, 7], house_c: [10.9, 7.6], lodge_blue: [14.6, 7.1], lodge_teal: [9.6, 7.1], lodge_red: [16.6, 7.1], hut_wood: [7.8, 4.4], tea_stall: [4, 3], stone_lodge: [11, 6.2], tin_toilet: [2.4, 1.8], khangsar_a: [9, 7], khangsar_b: [7.5, 6.5], khangsar_c: [11.5, 7], gumba: [14, 8.5], lodge_green: [12.4, 5.4], lodge_glass_blue: [16.4, 6.6], lodge_glass_pink: [13.4, 6.6], lodge_glass_gold: [11.4, 6.6], stone_hall: [11.5, 4.4] };
export const MODEL_NAMES = ['house_a', 'house_b', 'house_c', 'lodge_blue', 'lodge_teal', 'lodge_red', 'chorten', 'shrine', 'suspension_bridge', 'long_bridge', 'rock_overhang', 'doko', 'firewood', 'bench', 'abc_sign', 'nabc_sign', 'hut_wood', 'tent_orange', 'tent_yellow', 'log_bridge', 'cairn', 'wood_bridge', 'falls_cliff', 'grass_droop', 'falls_sign', 'boulder_pale_a', 'boulder_pale_b', 'birch_a', 'birch_b', 'stone_lodge', 'tent_ridge_yellow', 'tent_ridge_green', 'tin_toilet', 'tea_stall', 'flag_shrine', 'lake_sign', 'river_intake', 'khangsar_a', 'khangsar_b', 'khangsar_c', 'darchor_white', 'darchor_blue', 'darchor_multi', 'stupa_row', 'gumba', 'old_chorten', 'lodge_green', 'lodge_glass_blue', 'lodge_glass_pink', 'lodge_glass_gold', 'picnic_set', 'bin_orange', 'power_pole', 'gabion', 'retain_wall', 'stone_culvert', 'fork_sign', 'shree_sign', 'camp_map', 'steel_bridge', 'cliff_a', 'cliff_b', 'hoodoo_a', 'hoodoo_b', 'hoodoo_c', 'crag_a', 'crag_b', 'rail_concrete', 'snow_pole', 'view_platform', 'stone_hall', 'flag_cairn', 'juniper', 'tilicho_sign', 'slide_sign', 'dry_wall', 'bamboo', 'fern_a', 'fern_b', 'grass_tuft', 'tussock', 'marigold', 'shrub', 'far_pine', 'far_fir', 'far_rhodo', 'boulder_a', 'boulder_b', 'boulder_c', 'boulder_big', 'boulder_alpine', 'slab_a', 'slab_b', 'slab_c', 'slab_d', 'edge_a', 'edge_b', 'pine_a', 'pine_b', 'fir_a', 'rhodo_a', 'rhodo_b'];

const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const M4 = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));

export class World {
  constructor(scene, models, quality) { this.parent = scene; this.scene = new THREE.Group(); scene.add(this.scene); this.m = models; this.q = quality; this.chunks = []; this.boxes = []; this.water = { value: 0 }; this.own = []; }
  async build(base, tick = async () => {}) {
    if (!trail) await useTrail('south');
    const { scene, m, q } = this, T = trail; pads.length = 0;
    this.buildings = T.buildings.map(e => { const [n, t, d] = e, face = T.faceCamp(e);
      const x = pathX(t) + d, z = -t, rot = face ? Math.atan2(pathX(face[0]) - x, face[1] - z) : d > 0 ? -Math.PI / 2 : Math.PI / 2, [w, l] = SIZE[n];
      return { n, t, d, x, z, rot, w, l, y: Math.abs(d) < 12 ? pathY(t) + .12 : rawHeight(x, z) + .3 };
    });
    for (const b of this.buildings) pads.push({ x: b.x, z: b.z, w: b.w + .6, l: b.l + 1.6, y: b.y, rot: b.rot, paved: Math.abs(b.d) < 12 });
    const things = T.things.map(([n, t, d, rot = 0, box, lift = 0, pad, tilt]) => ({ n, t, d, rot, box, lift, pad, tilt, x: pathX(t) + d, z: -t, y: pathY(t) + lift }));
    for (const o of things) if (Array.isArray(o.pad)) pads.push({ x: o.x, z: o.z, rot: o.rot, w: o.pad[0], l: o.pad[1], y: o.y - Math.min(o.lift, .1), paved: o.n === 'shrine' });
    const far = await massifMesh(base, q.massif); scene.add(far); await tick('Raising the mountains');
    const ground = await groundMaterial(base, q.ground, far.material.map); await tick('Laying the ground'); this.own.push(far.material.map, far.material.normalMap, far.material, ground, ...ground.userData.textures);

    for (const b of this.buildings) { const o = m.one(b.n); o.position.set(b.x, b.y, b.z); o.rotation.y = b.rot; scene.add(o); b.o = o; this.boxes.push(b); }
    const put = (n, x, y, z, r = 0, box) => { const o = m.one(n); o.position.set(x, y, z); o.rotation.y = r; scene.add(o); if (box) this.boxes.push({ x, z, rot: r, w: box[0], l: box[1] }); return o; };
    for (const o of things) { const g = put(o.n, o.x, o.pad || Math.abs(o.d) < 1.2 ? o.y : height(o.x, o.z) + o.lift, o.z, o.rot, o.box); if (o.tilt) g.rotation.x = Math.atan2(pathY(o.t + 7) - pathY(o.t), 7); }
    for (const b of BRIDGES) put(b.model, pathX(b.t0 + b.length / 2), pathY(b.t0), -b.t0);
    for (const [t, d, n, r] of T.props) { const x = pathX(t) + d; put(n, x, height(x, -t) + (n === 'bench' ? .02 : 0), -t, r, n === 'bench' ? [1.9, .8] : null); }
    if (T.moraine) scene.add(moraineMesh(ground, T.moraine)); this.hang(); this.wires(T.wires); this.wires(T.wires2); this.flags(); this.streams(); await tick('Building the villages');

    const { T_MIN } = T, n = Math.ceil((T.T_MAX - T_MIN) / CHUNK);
    for (let i = 0; i < n; i++) { this.chunk(T_MIN + i * CHUNK, ground); if (i % 3 === 2) await tick('Planting the forest', (i + 1) / n); }
  }
  dispose() {   // free the memory before building the other trail
    const shared = new Set(Object.values(this.m.items).flat().map(p => p.geometry));
    this.scene.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose(); }); for (const x of this.own) x.dispose(); this.parent.remove(this.scene);
  }
  blocked(x, z, margin = 1.5) { return pads.some(p => { const dx = x - p.x, dz = z - p.z; if (Math.abs(dx) + Math.abs(dz) > 26) return false; const c = Math.cos(p.rot), s = Math.sin(p.rot); return Math.abs(dx * c - dz * s) < p.w / 2 + margin && Math.abs(dx * s + dz * c) < p.l / 2 + margin; }); }
  chunk(t0, ground) {
    const T = trail, { T_MIN, villageAt, stairs, road, forestAt, gorge } = T, { m, q } = this, r = rng(t0 * 91 + 7), G = new THREE.Group(), near = new THREE.Group(), trees = new THREE.Group(), farT = new THREE.Group(), mid = new THREE.Group(), L = {}, add = (k, x) => (L[k] ??= []).push(x);
    const R = (a, b) => a + (b - a) * r(), pick = a => a[r() * a.length | 0], onBridge = t => !!bridgeAt(t, 2), slope = t => Math.abs(pathY(t + .5) - pathY(t - .5));
    G.add(groundChunk(t0, ground));
    // stone steps and laid slabs
    for (let t = t0; t < t0 + CHUNK; t += .46) {
      if (onBridge(t) || t > T.slabs[1] || t < T.slabs[0] || T.gaps?.some(g => t > g[0] && t < g[1])) continue; const s = slope(t), village = villageAt(t) > .5, st = stairs(t) > .5, keep = T.keep(t, s); if (r() > +keep) continue;
      const yaw = -Math.atan((pathX(t + 1) - pathX(t - 1)) / 2), W = village ? 2.3 : st ? 2.05 : 1.75; let x = -W / 2;
      while (x < W / 2 - .15) { const w = Math.min(R(.45, .85), W / 2 - x + .05); if (r() < (village || st ? 1 : .93)) add('slab_' + pick('abcd'), M4(pathX(t) + x + w / 2, pathY(t) + (s > .1 ? .03 : -.005) + R(-.012, .012), -t + R(-.02, .02), yaw + R(-.05, .05) + (r() < .5 ? Math.PI : 0), w * .98, 1, R(.47, .56), R(-.02, .02), R(-.02, .02))); x += w; }
    }
    for (const P of T.sidePaths ?? []) for (let i = 1; i < P.length; i++) {   // stone steps on side paths
      const [a, b] = P[i - 1], [c, e] = P[i], len = Math.hypot(c - a, e - b), yaw = Math.atan2(-(e - b), c - a);
      for (let k = 0; k < len; k += .5) { const u = k / len, t = a + (c - a) * u, d = b + (e - b) * u; if (t < t0 || t >= t0 + CHUNK || Math.abs(d) < 1.1) continue; for (const q of [-.42, .42]) { const x = pathX(t) + d + Math.cos(yaw) * q, z = -t - Math.sin(yaw) * q; add('slab_' + pick('abcd'), M4(x, height(pathX(t) + d, -t) + .05 + R(-.02, .02), z, yaw + R(-.08, .08), R(.8, .92), 1.1, R(.5, .58), R(-.02, .02), R(-.02, .02))); } }
    }
    // models repeated along the path: railings, walls, wire baskets, poles, tall flags
    for (const [n, a, b, step, d] of T.rows ?? []) for (let t = a; t < b - .01; t += step) {
      if (t < t0 || t >= t0 + CHUNK) continue; const x = pathX(t) + d, run = step < 3 && !/darchor|pole/.test(n), x1 = pathX(t + step) + d, y = Math.abs(d) < 2.5 ? pathY(t) : height(x, -t), y1 = Math.abs(d) < 2.5 ? pathY(t + step) : height(x1, -t - step), flat = Math.hypot(x1 - x, step);
      if (run) add('O:' + n, new THREE.Matrix4().makeBasis(new THREE.Vector3(step / flat, 0, (x1 - x) / flat), new THREE.Vector3(0, 1, 0), new THREE.Vector3((x - x1) / step, (y - y1) / step, 1)).setPosition(x, y, -t)); else add('O:' + n, M4(x, y, -t, /darchor/.test(n) ? R(-.5, .3) : 0, R(.94, 1.06)));
    }
    for (const [names, a, b, d0, d1, count, s0, s1, turn] of T.scatter ?? []) { const c = rng(a * 7 + d0 * 13 + count); for (let i = 0; i < count; i++) { const t = a + c() * (b - a), d = d0 + c() * (d1 - d0), nm = names[c() * names.length | 0], s = s0 + c() * (s1 - s0), ry = turn ?? c() * 6; if (t < t0 || t >= t0 + CHUNK || this.wet(t, d) || onBridge(t) && Math.abs(d) < 8) continue; const x = pathX(t) + d; if (this.blocked(x, -t, .6)) continue; add((/hoodoo|crag/.test(nm) ? 'O:' : 'M:') + nm, M4(x, height(x, -t) - (/hoodoo/.test(nm) ? .6 * s : /crag/.test(nm) ? 2 : .05), -t, ry, s)); } }
    // stones wedged along the path edge
    for (let t = t0; t < t0 + CHUNK; t += .62) for (const s of [-1, 1]) { if (onBridge(t) || t > T.edges[1] || t < T.edges[0] || T.gaps?.some(g => t > g[0] && t < g[1]) || r() < T.edgeSkip(t)) continue; const x = pathX(t) + s * R(1.05, 1.4) * (villageAt(t) > .5 ? 1.2 : 1); add('edge_' + pick('ab'), M4(x, height(x, -t) + R(.02, .12), -t, R(0, 6), R(.3, .62), R(.22, .42), R(.26, .42))); }
    // low walls in the village
    for (let t = t0; t < t0 + CHUNK; t += 2) { if (!T.walls(t)) continue; const x = pathX(t) - 1.85; if (!this.blocked(x, -t, .3)) { add('dry_wall', M4(x, pathY(t) - .28, -t, Math.PI / 2 - Math.atan((pathX(t + 1) - pathX(t - 1)) / 2))); if (r() < .55) add('marigold', M4(x - .75, height(x - .75, -t - .5) + R(-.05, .2), -t - .5, R(0, 6), R(.8, 1.35))); } const x2 = pathX(t) + R(1.9, 2.6); if (!this.blocked(x2, -t, .1) && r() < .6) add('marigold', M4(x2, height(x2, -t), -t, R(0, 6), R(.7, 1.25))); }
    // rocks
    const high = T.highAt(t0); const nr = T.rocks ? Math.round(T.rocks(t0 + CHUNK / 2) * (q.plants > 300 ? 1 : .55)) : high ? 26 : 13; for (let i = 0; i < nr; i++) { const t = t0 + r() * CHUNK, d = (r() < .5 ? -1 : 1) * (1.9 + r() ** 1.7 * 30), x = pathX(t) + d; if (onBridge(t) || this.blocked(x, -t) || (villageAt(t) > .5 && r() < .7) || road(t) && Math.abs(d) < 5) continue; const s = Math.max(.25, r() ** (T.rocks ? 4 : 3) * (T.rockSize ? T.rockSize(t) : high ? 4 : 3)); if (Math.abs(d) < 1.4 + s * .7 || this.wet(t, d)) continue; add(high ? 'boulder_alpine' : s > 1.3 ? 'boulder_big' : 'boulder_' + pick('abc'), M4(x, height(x, -t) - s * .12, -t, R(0, 6), s * R(.8, 1.2), s * R(.7, 1.1), s, R(-.2, .2), R(-.2, .2))); }
    // pale, water-worn boulders in the river beds
    for (const [a, b, d0, d1, n, size] of T.boulders ?? []) for (let i = 0; i < n; i++) { const t = a + r() * (b - a), d = d0 + r() * (d1 - d0), s = size * (.45 + r() ** 2.2 * 2.4), ry = r() * 6, k = r() < .6 ? 'a' : 'b'; if (t < t0 || t >= t0 + CHUNK || T.boulderFree?.(t, d)) continue; const x = pathX(t) + d; add('boulder_pale_' + k, M4(x, height(x, -t) - s * .1, -t, ry, s, s * .95, s, (ry % .3) - .15, (ry % .2) - .1)); }
    // undergrowth
    const near_ = (count, k, spread, fn, lo = 1.35) => { for (let i = 0; i < count; i++) { const t = t0 + r() * CHUNK, d = (r() < .5 ? -1 : 1) * (lo + r() ** 1.8 * spread), x = pathX(t) + d; if (onBridge(t) || this.blocked(x, -t, .2) || t > T.plantEnd || this.wet(t, d) || road(t) > .5 && Math.abs(d) < 2.9) continue; const p = fn(t, d); if (r() > p) continue; add(typeof k === 'function' ? k() : k, M4(x, height(x, -t), -t, R(0, 6), R(.65, 1.35))); } };
    const forest = forestAt;
    if (T.ferns !== 0) near_(q.plants * .55, () => 'fern_' + pick('ab'), 13, t => forest(t) * .95); near_(q.plants, 'grass_tuft', 15, T.grassAt); near_(q.plants * 1.1, 'tussock', 26, T.tussockAt);
    for (let i = 0; i < q.plants * .3; i++) { const t = t0 + r() * CHUNK, d = (r() < .5 ? -1 : 1) * (2.4 + r() ** 1.2 * 42), x = pathX(t) + d, l = -d; if (T.bare?.(t, d) || onBridge(t) && Math.abs(d) < 3 || t > T.shrubEnd || (l > gorge(t) - 6 && l < gorge(t) + 13) || this.blocked(x, -t, .6) || r() < T.shrubThin(t) || (villageAt(t) > .5 && r() < .5) || road(t) && Math.abs(d) < 5) continue; add('M:shrub', M4(x, height(x, -t), -t, R(0, 6), R(.6, 1.9))); }
    if (T.cliff && t0 < T.cliff[1] && t0 + CHUNK > T.cliff[0]) for (let i = 0; i < 260; i++) { const t = Math.max(T.cliff[0], t0) + r() * CHUNK, l = 34 + r() * 60, x = pathX(t) - l; if (t < t0 + CHUNK && t < T.cliff[1]) add(r() < .55 ? 'M:shrub' : 'M:grass_tuft', M4(x, height(x, -t) - .15, -t, R(0, 6), R(1, 2.8))); }
    // trees: close-up models near the path, flat pictures further away
    const kinds = t => T.kinds(t, pick, r), solo = k => k !== 'bamboo' && k !== 'birch';
    const tree = (t, d, k, close) => { const x = pathX(t) + d, y = height(x, -t) - .1, s = R(.72, 1.18), ry = R(0, 6); if (close) { const nm = k === 'bamboo' ? 'bamboo' : k === 'fir' ? 'fir_a' : k + '_' + pick('ab'); (this._t ??= {}), add('T:' + nm, M4(x, y, -t, ry, s)); if (solo(k)) add('N:far_' + k, M4(x, y, -t, ry, s)); } else if (solo(k)) add('F:far_' + k, M4(x, y, -t, ry, s * R(.85, 1.1))); };
    for (let i = 0; i < q.trees; i++) { const t = t0 + r() * CHUNK, sgn = r() < .5 ? -1 : 1, d = sgn * (3 + r() ** 1.25 * 30), x = pathX(t) + d, l = -d; if (t > T.treeEnd || t < T_MIN + 10 || road(t) && Math.abs(d) < 6 || (l > gorge(t) - 7 && l < gorge(t) + 14) || onBridge(t) && Math.abs(d) < 5 || this.blocked(x, -t, 2) || T.noTree(t, d) || (villageAt(t) > .5 && r() < .72) || r() < T.treeThin(t)) continue; const k = kinds(t); if (Math.abs(d) < 4.2 && k === 'rhodo') continue; tree(t, d, k, true); }
    for (let i = 0; i < q.far; i++) { const t = t0 + r() * CHUNK, d = (r() < .5 ? -1 : 1) * (34 + r() ** 1.3 * 260), x = pathX(t) + d; if (t > T.farEnd || r() < T.farThin(t) || fbm(x * .02, t * .02, 3) < -.22 || (villageAt(t) > .5 && Math.abs(d) < 60 && r() < .5) || T.noTree(t, d)) continue; tree(t, d, kinds(t), false); }
    for (const k in L) { const [p, nm] = k.includes(':') ? k.split(':') : ['', k]; const g = m.many(nm, L[k], { shadow: p === 'T' || p === 'O' && !/crag/.test(nm) || /dry|boulder|edge|marigold/.test(nm), receive: p !== 'F' && p !== 'N' }); if (T.tint?.[nm]) for (const o of g.children) { const c = new THREE.Color(...T.tint[nm]); for (let i = 0; i < o.count; i++) o.setColorAt(i, c); } if (p === 'T') trees.add(g); else if (p === 'N') farT.add(g); else if (p === 'F' || p === 'O' && /hoodoo|crag/.test(nm)) G.add(g); else if (p === 'M' || p === 'O' || /boulder|dry/.test(nm)) mid.add(g); else near.add(g); }
    G.add(near, mid, trees, farT); this.scene.add(G); this.chunks.push({ t: t0 + CHUNK / 2, G, near, mid, trees, farT });
  }
  wet(t, d) { return !!trail.bare?.(t, d) || !!trail.lakes?.some(L => L.box ? Math.abs(t - L.t) < L.rt + 2 && Math.abs(d - L.d) < L.rd + 2 : Math.hypot((t - L.t) / L.rt, (d - L.d) / L.rd) < 1.1); }
  hang() {   // plants fixed to a rock model, listed in the model's own space
    const H = trail.clumps; if (!H) return; const host = this.scene.children.find(o => o.name === H.model); host.updateMatrixWorld(true);
    const list = H.list.slice(0, this.q.plants > 300 ? 3100 : 1500).map(([x, y, z, a, k]) => M4(x, y, z, a, k * (1 + ((x * 3.7 + y * 9.1) % 1 + 1) % 1 * .55), k * (.75 + ((x * 7.3 + y * 3.1) % 1 + 1) % 1 * .55), k * 1.05).premultiply(host.matrixWorld)), g = this.m.many(H.plant, list, { shadow: true }), tint = trail.tint?.[H.plant];
    for (const o of g.children) for (let i = 0; i < o.count; i++) { const v = .72 + ((i * 37) % 100) / 100 * .55, w = ((i * 61) % 100) / 100; o.setColorAt(i, new THREE.Color(tint[0] * v, tint[1] * v * (1 - w * .10), tint[2] * v * (1 - w * .28))); }
    this.scene.add(g);
  }
  wires(P) {   // power poles joined by three sagging wires
    if (!P) return; const at = P.map(([t, d]) => { const x = pathX(t) + d; return new THREE.Vector3(x, height(x, -t), -t); }), mat = new THREE.LineBasicMaterial({ color: '#2a2c30' }), yaw = i => { const a = at[Math.max(0, i - 1)], b = at[Math.min(at.length - 1, i + 1)]; return Math.atan2(-(b.x - a.x), -(b.z - a.z)); }; this.own.push(mat);
    at.forEach((p, i) => { const o = this.m.one('power_pole'); o.position.copy(p); o.rotation.y = yaw(i); this.scene.add(o); if (!i) return; for (const [w, h] of [[-.75, 6.85], [.75, 6.85], [0, 7.4]]) { const e = j => at[j].clone().add(new THREE.Vector3(Math.cos(yaw(j)) * w, h, -Math.sin(yaw(j)) * w)), a = e(i - 1), b = e(i), q = []; for (let k = 0; k <= 16; k++) { const u = k / 16, v = a.clone().lerp(b, u); v.y -= 4 * .9 * u * (1 - u); q.push(v); } this.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(q), mat)); } });
  }
  flags() {
    const lines = [], cols = ['#23539B', '#DAD7CD', '#B02A2C', '#2F7A46', '#D9A82B'].map(c => new THREE.Color(c)), V = (t, d, h) => { const x = pathX(t) + d; return new THREE.Vector3(x, (Math.abs(d) < 3 ? pathY(t) : height(x, -t)) + h, -t); }, poles = [];
    const ln = (a, b, sag = .7, pole = 3) => { lines.push([V(...a), V(...b), sag]); if (pole & 1) poles.push(a); if (pole & 2) poles.push(b); };
    for (const f of trail.flags) ln(...f);
    const pos = [], col = [], sway = [], idx = [];
    for (const [a, b, sag] of lines) {
      const n = Math.max(4, Math.round(a.distanceTo(b) / .34)), at = u => a.clone().lerp(b, u).setY(a.y + (b.y - a.y) * u - 4 * sag * u * (1 - u));
      for (let i = 0; i < n; i++) { const p0 = at((i + .05) / n), p1 = at((i + .95) / n), c = cols[i % 5], f = .8 + .2 * Math.sin(i * 7.3), base = pos.length / 3; for (let r = 0; r <= 2; r++) for (let k = 0; k <= 2; k++) { const p = p0.clone().lerp(p1, k / 2); pos.push(p.x, p.y - r * .14, p.z); col.push(c.r * f, c.g * f, c.b * f); sway.push(r / 2, i * 1.7 + k * .9); } for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) { const q = base + r * 3 + k; idx.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); } }
      const pts = []; for (let i = 0; i <= 24; i++) pts.push(at(i / 24)); this.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), this.cord ??= new THREE.LineBasicMaterial({ color: '#b9b3a4' })));
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 2)); g.setIndex(idx); g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .9 });
    mat.onBeforeCompile = s => { s.uniforms.uWind = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 sway;uniform float uWind;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat sw=sin(uWind*3.1+sway.y)*.09+sin(uWind*1.3+sway.y*.23)*.10+.05;transformed.x+=sw*sway.x;transformed.z+=sw*.8*sway.x;transformed.y+=abs(sw)*.35*sway.x;'); };
    const f = new THREE.Mesh(g, mat); f.castShadow = true; f.frustumCulled = false; this.scene.add(f);
    const pg = new THREE.CylinderGeometry(.045, .055, 1, 7), pm = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: '#4b3423', roughness: .9 }), poles.length); poles.forEach(([t, d, h], i) => { const v = V(t, d, h); pm.setMatrixAt(i, M4(v.x, v.y - (h + .8) / 2 + .1, v.z, 0, 1, h + .9, 1)); }); pm.castShadow = true; this.scene.add(pm);
  }
  streams() {
    const mk = (pts, wid, falls) => {
      const pos = [], uv = [], idx = []; let L = 0;
      pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], s = new THREE.Vector3(-(b.z - a.z), 0, b.x - a.x).normalize(), w = typeof wid === 'function' ? wid(i / (pts.length - 1)) : wid; if (i) L += p.distanceTo(pts[i - 1]); for (const k of [-1, 1]) { pos.push(p.x + s.x * w * k, p.y, p.z + s.z * w * k); uv.push(k * w, L); } if (i) { const q = i * 2; idx.push(q - 2, q - 1, q, q, q - 1, q + 1); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const o = new THREE.Mesh(g, falls ? (this.fallMat ??= water(true)) : (this.riverMat ??= water(false))); this.scene.add(o); return o;
    };
    const water = f => { const u = this.water, m = new THREE.MeshStandardMaterial({ color: f ? '#e9f1f4' : trail.water ?? '#5f8790', roughness: f ? .6 : .12, transparent: true, side: THREE.DoubleSide, depthWrite: !f });
      m.onBeforeCompile = s => { s.uniforms.uT = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 wuv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwuv=uv;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 wuv;uniform float uT;float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`)
          .replace('#include <map_fragment>', f ? `float q=nn(vec2(wuv.x*7.,wuv.y*.55-uT*4.2))*.6+nn(vec2(wuv.x*19.,wuv.y*1.6-uT*6.5))*.4;float e=1.-smoothstep(.35,1.05,abs(wuv.x));diffuseColor.a=smoothstep(.30,.62,q*(.55+e*.75))*.92*smoothstep(0.,.3,e);diffuseColor.rgb*=.85+q*.35;`
            : `float q=nn(vec2(wuv.x*1.1,wuv.y*.5-uT*1.5))*.5+nn(vec2(wuv.x*3.1,wuv.y*1.2-uT*2.6))*.32+nn(vec2(wuv.x*9.,wuv.y*3.4-uT*4.))*.18;float fo=smoothstep(.53,.70,q+.10*smoothstep(2.5,4.4,abs(wuv.x)));diffuseColor.rgb=mix(diffuseColor.rgb*(.55+q*.8),vec3(.88,.94,.96),fo);diffuseColor.a=mix(.93,1.,fo);`)
          .replace('#include <roughnessmap_fragment>', f ? '#include <roughnessmap_fragment>' : 'float roughnessFactor=mix(.12,.8,fo);'); }; m.customProgramCacheKey = () => 'water' + f; return m; };
    const T = trail, { gorge } = T, riv = []; for (let t = T.T_MIN; t < T.river.to; t += 4) { let best = 1e9, bx = 0; for (let l = gorge(t) - 3; l < gorge(t) + 14; l += 2) { const x = pathX(t) - l, y = height(x, -t); if (y < best) { best = y; bx = x; } } riv.push([bx, best, t]); }
    let low = 1e9; for (let i = riv.length - 1; i >= 0; i--) riv[i][1] = low = Math.min(low, riv[i][1]);
    const pts = riv.map(([x, y, t], i) => { let sx = 0, sy = 0, c = 0; for (let k = -4; k <= 4; k++) { const p = riv[i + k]; if (p) { sx += p[0] - pathX(p[2]); sy += p[1]; c++; } } return new THREE.Vector3(pathX(t) + sx / c, sy / c + .6, -t); }), W = T.river.width; mk(pts, typeof W === 'function' ? u => W(T.T_MIN + u * (T.river.to - T.T_MIN)) : W, false);
    // side streams running down into the river
    for (const S of T.sideStreams) {
      const st = [], step = S.from > 50 && S.width > 3 ? 4 : 2; for (let d = S.from; d > S.to; d -= step) { let best = 1e9, bt = 0; for (let t = S.t0; t < S.t1; t += step / 2) { const y = height(pathX(t) + d, -t); if (y < best) { best = y; bt = t; } } st.push([d, best, bt]); } let lo = 1e9; for (const p of st) p[1] = lo = Math.min(lo, p[1]);
      mk(st.map(([d], i) => { let a = 0, b = 0, c = 0; for (let k = -3; k <= 3; k++) { const p = st[i + k]; if (p) { a += p[1]; b += p[2]; c++; } } return new THREE.Vector3(pathX(b / c) + d, Math.max(a / c, st[i][1]) + (S.lift ?? 1.1), -b / c); }), S.width, false);
    }
    for (const [t, w, a, wob, end = 33, side = -1] of T.falls) { const p = []; for (let l = a; l > end; l -= side > 0 ? .8 : 1.5) { const tt = t + (Math.sin(l * .13 + wob) * 1.6 + Math.sin(l * .41 + wob * 3) * .5) * (side > 0 ? .5 : 1), x = pathX(tt) + side * l; p.push(new THREE.Vector3(x - side * .5, height(x, -tt) + .5, -tt)); } mk(p, u => w * (.55 + .6 * u + .25 * Math.sin(u * 17 + wob)), true); }
    if (T.cascade) for (const [o, w, ph] of [[-.85, .72, 0], [.8, .68, 2.4]]) {   // white water tumbling down a bouldery gully
      const C = T.cascade, p = []; for (let d = C.from; d > C.to; d -= .8) { const ad = Math.abs(d), tt = C.t - Math.sin(d * .16) * 1.5 * smooth(4, 14, ad) + o * (ad < 3 ? .8 : 1) + Math.sin(d * .55 + ph) * .8, x = pathX(tt) + d; p.push(new THREE.Vector3(x, height(x, -tt) + .32 + Math.max(0, Math.sin(d * 1.1 + ph)) * .35, -tt)); } mk(p, u => w * (.8 + .35 * Math.sin(u * 40 + ph)), true); }
    if (T.mist) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, 'rgba(255,255,255,.55)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); const map = new THREE.CanvasTexture(c); this.own.push(map);
      this.mist = T.mist.map(([t, d, h, s]) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, opacity: .5, color: '#dfe9ee' })), x = pathX(t) + d; o.position.set(x, height(x, -t) + h, -t); o.scale.set(s, s * .8, 1); this.scene.add(o); return o; }); }
    if (T.bigFall) this.bigFall(T.bigFall);
    for (const L of T.lakes ?? []) this.lake(L);
  }
  bigFall(F) {   // one heavy fall: a curved sheet in three layers, a thinner fall above it, and loose spray
    const mat = k => { const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .75, transparent: true, depthWrite: false, side: THREE.DoubleSide, emissive: '#9fb4c8', emissiveIntensity: .16 }); m.onBeforeCompile = s => { s.uniforms.uT = this.water;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 wuv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwuv=uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 wuv;uniform float uT;float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`)
        .replace('#include <map_fragment>', `float sp=uT*${(1.5 + k * .35).toFixed(2)};vec2 q=vec2(wuv.x*2.4+${k * 7}.,wuv.y);float wob=nn(vec2(q.x*1.3,q.y*3.-sp*2.))*.5;
          float big=nn(vec2(q.x*2.2+wob,q.y*5.-sp*3.6)),mid=nn(vec2(q.x*6.+wob,q.y*13.-sp*8.)),fil=nn(vec2(q.x*17.,q.y*9.-sp*8.)),gr=nn(vec2(q.x*30.,q.y*60.-sp*36.));
          float v=big*.36+mid*.30+fil*.20+gr*.14,ed=abs(wuv.x)+(.5-nn(vec2(wuv.x*3.,q.y*9.-sp*6.)))*.34+(.5-gr)*.16;float a=1.-smoothstep(${k ? '.55' : '.72'},${k ? '1.05' : '.98'},ed);
          diffuseColor.rgb=mix(vec3(.30,.40,.52),vec3(.98,1.,1.),smoothstep(.26,.60,v+wuv.y*.06));diffuseColor.a=a*${k ? 'smoothstep(.34,.62,v)*.85' : 'mix(.86,1.,v)'};`); }; m.customProgramCacheKey = () => 'big' + k; return m; };
    const o = new THREE.Vector3(pathX(F.t) + F.d, pathY(F.t), -F.t), sheet = (top, bottom, w0, w1, bulge, k) => {   // points in cliff space: x right, y up, z towards the viewer
      const pos = [], uv = [], idx = [], n = 26, m = 10, S = new THREE.Vector3(); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, e = j / m * 2 - 1, w = w0 + (w1 - w0) * u; S.set(top[0] + (bottom[0] - top[0]) * u * u + e * w, top[1] + (bottom[1] - top[1]) * (u * .45 + u * u * .55), top[2] + (bottom[2] - top[2]) * Math.sqrt(u) + bulge * (1 - e * e)); pos.push(o.x - S.z, o.y + F.base + S.y, o.z + S.x); uv.push(e, u); }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const x = new THREE.Mesh(g, this['fall' + k] ??= mat(k)); x.renderOrder = 2 + k; this.scene.add(x); return x; };
    const lip = 12.05, W = F.width, [ua, ub, uw] = F.upper;
    sheet(ua, ub, uw * .7, uw, .2, 0); sheet([-.12, lip, -5.2], [-.05, lip + .1, -2.7], W * .8, W, .1, 0);
    sheet([-.05, lip + .1, -2.7], [-.5, -.1, 1.0], W, W * 1.42, .55, 0); sheet([-.05, lip, -2.5], [-.55, -.1, 1.5], W * 1.05, W * 1.75, .6, 1); sheet([-.3, lip * .55, -.6], [-1.15, -.1, 1.7], W * .9, W * 1.9, .5, 1);
    // spray: droplets thrown from the edges and the foot
    const N = 420, P = new Float32Array(N * 3), D = new Float32Array(N * 3), r = rng(5); for (let i = 0; i < N; i++) { const foot = i % 3 === 0, y = foot ? 0 : r() * 11, sg = r() < .6 ? -1 : 1; P.set([o.x - (.6 + r() * 1.4), o.y + F.base + y, o.z + sg * (foot ? r() * 2 : W * 1.1) - .4], i * 3); D.set([r(), sg * (.3 + r()), foot ? 1 : 0], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('seed', new THREE.BufferAttribute(D, 3));
    const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: this.water }, vertexShader: 'attribute vec3 seed;uniform float uT;varying float a;void main(){float l=fract(uT*(.55+seed.x*.5)+seed.x*17.);vec3 p=position;p.z+=seed.y*l*(.7+seed.z*1.6);p.x-=l*(.4+seed.z*1.6);p.y+=seed.z>.5?l*2.6-l*l*3.:-l*l*4.;a=(1.-l)*.75;vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=clamp(46./-m.z,1.,4.);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.93,.97,1.),a*smoothstep(.5,.2,d));}' }), pts = new THREE.Points(g, pm); pts.frustumCulled = false; pts.renderOrder = 5; this.scene.add(pts); this.own.push(pm);
  }
  lake(L) {   // still water; ice: milky glacier lake, partly frozen; flow: foam near the foot of a fall
    const g = L.box ? new THREE.PlaneGeometry(2, 2) : new THREE.CircleGeometry(1.3, 72); g.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: L.color, roughness: L.ice ? .3 : L.flow ? .2 : L.deep ? .35 : .12, metalness: 0, envMapIntensity: L.ice ? .5 : L.flow ? .14 : L.deep ? .13 : .7, transparent: true, opacity: L.ice || L.deep ? 1 : .93 }), u = this.water;
    const paint = L.ice ? `float a=nn(lw.xz*.035+nn(lw.xz*.06)*1.4),b=nn(lw.xz*.11+7.),e=length(lp);float sheet=smoothstep(.5,.62,a*.7+b*.3+smoothstep(.62,1.,e)*.22);
      float ck=abs(nn(lw.xz*.05+nn(lw.xz*.2)*.25)-.5);float ck2=abs(nn(lw.xz*.028+31.)-.5);diffuseColor.rgb=mix(diffuseColor.rgb*(.78+.3*b),vec3(.17,.36,.43),sheet*.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.66,.70),smoothstep(.70,.80,b*.6+a*.4)*.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.19,.23),(1.-smoothstep(.002,.007,ck))*.55*sheet+(1.-smoothstep(.006,.014,ck2))*.5);float still=sheet;`
      : L.flow ? `vec2 q=lw.xz,F=vec2(${(pathX(L.foot[0]) + L.foot[1]).toFixed(2)},${(-L.foot[0]).toFixed(2)});vec2 v=q-F;float r=length(v*vec2(1.,.62));float ang=atan(v.y,-v.x);
        float dep=smoothstep(-1.,8.5,q.x-${(pathX(L.t) + L.clear).toFixed(2)}+nn(q*.4)*2.);
        float s1=nn(vec2(q.y*.55+uT*.12,q.x*2.3-r*.8+uT*.75)),s2=nn(vec2(q.y*1.6-uT*.2,q.x*5.5+uT*1.3)),s3=nn(q*7.+vec2(uT*1.6,0.));float str=s1*.5+s2*.32+s3*.18;
        float fo=smoothstep(.64,.84,str+.52*exp(-r*.17)-.13)*exp(-r*.07)*step(0.,dep*10.)+smoothstep(2.6,.6,r+s2*1.4);fo=clamp(fo,0.,1.)*smoothstep(.0,.35,dep+.1);
        float rap=smoothstep(.62,.80,nn(vec2(q.x*.8+uT*.9,q.y*1.4))*.5+nn(vec2(q.x*2.6+uT*2.4,q.y*3.5))*.34+nn(q*8.+uT*2.)*.16)*(1.-dep)*smoothstep(6.,-2.,q.x-${pathX(L.t).toFixed(2)}-8.);
        vec3 deepc=mix(vec3(.0,.058,.060),vec3(.002,.145,.142),smoothstep(.3,.7,str)),shal=vec3(.10,.16,.12);diffuseColor.rgb=mix(shal,deepc,dep);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.93,.97),max(fo,rap*.8));diffuseColor.a=max(mix(.42,.965,dep),max(fo,rap));float still=0.;`
      : L.deep ? `float still=0.;float e=length(lp);float w1=nn(lw.xz*vec2(.012,.05)+uT*.02),w2=nn(lw.xz*vec2(.05,.21)-uT*.05);diffuseColor.rgb=mix(vec3(.0,.030,.115),vec3(.0,.060,.185),smoothstep(.25,.75,w1*.65+w2*.35));vec2 ic=floor(lw.xz/9.);float fl=step(.985,hh(ic))*(1.-smoothstep(.02,.09,length(fract(lw.xz/9.)-.5+vec2(nn(lw.xz*1.7)-.5)*.1)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.93,.97),fl);`
      : `float still=0.;diffuseColor.rgb*=.85+.3*nn(lw.xz*.08);`;
    mat.onBeforeCompile = s => { s.uniforms.uT = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 lw;varying vec2 lp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nlw=(modelMatrix*vec4(position,1.)).xyz;lp=position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 lw;varying vec2 lp;uniform float uT;float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`)
        .replace('#include <map_fragment>', paint).replace('#include <normal_fragment_maps>', L.flow ? 'float fd=1./(1.+length(lw-cameraPosition)*.022);vec2 np=lw.xz*vec2(1.5,1.1);float n0=nn(np+uT*vec2(.9,.35))+.5*nn(np*2.7-uT*vec2(1.3,.5)),nx=nn(np+vec2(.18,0.)+uT*vec2(.9,.35))+.5*nn((np+vec2(.18,0.))*2.7-uT*vec2(1.3,.5)),nz=nn(np+vec2(0.,.18)+uT*vec2(.9,.35))+.5*nn((np+vec2(0.,.18))*2.7-uT*vec2(1.3,.5));normal=normalize(normal+(viewMatrix*vec4(n0-nx,0.,n0-nz,0.)).xyz*.55*fd);'
        : 'float fd=(1.-still)/(1.+length(lw-cameraPosition)*.03);normal=normalize(normal+(viewMatrix*vec4(sin(lw.x*2.1+uT*1.1)+sin(lw.z*3.3-uT*.9+lw.x),0.,sin(lw.z*2.4+uT)+sin(lw.x*3.7+uT*1.3),0.)).xyz*.014*fd);').replace('#include <emissivemap_fragment>', L.deep ? 'totalEmissiveRadiance+=vec3(.0,.030,.120)*(.6+.8*w1);' : L.flow ? 'totalEmissiveRadiance+=vec3(.0,.052,.050)*dep*(1.-fo);' : ''); };
    mat.customProgramCacheKey = () => 'lake' + (L.ice ? 1 : L.flow ? 2 : L.deep ? 3 : 0);
    const o = new THREE.Mesh(g, mat); o.scale.set(L.rd, 1, L.rt); o.position.set(pathX(L.t) + L.d, pathY(L.t) - L.drop, -L.t); o.receiveShadow = true; this.scene.add(o); this.own.push(mat);
  }
  update(dt, t, visible) {
    for (const b of this.buildings) b.o.visible = Math.abs(b.t - t) < 330;
    wind.value += dt; this.water.value += dt; this.mist?.forEach((o, i) => o.material.opacity = .55 + .14 * Math.sin(wind.value * .7 + i * 2));
    for (const c of this.chunks) { const d = Math.max(0, Math.abs(c.t - t) - CHUNK / 2); c.G.visible = d < visible; c.near.visible = d < this.q.near; c.mid.visible = d < 170; const close = d < this.q.treeNear; c.trees.visible = close; c.farT.visible = !close; }
  }
}
