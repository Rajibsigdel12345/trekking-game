// Trail 2, north side: Humkhola to North Annapurna Base Camp. Edit the lists here to move camps, stops and props.
// Designed from trek photos: Humkhola dam, Phutphute slot fall and flag bridge, Gupha Phant, Bhusket Mela, Panchakunda Lake.
// "Up the trail" (world -z) stands for roughly east here, so Annapurna I rises ahead on the right.
import { clamp, smooth, line, lerp, fbm, zone } from '../util.js';
import { HEIGHT, PATH } from './north-heights.js';
import { GRASS } from './north-falls.js';

const road = t => smooth(46, 38, t);                                            // end of the jeep road at Humkhola
const villageAt = t => 0;                                                       // no paved villages on this side
const forestAt = t => smooth(-140, -120, t) * smooth(715, 610, t);
const meadow = t => zone(t, 738, 884, 26);                                      // Bhusket Mela
const camp = t => zone(t, 984, 1046, 12);                                       // tent camp by the lake
// Phutphute: a side path runs down to a boulder beach facing the fall. t, d of the walkable line
const FALL = { t: 337, d: 38.5, water: -5.9 };                                  // foot of the fall
const SIDE = [[316, .6], [320, 3.6], [325, 7.4], [330, 11], [335.5, 14.2]];     // steps from the trail to the viewpoint
const ramp = (t, d) => 5.15 * smooth(.02, .97, ((t - 317) * 18.5 + (d - 1.5) * 12.7) / 503);   // how far the side path has dropped
const wetAt = (t, d) => Math.max(t - 341.5 + Math.sin(d * .7) * 1.1, (d - 17.2 + Math.sin(t * .8) * .7) * smooth(312, 326, t));   // metres past the shoreline
const nearSide = (t, d) => { let m = 9; for (let i = 1; i < SIDE.length; i++) { const [a, b] = SIDE[i - 1], [c, e] = SIDE[i], u = clamp(((t - a) * (c - a) + (d - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2)); m = Math.min(m, Math.hypot(t - a - (c - a) * u, d - b - (e - b) * u)); } return m; };
const rise = line([-200, -40, 46, 130, 300, 312, 378, 390, 500, 640, 720, 765, 860, 910, 975, 995, 1040, 1070, 1130, 1230], [.5, .3, .4, .62, .7, .5, .5, .7, .85, 1.0, .7, .1, .1, .5, .34, .05, .05, .22, .2, .07]);   // hillside on the right
const riverY = line([-200, -60, -5, -1, 46, 118, 200, 300, 344, 400, 500, 560, 600, 626, 700, 760, 860, 930, 958, 985, 1010, 1085, 1160, 1230, 1300], [-14, -5, -2, 8.4, 8.6, 9.2, 26, 47, 52, 57, 73, 83.4, 84.6, 86, 98, 113.4, 118.4, 133, 144, 156.5, 160, 163, 179, 190, 193]);   // Miristi Khola
const gorge = line([-100, 0, 46, 118, 300, 640, 750, 870, 940, 1000], [28, 24, 24, 24, 25, 25, 13, 13, 18, 26]);
const bumps = line([-40, 0, 46, 118, 145, 300, 326, 362, 390, 690, 750, 870, 920, 975, 990, 1045, 1100, 1230], [.35, .5, .16, .16, 1, 1, .4, .4, 1, 1, .22, .22, 1.2, .8, .15, .15, 1.1, .75]);
const BROOKS = [{ t: 929, deep: 1.5 }];                                         // side stream crossed on a log bridge
// Still water: t, d = centre; rt, rd = half length and half width; drop = metres below the path
const DAM = { t: 23, d: -23, rt: 23, rd: 16, drop: 5.6, color: '#3f8a83', box: true };
const POOL = { t: 344, d: 16, rt: 28, rd: 25, drop: 5.9, color: '#0f8790', box: true, flow: true, foot: [FALL.t, FALL.d - 2.4], clear: 17 };
const LAKE = { t: 1066, d: -57, rt: 66, rd: 43, drop: 3, color: '#437f8f', ice: true };
const shore = (L, t, d) => Math.hypot((t - L.t) / L.rt, (d - L.d) / L.rd) + fbm(t * .05, d * .05, 3) * .22;
const railFlags = b => [-.8, .8].flatMap(s => [0, 1].flatMap(k => [[[b.t0 + 1, s, 1.9 - k * .75], [b.t0 + b.length / 2, s, -.35 - k * .55], .18, 0], [[b.t0 + b.length / 2, s, -.35 - k * .55], [b.t0 + b.length - 1, s, 1.9 - k * .75], .18, 0]]));
const BRIDGES = [{ t0: 50, length: 62, sag: 2.2, model: 'suspension_bridge' }, { t0: 327, length: 34, sag: 1.3, model: 'wood_bridge' }, { t0: 559, length: 34, sag: 1.3, model: 'wood_bridge' }];

export default {
  id: 'north', name: 'North Annapurna Base Camp', from: 'Humkhola', HEIGHT, PATH, far: ['massif_north', 'massif_north_n'], START: -34, END: 1212, T_MIN: -160, T_MAX: 1400, walkEnd: 1270, sunTurn: -95, sunTurns: { evening: 0 }, deepSky: .5, water: '#3f9ca3',
  BRIDGES,
  stops: [
    { t: -32, name: 'Humkhola' }, { t: 186, name: 'Forest climb' }, { t: 335, name: 'Phutphute Waterfall', view: { d: 13.6, look: [FALL.t + 1.5, FALL.d, 2.6] } }, { t: 402, name: 'Sandikharka' }, { t: 470, name: 'Gupha Phant' }, { t: 551, name: 'Stone bridge' },
    { t: 766, name: 'Bhusket Mela' }, { t: 984, name: 'Panchakunda Lake' }, { t: 1176, name: 'North Annapurna Base Camp' },
  ],
  short: { 'Forest climb': 'Forest', 'Sandikharka': 'Kharka', 'Phutphute Waterfall': 'Falls', 'Gupha Phant': 'Gupha', 'Stone bridge': 'Bridge', 'Bhusket Mela': 'Bhusket', 'Panchakunda Lake': 'Lake', 'North Annapurna Base Camp': 'North ABC' },
  altitudes: [[-100, 2890], [50, 2880], [112, 2880], [340, 3133], [400, 3165], [490, 3319], [600, 3380], [760, 3550], [860, 3600], [1000, 4050], [1090, 4060], [1200, 4190], [1300, 4200]],
  place: t => t < 46 ? 'Humkhola' : t < 114 ? 'Humkhola bridge' : t < 304 ? 'Forest climb' : t < 374 ? 'Phutphute Waterfall' : t < 446 ? 'Sandikharka' : t < 536 ? 'Gupha Phant' : t < 600 ? 'Stone bridge' : t < 740 ? 'Trail to Bhusket Mela' : t < 880 ? 'Bhusket Mela' : t < 980 ? 'Sunkhola' : t < 1130 ? 'Panchakunda Lake' : t < 1165 ? 'Moraine' : 'North Annapurna Base Camp',
  // model, t along trail, d to the side
  buildings: [
    ['lodge_teal', -16, 9.4], ['lodge_blue', 6, 9.6], ['hut_wood', 27, 9], ['house_b', -38, -9.4],
    ['hut_wood', 399, 7], ['hut_wood', 412, -6.6], ['hut_wood', 426, 7.2], ['tea_stall', 482, 7.6],
    ['stone_lodge', 788, 9], ['stone_lodge', 806, 9.4], ['hut_wood', 826, 8.2], ['hut_wood', 1036, 11], ['tin_toilet', 1050, 15], ['hut_wood', 1200, 13],
  ],
  faceCamp: () => null,
  things: [   // model, t, d, turn, collision box, lift, platform, tilt
    ['river_intake', 0, -6.9, 0, null, 0, 'path'], ['falls_cliff', FALL.t, FALL.d, -Math.PI / 2, null, -6.05, 'path'], ['falls_sign', 331.2, 15.8, -1.3, [.5, .3], 1.1], ['rock_overhang', 516, .6, 0, null, -.3], ['log_bridge', 925.5, 0, 0, null, .04, null, 1],
    ['lake_sign', 1000, -4.6, .35, [1.9, .3], 1.0], ['nabc_sign', 1204, 3.6, -.2, [3.7, .4], 1.4], ['flag_shrine', 1066, -4.4, .5, [2.1, 1.6], .1, [2.6, 2.2]], ['flag_shrine', 1220, -7, .5, [2.1, 1.6], .1, [2.6, 2.2]],
    ['cairn', 554, -3.4, 0, [1.2, 1.2]], ['cairn', 1090, -2.6, 0, [1.2, 1.2]], ['cairn', 1108, 2.2, 0, [1.2, 1.2]], ['cairn', 1146, -2.1, 1, [1.2, 1.2]], ['cairn', 968, 2.1, 2, [1.2, 1.2]], ['cairn', 1214, 8.5, 0, [1.2, 1.2]],
    ...[0, 1, 2, 3, 4].map(i => ['tent_ridge_yellow', 994 + i * 3.6, 7.6 + i * .12, Math.PI + .04, [4.4, 2.8], .02, [4.6, 3]]), ...[0, 1, 2, 3].map(i => ['tent_ridge_green', 1012 + i * 3.6, 14.2, Math.PI - .05, [4.4, 2.8], .02, [4.6, 3]]),
    ['tent_orange', 440, -5.4, 1.2, [2.6, 2.2]], ['tent_yellow', 842, 6, -1.4, [2.6, 2.2]], ['tent_orange', 848, 9.6, -1.2, [2.6, 2.2]], ['tent_yellow', 1206, -9.8, 1.3, [2.6, 2.2]], ['tent_orange', 1190, -7.4, 1.7, [2.6, 2.2]],
  ],
  props: [[-26, 4.8, 'firewood', 0], [18, 4.4, 'doko', 0], [44, 3.4, 'bench', -1.57], [391, 3.3, 'firewood', .1], [405, 2.6, 'bench', -1.57], [420, -3.2, 'doko', 1], [419, 3.4, 'firewood', 0], [240, 2.5, 'bench', -1.57], [797, 4.2, 'firewood', 0], [775, 2.8, 'bench', -1.57], [816, 3.6, 'doko', 0], [1026, 3.8, 'bench', -1.57]],
  flags: [
    [[50, -.86, 4.2], [81, -.8, 1.25], .25, 0], [[50, .86, 4.2], [81, .8, 1.25], .25, 0], [[112, -.86, 4.2], [82, -.8, 1.25], .25, 0], [[112, .86, 4.2], [82, .8, 1.25], .25, 0], ...railFlags(BRIDGES[1]), ...railFlags(BRIDGES[2]),
    [[404, 2.1, 3.5], [418, -2.4, 3.5], .8], [[470, 2.3, 3.3], [492, 2.6, 3.3], .7], [[764, -2.4, 3.6], [776, 2.4, 3.6], .7], [[1000, -4.6, 2.2], [1012, -3, 2.0], .4, 2], [[1066, -4.4, 2.6], [1058, -7.4, 1.8], .3, 2], [[1066, -4.4, 2.6], [1075, -3, 1.9], .3, 2], [[1108, 2.2, 1.4], [1116, -2.4, 2.4], .5, 2],
    [[1204, 1.9, 2.4], [1204, 5.3, 2.4], .3, 0], [[1204, 1.9, 1.9], [1204, 5.3, 1.9], .35, 0], [[1204, 1.9, 1.4], [1204, 5.3, 1.4], .3, 0], [[1204, 1.9, 4.2], [1220, -7, 2.8], .9, 0], [[1204, 5.3, 4.2], [1214, 8.5, 1.6], .5, 0], [[1220, -7, 2.8], [1208, -14, 2.4], .5, 2], [[1220, -7, 2.8], [1232, -2, 2.4], .5, 2],
  ],
  falls: [], bigFall: { t: FALL.t, d: FALL.d, base: FALL.water, lip: 6.15, width: 1.3, upper: [[.35, 24.5, -6.2], [-.5, 18.2, -6.0], .45] },
  mist: [[337, 36, .9, 5], [338.1, 35, 1.6, 7], [336.1, 35.6, .5, 6], [337.2, 36.5, 3.4, 6]],   // t, d, height, size
  clumps: { model: 'falls_cliff', plant: 'grass_droop', list: GRASS },   // dry grass hanging on the waterfall cliff
  river: { to: 958, width: line([-60, 0, 330, 700, 770, 860, 930], [4, 5, 4.6, 5, 6.5, 6.5, 3.6]) },
  sideStreams: [{ t0: 340, t1: 350, from: -7, to: -32, width: 2.3, lift: .5 }, { t0: 926, t1: 932, from: 60, to: -20, width: .95, lift: .25 }],
  lakes: [DAM, POOL, LAKE], gaps: [[925, 933]],
  moraine: { t0: 986, t1: 1150, d: -97, height: 46 },
  boulders: [[343, 358, -26, 15, 40, 1.8], [322, 340, 15.5, 19.5, 22, 1.3], [347, 364, 14, 24, 16, 2.6], [321, 340, 3, 17, 60, .7], [314, 327, 14, 27, 26, 2.2], [58, 106, -30, 14, 46, 1.3], [563, 589, -26, 14, 34, 1.5], [765, 870, -18, -9, 34, 1.1]],   // pale river boulders: t from, to, d from, to, count, size
  boulderFree: (t, d) => t < 341 && d > 0 && nearSide(t, d) < 1.7 || Math.hypot(t - 335.5, d - 14) < 2.6 || d > 13 && Math.abs(t - 335.5 - (d - 14) * .06) < 3 && d < 27,
  sidePaths: [SIDE], keepRight: t => zone(t, 308, 384, 12) * 40 + 48,
  // where the player may leave the main trail, and the detour the automatic walk takes
  side: { gate: 326.5, from: 314, inside: (t, d) => t < 326.5 ? d > -1.35 && d < 5 + (t - 314) * .9 : d > 2.9 && d < 17.6 && wetAt(t, d) < .5 },
  tour: { at: 315.5, line: SIDE, look: [FALL.t + 1.5, FALL.d, 3.2], wait: 9 },
  keepLeft: t => zone(t, 975, 1160, 10) * 118,
  rise, riverY, gorge, bumps, villageAt, stairs: () => 0, road, forestAt, kerb: t => smooth(780, 720, t), farBank: t => t > 960 && t < 1175 ? 0 : t > 730 && t < 1000 ? .3 + .65 * (1 - meadow(t)) : t >= 1000 ? .3 : .95,
  carve(y, { t, d, ad, l, r, x, z }) {
    const basin = d > 0 ? zone(t, 290, 384, 14) : 0;                                                          // ground hidden behind the waterfall cliff
    if (basin > 0 && d > 30) y = lerp(y, 40 * smooth(46, 62, d) + (d - 40) * .1 - 7 * smooth(48, 40, d), basin);
    for (const b of BRIDGES) { const e = t - b.t0, k = smooth(1, b.length > 40 ? 16 : 6, e) * smooth(b.length - 1, b.length - (b.length > 40 ? 16 : 6), e); if (k > 0 && !(b.t0 === 327 && d > 0)) y -= (b.length > 40 ? 8.5 : 6.9) * k * (1 - smooth(4, 22, l) * (b.t0 === 327 ? .25 : .85)); }
    if (d > 0 && t > 290 && t < 388 && d < 60) {
      const n = fbm(x * .5, z * .5, 3), beach = -ramp(t, d) * smooth(.2, 2.6, r + .4) + n * .28 * smooth(1.2, 2.4, nearSide(t, d)), bed = -7.5 + n * .7, w = wetAt(t, d), north = smooth(358, 363.5 + Math.max(d - 4, 0) * .75, t);
      const floor = lerp(lerp(beach, bed, smooth(-.6, 3.6, w)), y, north), k = lerp(smooth(312, 317, t), smooth(294, 320, t), smooth(12, 20, d)) * smooth(386, 364, t) * smooth(56, 46, d); y = lerp(y, floor, k);
    }
    for (const b of BROOKS) { const k = Math.abs(t - b.t + Math.sin(d * .12) * 1.2 * smooth(3, 12, ad)); if (k < 5) y -= b.deep * smooth(3.4, 1.2, k) * smooth(-30, -16, d); }
    if (t > -4 && t < 50 && l > 0) y = lerp(y, Math.min(y, -8.5), zone(t, -3, 48, 3) * smooth(5.4, 6.4, l) * smooth(42, 36, l));                       // reservoir
    if (t > 970 && t < 1160 && d < 0) { const e = shore(LAKE, t, d); y = lerp(-LAKE.drop - 2.4, y * smooth(1.6, 1.1, e), smooth(.8, 1.04, e)); if (e > .93) y = Math.max(y, -LAKE.drop + .9 * smooth(.95, 1.2, e)); }
    return y;
  },
  cover({ t, d, ad, n, n2, dy }) {
    const forest = forestAt(t), high = smooth(600, 700, t), e = t > 960 && t < 1170 && d < 0 ? shore(LAKE, t, d) : 9, wet = smooth(1.3, 1.02, e), bed = zone(t, 50, 112, 8) * smooth(-5, -6.5, dy) + zone(t, 328, 360, 3) * smooth(-3, -4.6, dy) + zone(t, 560, 592, 3) * smooth(-4, -5.5, dy);
    return { forest: forest * (1 - road(t) * .4) * (1 - bed), grass: road(t) * .4, high: high * (1 - bed), camp: Math.min(1, Math.max(smooth(890, 985, t + n * 60), wet, bed)), rockAt: lerp(.68, .77, smooth(560, 740, t)) - (d > 0 ? zone(t, 288, 400, 6) * .17 : 0), bare: 0,
      snow: smooth(.05, .22, n + n2 * .22 + (t - 1160) * .0012 + dy * .004) * smooth(950, 1060, t) * (1 - smooth(1.12, 1.0, e)) * (1 - camp(t) * .75), path: smooth(1262, 1238, t) };
  },
  // planting
  slabs: [46, 1236], edges: [44, 1236],
  keep: (t, s) => t < 720 ? (s > .1 ? .9 : .42) : t < 880 ? .06 : s > .15 ? .5 : .1,
  edgeSkip: t => t < 720 ? .32 : t < 880 ? .8 : .6,
  walls: () => false,
  highAt: t => t >= 880, grassAt: t => smooth(700, 600, t) * .3, rocks: t => t >= 960 ? 120 : t >= 880 ? 40 : 18, rockSize: t => t >= 960 ? 2.4 : 3.6, tint: { tussock: [.92, .98, 1.75], grass_droop: [.92, .93, .95] }, bare: (t, d) => t > 311 && t < 366 && d > 1.4 && d < 40, tussockAt: t => (.42 + .53 * smooth(600, 740, t)) * (1 - smooth(930, 1040, t) * .8),
  shrubThin: t => smooth(620, 760, t) * .85, shrubEnd: 905, treeThin: t => smooth(610, 725, t), treeEnd: 725, farThin: t => smooth(580, 720, t), farEnd: 720, plantEnd: 1300, cliff: null,
  noTree: (t, d) => t > 292 && t < 384 && d > -30 && d < 54 || t > 472 && t < 542 && d > -4 && d < 40 || t > -4 && t < 48 && d < -5 && d > -46 || t > 54 && t < 110 && Math.abs(d) < 14,
  kinds: (t, pick) => t < 130 ? pick(['fir', 'fir', 'pine', 'bamboo']) : t < 310 ? pick(['bamboo', 'bamboo', 'rhodo', 'rhodo', 'fir']) : t < 450 ? pick(['fir', 'fir', 'rhodo', 'pine']) : pick(['birch', 'birch', 'fir', 'birch']),
  sound: t => [.05 + .15 * smooth(720, 1050, t), .11 * smooth(20, 60, t) * smooth(980, 900, t) + .24 * smooth(290, 330, t) * smooth(400, 356, t)],
  sideRoom: t => road(t) > .9 ? 4.4 : meadow(t) > .5 ? 7 : camp(t) > .3 ? 11 : 3.2 + 14 * smooth(1120, 1190, t), rightRoom: t => 7 + 6 * meadow(t) + 9 * camp(t) + 26 * smooth(1120, 1190, t),
};
