// Trail 3: Khangsar to Tilicho Lake. Edit the lists here to move buildings, stops and props.
// Designed from trek photos: Khangsar village, stupas, Tare Gumba, Shree Kharka, flag bridge, cliff path, cascade, landslide, Base Camp, lake.
// "Up the trail" (world -z) stands for roughly west here: Tilicho Peak on the left, brown hills on the right, the lake at the end.
import { clamp, smooth, line, lerp, fbm, zone } from '../util.js';
import { HEIGHT, PATH } from './tilicho-heights.js';

const village = t => zone(t, -120, 34, 8), gumba = t => zone(t, 90, 126, 6), shree = t => zone(t, 254, 304, 8), camp = t => zone(t, 732, 816, 8);
const road = t => Math.max(village(t), gumba(t), shree(t), camp(t));            // wide gravel ground between buildings
const cliff = t => zone(t, 438, 552, 8), slide = t => zone(t, 574, 728, 12);     // rock path with railings; landslide scree
const deck = t => smooth(1100, 1106, t);                                        // viewing terrace
const forestAt = t => smooth(-200, -180, t) * smooth(352, 300, t) * .55;
const rise = line([-120, 30, 60, 90, 126, 150, 250, 262, 300, 330, 372, 432, 446, 540, 560, 590, 700, 726, 740, 812, 850, 940, 990, 1040, 1100, 1128], [.12, .12, .35, .05, .05, .5, .5, .06, .06, .6, .5, .9, 1.0, .9, .8, .74, .74, .5, .06, .06, .62, .6, .3, .12, .10, .12]);
const drop = line([-120, 30, 60, 126, 250, 300, 360, 372, 432, 480, 560, 640, 716, 736, 812, 850, 940, 1000, 1050, 1100], [5, 5, 14, 12, 26, 16, 30, 16, 16, 34, 40, 42, 34, 9, 9, 24, 34, 16, 9, 9]);      // how far the valley floor lies below the path
const gorge = line([-120, 40, 130, 300, 372, 440, 560, 700, 740, 812, 900, 1000, 1100], [34, 34, 36, 40, 26, 26, 44, 48, 36, 36, 60, 70, 70]);
const bumps = line([-60, 40, 120, 200, 262, 300, 340, 440, 560, 600, 700, 740, 812, 850, 950, 1000, 1096, 1110], [.1, .4, .2, .9, .15, .15, 1, 1, .9, .4, .4, .12, .12, .7, .6, .5, .35, .1]);
const BROOK = 565;                                                              // cascade that passes under the stone culvert
const BRIDGES = [{ t0: 372, length: 60, sag: 2.6, model: 'steel_bridge' }];
const TARN = { t: 1034, d: -33, rt: 17, rd: 11, drop: 3.2, color: '#2c4152' }, LAKE = { t: 1450, d: -10, rt: 300, rd: 215, drop: 35, color: '#0a55a8', deep: true };
const tarn = (t, d) => Math.hypot((t - TARN.t) / TARN.rt, (d - TARN.d) / TARN.rd) + fbm(t * .07, d * .07, 3) * .25;
const railFlags = b => [-.86, .86].flatMap((s, i) => [0, 1, 2, 3, 4, 5].map(k => { const n = 6, a = k / n, c = (k + 1) / n, h = u => 1.14 + .9 * (2 * u - 1) ** 4 - 4 * b.sag * u * (1 - u); return [[b.t0 + a * b.length + .5, s, h(a)], [b.t0 + c * b.length - .5, s, h(c)], .06, 0]; }));
const both = (t0, t1, step) => { const o = []; for (let t = t0; t <= t1; t += step) o.push(t); return o; };

export default {
  id: 'tilicho', name: 'Tilicho Lake', from: 'Khangsar', HEIGHT, PATH, far: ['massif_tilicho', 'massif_tilicho_n'], stretch: 1, faceDetail: .5, START: -46, END: 1121, T_MIN: -160, T_MAX: 1280, walkEnd: 1123.4, sunTurn: -78, sunTurns: { evening: 20, midday: -40 }, deepSky: .85, water: '#4f86a0',
  layers: { forest_floor: 'heath', moraine: 'scree', dirt: 'gravel', snow: 'snow' },
  BRIDGES,
  stops: [
    { t: -46, name: 'Khangsar' }, { t: 34, name: 'Stupas and prayer wheels' }, { t: 84, name: 'Tare Gumba' }, { t: 246, name: 'Shree Kharka' }, { t: 366, name: 'Flag bridge' }, { t: 480, name: 'Cliff path' }, { t: 549, name: 'Cascade' },
    { t: 592, name: 'Landslide area' }, { t: 724, name: 'Tilicho Base Camp' }, { t: 868, name: 'Climb to the lake' }, { t: 990, name: 'Snow plateau' }, { t: 1088, name: 'Tilicho Lake' },
  ],
  short: { 'Stupas and prayer wheels': 'Stupas', 'Tare Gumba': 'Gumba', 'Shree Kharka': 'Shree', 'Flag bridge': 'Bridge', 'Cliff path': 'Cliff', 'Landslide area': 'Slide', 'Tilicho Base Camp': 'TBC', 'Climb to the lake': 'Climb', 'Snow plateau': 'Snow', 'Tilicho Lake': 'Lake' },
  altitudes: [[-100, 3750], [30, 3756], [110, 3790], [256, 4070], [300, 4075], [372, 4060], [432, 4060], [560, 4180], [700, 4150], [812, 4150], [960, 4650], [1060, 4880], [1104, 4919], [1200, 4919]],
  place: t => t < 32 ? 'Khangsar' : t < 80 ? 'Stupas and prayer wheels' : t < 128 ? 'Tare Gumba' : t < 246 ? 'Trail to Shree Kharka' : t < 310 ? 'Shree Kharka' : t < 368 ? 'Valley trail' : t < 434 ? 'Flag bridge' : t < 548 ? 'Cliff path' : t < 580 ? 'Cascade' : t < 724 ? 'Landslide area' : t < 818 ? 'Tilicho Base Camp' : t < 960 ? 'Climb to the lake' : t < 1086 ? 'Snow plateau' : 'Tilicho Lake',
  // model, t along trail, d to the side
  buildings: [
    ['khangsar_c', -66, -7.8], ['khangsar_b', -55, -7.4], ['khangsar_a', -45.5, -7.7], ['khangsar_c', -34, -7.9], ['khangsar_b', -23, -7.3], ['khangsar_a', -13, -7.8], ['khangsar_c', -1, -7.9], ['khangsar_b', 11, -7.6],
    ['khangsar_a', -68, 7.7], ['khangsar_c', -56, 8], ['khangsar_b', -45, 7.4], ['khangsar_a', -35.5, 7.8], ['khangsar_c', -24, 7.9], ['khangsar_b', -13, 7.4], ['khangsar_a', -3, 7.9],
    ['khangsar_c', -50, 18], ['khangsar_a', -36, 18.5], ['khangsar_b', -24, 18], ['khangsar_c', -10, 18.4], ['khangsar_a', 6, 18], ['khangsar_a', -40, -18], ['khangsar_c', -20, -18],
    ['gumba', 108, 11.2], ['lodge_glass_gold', 270, -8.6], ['lodge_green', 271, 8.6], ['lodge_green', 287, 8.8], ['lodge_glass_pink', 287, -8.8],
    ['lodge_glass_pink', 750, -7.4], ['lodge_glass_blue', 752, 7.6], ['lodge_green', 767, -8.2], ['lodge_glass_gold', 768, 7.8], ['lodge_green', 782, 8.4], ['lodge_glass_gold', 781, -7.8], ['lodge_green', 797, -8.4], ['lodge_blue', 799, 9], ['lodge_blue', 766, 20], ['lodge_glass_blue', 786, 21],
    ['stone_hall', 1090, 9.2],
  ],
  faceCamp: () => null,
  things: [   // model, t, d, turn, collision box, lift, platform, tilt
    ['fork_sign', 26, 2.9, -.25, [2, .3]], ['stupa_row', 57, -5.6, Math.PI / 2, [27.4, 3.4], .05, [28, 5]], ['old_chorten', 142, -5.6, .4, [3.4, 3.4], .1, [4.4, 4.4]], ['chorten', 124, 7.5, -1.4, [2.9, 2.9], .05, [4, 4]],
    ['shree_sign', 254, 3.1, -.3, [1.2, .2]], ['camp_map', 730, 4.2, -.45, [2.7, .3]], ['slide_sign', 582, 2.3, -.35, [1.2, .2]], ['stone_culvert', 563.5, 0, 0, null, 0],
    ['cliff_a', 452, 18.2, 0, null, -3, 'path'], ['cliff_a', 484, 8.2, -Math.PI / 2, null, -4, 'path'], ['cliff_a', 520, 11.6, -Math.PI / 2, null, -4, 'path'],
    ['picnic_set', 296, 4.8, .2, [1.7, 2.6]], ['picnic_set', 808, 4.4, .1, [1.7, 2.6]], ['picnic_set', 811, -4.8, -.2, [1.7, 2.6]], ['bin_orange', 760, -3.2], ['bin_orange', 792, 3.4], ['bin_orange', 1098, 6.6],
    ['view_platform', 1118, 0, 0, null, 0, 'path'], ['tilicho_sign', 1116.5, 4.8, -.35, [1.8, .3], 0, 'path'], ['flag_cairn', 1115, -5.6, 0, [1.7, 1.7], 0, 'path'], ['flag_cairn', 1120.5, 6.8, 1, [1.7, 1.7], 0, 'path'], ['flag_cairn', 1072, -4.4, 2, [1.7, 1.7]],
    ...[[880, 2.3], [931, -2.4], [968, 2.6], [996, -3.2], [1003, -4.4], [1019, 3], [1047, -3], [1061, 3.6], [1080, -6], [1066, -9]].map(([t, d], i) => ['cairn', t, d, i, [1.2, 1.2]]),
  ],
  props: [[-60, 2.9, 'firewood', .1], [-29, -3.4, 'doko', 0], [-40, 3.2, 'bench', -1.57], [16, 3.2, 'bench', -1.57], [98, -2.6, 'bench', 1.57], [200, 2.4, 'bench', -1.57], [262, 3, 'firewood', 0], [279, -3.6, 'doko', 1], [759, 3.2, 'firewood', 0], [776, -3.4, 'bench', 1.57], [1100, 3.2, 'bench', -1.57]],
  // repeated along the path: model, from t, to t, step (0 = the model's own length), d, follow the slope
  rows: [
    ['rail_concrete', 86, 128, 2.4, -4.4], ['retain_wall', 434, 550, 2.4, -1.45], ['rail_concrete', 434, 550, 2.4, -1.45], ['retain_wall', 550, 562, 2.4, -1.5], ['retain_wall', 569, 580, 2.4, -1.5], ['gabion', 588, 622, 2, 1.95], ['gabion', 664, 690, 2, 1.95], ['snow_pole', 876, 1080, 17, 2.1],
    ['darchor_white', 88, 96, 3.6, -4], ['darchor_blue', 99, 128, 3.8, -4], ['darchor_multi', -64, 16, 13, -4.3], ['darchor_multi', -58, 10, 15, 13], ['darchor_white', -52, 14, 17, -13.4], ['darchor_blue', 40, 78, 9, 4.6],
  ],
  wires: [[-70, 3.6], [-34, 3.7], [0, 3.6], [36, 5], [80, 6], [132, 5], [190, 6], [246, 5], [308, 5], [340, 6]], wires2: [[716, -5], [741, -3.3], [774, -3.5], [806, -4]],
  // scattered models: names, t from, to, d from, to, count, size from, to
  scatter: [
    [['hoodoo_a', 'hoodoo_b', 'hoodoo_c'], 590, 720, 13, 50, 17, .5, 1.25], [['hoodoo_c', 'hoodoo_b'], 586, 716, -44, -12, 9, .5, 1.1], [['crag_a', 'crag_b'], 600, 700, 30, 46, 3, .8, 1.2, -Math.PI / 2],
    [['juniper'], 30, 360, 2.8, 40, 260, .9, 2.4], [['juniper'], 30, 360, -40, -2.8, 230, .9, 2.4], [['juniper'], 440, 575, 3, 26, 46, .7, 1.6], [['juniper'], 716, 900, 4, 40, 90, .7, 1.8], [['juniper'], 716, 880, -40, -4, 70, .7, 1.6],
  ],
  flags: [...railFlags(BRIDGES[0]), [[-30, -4, 5.3], [-20, 4, 5], .8, 0], [[4, -4, 4.6], [14, 4, 4.8], .8, 0], [[134, 2.2, 3.2], [142, -5.6, 4.6], .5, 1], [[310, -2.4, 3.4], [322, 2.4, 3.4], .7], [[370, -1.2, 2.6], [358, -3.4, 3.6], .3, 2], [[434, 1.2, 2.6], [438, 4.4, 5], .2, 0],
    [[742, -3.2, 4.2], [758, 3.4, 4.0], .8], [[1104, -8, 2.6], [1115, -5.6, 1.5], .3, 1], [[1112, 8.4, 1.1], [1123.6, 2, 1.1], .2, 0], [[1123.6, 2, 1.1], [1112, -8.4, 1.1], .3, 0], [[1116.5, 4.8, 2.1], [1120.5, 6.8, 1.5], .2, 0]],
  falls: [], cascade: { t: BROOK, from: 48, to: -40 },
  river: { to: 700, width: line([-160, 300, 372, 440, 700], [5, 5, 6, 5, 4]) }, sideStreams: [], lakes: [TARN, LAKE],
  boulders: [[555, 575, 7, 46, 70, .85], [561.5, 569, 3.6, 44, 46, .62], [556, 574, -38, -4, 40, .9], [376, 428, -30, 16, 44, 1.6]], boulderFree: (t, d) => Math.abs(d) < 3 && t > 540 && t < 590,
  rise, gorge, bumps, villageAt: () => 0, stairs: () => 0, road, forestAt, riverY: t => 0, dropAt: drop, kerb: t => 1 - Math.max(road(t), deck(t)) * .9 - slide(t) * .3, farBank: t => t > 990 ? .12 : .8,
  carve(y, { t, d, ad, l, r, x, z }) {
    if (d > 0 && t > 436 && t < 556) y = lerp(y, Math.min(y, r * .12), zone(t, 438, 550, 6) * smooth(34, 22, d));                                     // shelf at the foot of the cliff
    const k = smooth(376, 392, t) * smooth(428, 412, t); if (k > 0) y -= 13 * k * (1 - smooth(3, 22, l) * .75);                                                              // river gorge under the bridge
    if (t > 556 && t < 574) { const e = Math.abs(t - BROOK + Math.sin(d * .16) * 1.5 * smooth(4, 14, ad)); y -= (2.5 + 1.2 * smooth(6, 20, r)) * smooth(4.4, 1.3, e) * smooth(-44, -34, d); if (d > 0) y += Math.sin(r * .9) * .5 * smooth(5, 2, e) * smooth(3, 6, r); }
    const s = slide(t); if (s > 0 && d > 0) y += (Math.abs(fbm(t * .05, 3, 3)) * -7 + fbm(t * .21, d * .02, 3) * 1.6) * s * smooth(8, 34, r);                                // long gullies in the scree
    if (t > 1000 && t < 1066 && d < 0) { const e = tarn(t, d); y = lerp(-TARN.drop - 1.4, y, smooth(.75, 1.05, e)); if (e > .95) y = Math.max(y, -TARN.drop + .7 * smooth(.95, 1.2, e)); }
    if (t > 1096) { const f = deck(t) * smooth(16, 11, ad); y = lerp(y, 0, f * smooth(1130, 1124, t)); y = lerp(y, -47, smooth(1124.5, 1160, t + Math.max(0, ad - 12) * -.12)) + fbm(x * .06, z * .06, 3) * 2 * smooth(1130, 1145, t); }
    return y;
  },
  cover({ t, d, ad, n, n2, dy }) {
    const s = slide(t), sn = smooth(836, 960, t), cl = cliff(t), low = smooth(356, 320, t), shoreline = smooth(1140, 1160, t) * smooth(-29, -34, dy);
    return { forest: (.75 - low * .3) * (1 - s) * (1 - cl * .4), grass: low * .55 * (1 - road(t) * .5), high: (.25 + .3 * zone(t, 716, 960)) * (1 - s), camp: Math.min(1, s + cl * .5 + road(t) * .9 + deck(t) + smooth(930, 1010, t) * .4 + shoreline), rockAt: lerp(.62, .50, s), bare: 0,
      snow: sn * smooth(-.24, -.02, n + n2 * .16 + (t - 985) * .0009 - (t > 1128 ? .12 : 0)) * (1 - deck(t) * smooth(13, 10, ad) * smooth(1130, 1125, t)) * smooth(1.0, 1.12, t > 1000 && t < 1066 && d < 0 ? tarn(t, d) : 2) * (1 - shoreline), snowPath: smooth(940, 1000, t) * .75 * (1 - deck(t)), path: lerp(1, .4, smooth(930, 1000, t)) * smooth(1128, 1124, t) };
  },
  // planting
  slabs: [0, -1], edges: [150, 1096], keep: () => 0, edgeSkip: t => cliff(t) > .3 || road(t) > .3 ? 1 : slide(t) > .5 ? .55 : t > 890 ? .62 : t > 816 ? .45 : .7, walls: () => false,
  highAt: t => t >= 560, grassAt: t => low(t) * .3, rocks: t => t > 960 ? 95 : t > 820 ? 70 : slide(t) > .3 ? 110 : camp(t) > .3 ? 6 : 24, rockSize: t => slide(t) > .3 ? 1.1 : t > 820 ? 2.6 : 2.8, tint: { tussock: [.72, .76, 1.25], shrub: [1.15, .88, .46], grass_tuft: [.85, .8, .72], juniper: [.8, .95, .72], boulder_alpine: [1.15, 1.02, .88], dry: [1, 1, 1] }, bare: (t, d) => t > 557 && t < 573 && ad(d) > 2, ferns: 0, tussockAt: t => (.6 - .55 * smooth(900, 1000, t)) * (1 - slide(t)) * (1 - cliff(t) * .5) * (1 - deck(t)) * (1 - road(t) * .7),
  shrubThin: t => slide(t) + cliff(t) * .5 + smooth(780, 880, t), shrubEnd: 880, treeThin: t => smooth(230, 345, t) + village(t) * .9, treeEnd: 350, farThin: t => smooth(240, 420, t), farEnd: 420, plantEnd: 1100, cliff: null,
  noTree: (t, d) => gumba(t) > .1 && Math.abs(d) < 20 || t > 38 && t < 78 && d < 0 && d > -14 || shree(t) > .1 && Math.abs(d) < 16, kinds: (t, pick) => pick(['pine', 'fir', 'birch', 'pine', 'birch']),
  sound: t => [.07 + .17 * smooth(820, 1000, t), .10 * smooth(300, 372, t) * smooth(700, 560, t) + .26 * smooth(536, 562, t) * smooth(596, 568, t)],
  sideRoom: t => deck(t) > .5 ? 8.2 : road(t) > .9 ? 3.6 : cliff(t) > .2 || t > 548 && t < 582 ? 1.0 : 1.6 + 5 * smooth(960, 1010, t), rightRoom: t => deck(t) > .5 ? 8.2 : road(t) > .9 ? 3.6 : cliff(t) > .2 || slide(t) > .3 || t > 548 && t < 582 ? 1.15 : 3.5 + 4 * smooth(960, 1010, t),
};
function low(t) { return smooth(356, 320, t); }
function ad(d) { return Math.abs(d); }
