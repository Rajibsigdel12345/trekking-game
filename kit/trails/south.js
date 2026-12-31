// Trail 1, south side: Jhinu to Annapurna Base Camp. Edit the lists here to move villages, stops and props.
import { clamp, smooth, line, lerp, fbm, zone } from '../util.js';
import { HEIGHT, PATH } from './south-heights.js';

// Zones along the trail, each 0 to 1. t = 0 is the first house of Chhomrong; Jhinu Danda lies below it at negative t.
const villageAt = t => Math.max(zone(t, -306, -194), zone(t, -34, 182));       // Jhinu Danda and Chhomrong
const stairs = t => zone(t, -200, -26, 6);                                     // the long stone staircase
const road = t => smooth(-446, -458, t);                                       // end of the jeep road
const forestAt = t => Math.max(smooth(168, 200, t) * smooth(775, 700, t), zone(t, -204, -26, 18), zone(t, -700, -300, 14) * .8);
const rise = line([-560, -440, -300, -200, -120, -30, 0, 170, 300, 560, 640, 720, 780, 860, 950, 1060], [.5, .5, .42, .42, .6, .42, .42, .42, .6, .62, 1.0, 1.25, .8, .34, .1, .08]);   // hillside on the right
const riverY = line([-640, -440, -376, -300, -200, -120, 0, 200, 330, 560, 640, 720, 800, 880, 960, 1060], [-70, -62, -58, -48, -34, -20, -6, -1, 14, 57, 84, 112, 149, 182, 206, 217]);   // river level
const gorge = line([0, 170, 260, 900], [74, 36, 25, 25]);                                                              // width of the river gorge on the left
const bumps = line([0, 200, 700, 850, 1000], [.5, .9, .9, 1.0, 1.1]);
const falls = t => smooth(530, 548, t) * smooth(606, 588, t);                  // waterfall cliff behind the shrine

export default {
  id: 'south', name: 'Annapurna Base Camp', from: 'Jhinu', HEIGHT, PATH, far: ['massif', 'massif_n'], START: -482, END: 990, T_MIN: -640, T_MAX: 1160, walkEnd: 1060, sunTurn: 0,
  BRIDGES: [{ t0: -440, length: 128, sag: 7, model: 'long_bridge' }, { t0: 199, length: 62, sag: 2.2, model: 'suspension_bridge' }],
  stops: [
  { t: -480, name: 'Jhinu jeep stop' }, { t: -302, name: 'Jhinu Danda' }, { t: -186, name: 'Stone staircase' },
  { t: 4, name: 'Chhomrong' }, { t: 190, name: 'Chhomrong Khola bridge' }, { t: 404, name: 'Bamboo' }, { t: 545, name: 'Baraha shrine' },
  { t: 682, name: 'Rock overhang' }, { t: 812, name: 'Machhapuchhre Base Camp' }, { t: 962, name: 'Annapurna Base Camp' },
],
  short: { 'Machhapuchhre Base Camp': 'MBC', 'Annapurna Base Camp': 'ABC', 'Chhomrong Khola bridge': 'Bridge', 'Jhinu jeep stop': 'Start', 'Jhinu Danda': 'Jhinu', 'Stone staircase': 'Steps', 'Baraha shrine': 'Shrine', 'Rock overhang': 'Overhang' },
  altitudes: [[-560, 1560], [-440, 1550], [-312, 1550], [-290, 1660], [-200, 1780], [0, 2170], [198, 1900], [262, 1900], [330, 2340], [420, 2310], [520, 2600], [640, 2920], [745, 3230], [840, 3700], [1000, 4130], [1100, 4140]],
  place: t => t < -444 ? 'Jhinu jeep stop' : t < -311 ? 'Jhinu long bridge' : t < -196 ? 'Jhinu Danda' : t < -34 ? 'Stone staircase' : t < 170 ? 'Chhomrong' : t < 270 ? 'Chhomrong Khola bridge' : t < 385 ? 'Sinuwa trail' : t < 470 ? 'Bamboo' : t < 540 ? 'Dovan' : t < 610 ? 'Baraha shrine' : t < 675 ? 'Himalaya' : t < 725 ? 'Rock overhang' : t < 800 ? 'Deurali' : t < 890 ? 'Machhapuchhre Base Camp' : 'Annapurna Base Camp',
  // model, t along trail, d to the side
  buildings: [
  ['lodge_teal', -488, 9.2], ['house_b', -470, -8.6], ['house_a', -506, -9.4], ['house_c', -512, 10],
  ['lodge_blue', -283, 8.6], ['house_b', -268, -8], ['lodge_teal', -262, 8.4], ['lodge_red', -240, -8.6], ['house_a', -243, 8.6], ['lodge_blue', -218, 8.8], ['house_c', -214, -8.6],
  ['house_a', -272, 24], ['house_c', -250, 25], ['house_b', -230, 24],
  ['house_a', 14, 8.2], ['house_b', 35, -7.6], ['house_c', 57, 8.4], ['lodge_blue', 84, -8.0], ['house_a', 106, 8.2], ['house_b', 143, 8.0], ['lodge_teal', 160, -7.8],
  ['house_c', 26, 23], ['house_a', 50, 25], ['house_b', 78, 24], ['house_a', 98, 25], ['house_b', 124, 23], ['house_a', -16, 9], ['house_b', -34, -9], ['lodge_blue', 5, 24],
  ['lodge_blue', 424, 8.2], ['lodge_teal', 442, -7.8], ['lodge_teal', 512, 8.2], ['lodge_blue', 645, 8.2], ['lodge_teal', 748, -7.8], ['lodge_blue', 762, 8.4],
  ['lodge_red', 836, 9], ['lodge_blue', 856, -9], ['lodge_blue', 878, 9], ['lodge_red', 980, -13], ['lodge_red', 986, 17], ['lodge_blue', 1006, 27], ['lodge_red', 1012, -24],
],
  faceCamp: b => Math.abs(b[2]) > 12 && b[1] > 900 ? [996, -996] : null,
  things: [   // model, t, d, turn, collision box, lift
    ['shrine', 560, -5.4, Math.PI / 2, [4, 4], .2, [7, 8]], ['chorten', 126, -4.2, Math.PI / 2, [2.9, 2.9], 0, [4.4, 4.4]], ['chorten', 1008, 8, -.6, [2.9, 2.9], .3, [4, 4]],
    ['rock_overhang', 700, .6, 0, null, -.3], ['abc_sign', 996, 3.4, -.22, [3.4, .4], .75],
  ],
  props: [[-461, 3.6, 'bench', -1.57], [-479, 4.6, 'firewood', 0], [-463, -4.2, 'doko', 1], [-291, 2.6, 'bench', -1.57], [-252, 2.5, 'bench', -1.57], [-228, -2.7, 'bench', 1.57], [-255, 3.5, 'firewood', 0], [-234, 3.4, 'doko', 0], [-208, 3.4, 'firewood', .1], [-112, 2.5, 'bench', -1.57], [24, 2.3, 'bench', -1.57], [68, -2.6, 'bench', 1.57], [120, 2.4, 'bench', -1.57], [408, 2.5, 'bench', -1.57], [630, 2.4, 'bench', -1.57], [20.5, 3.3, 'doko', 0], [101, 3.4, 'doko', 1], [428, 3.6, 'doko', 2], [9.6, 3.5, 'firewood', 0], [112, 3.5, 'firewood', 0], [417, 3.4, 'firewood', .1], [638, 3.4, 'firewood', 0]],
  flags: [
    [[27, 1.9, 3.6], [44, -2.2, 3.6], .9],
    [[74, 2.0, 3.8], [96, -2.2, 3.4], 1.1],
    [[126, -4.2, 4.0], [116, 2.1, 3.4], .5, 2],
    [[126, -4.2, 4.0], [137, 2.0, 3.4], .5, 2],
    [[199, -.86, 4.2], [230, -.8, 1.25], .25, 0],
    [[199, .86, 4.2], [230, .8, 1.25], .25, 0],
    [[261, -.86, 4.2], [231, -.8, 1.25], .25, 0],
    [[261, .86, 4.2], [231, .8, 1.25], .25, 0],
    [[-446, 1.95, 3.4], [-457, -3.4, 3.8], .7],
    [[-309, -1.95, 3.4], [-298, 2.2, 3.6], .7],
    [[-276, 2.2, 3.7], [-256, -2.4, 3.6], .9],
    [[-226, 2.2, 3.6], [-206, -2.3, 3.6], .9],
    [[-116, -2.4, 3.4], [-106, 2.4, 3.6], .6],
    [[552, 1.9, 3.4], [557, -3.2, 3.3], .4],
    [[557, -3.2, 3.3], [569, 1.9, 3.3], .6],
    [[830, 2, 3.4], [850, -2.4, 3.4], .9],
    [[996, 1.9, 2.6], [1008, 8, 4.1], .5, 0],
    [[996, 5, 2.6], [1008, 8, 4.1], .4, 0],
    [[1008, 8, 4.1], [1003, -5, 2.6], 1, 2],
    [[1008, 8, 4.1], [1020, 13, 2.4], .5, 2],
    [[1008, 8, 4.1], [1022, 2, 2.4], .7, 2],
    [[984, -4, 2.8], [996, 1.9, 2.6], .5, 1],
  ],
  falls: [[546, 1.2, 84, 1], [553, 2.1, 92, 2], [560, 1.0, 80, 3], [566, 2.6, 96, 4], [574, 1.4, 84, 5], [583, 1.8, 88, 6]],   // t, width, top, wobble
  river: { to: 960, width: 5.2 }, sideStreams: [{ t0: -388, t1: -364, from: 120, to: -62, width: 3.6 }],
  rise, riverY, gorge, bumps, villageAt, stairs, road, forestAt, kerb: t => smooth(950, 820, t), farBank: () => .95,
  carve(y, { t, l, x, z, gw }) {
    const f = falls(t); if (f > 0) { const q = smooth(34, 66, l + fbm(x * .09, z * .13, 4) * 16); y += f * (24 * q + 5 * smooth(.35, .5, q) + (fbm(x * .16, z * .22, 4) + .3) * 7 * smooth(34, 44, l)); }
    const g = clamp((t - 201) / 56); if (g > 0 && g < 1) y -= 25 * Math.pow(Math.sin(Math.PI * g), 1.3);
    const g2 = clamp((t + 438) / 124); if (g2 > 0 && g2 < 1) y -= 43 * Math.pow(Math.sin(Math.PI * g2), 1.25) * (1 - .85 * smooth(0, gw, l));   // deep side valley under the long bridge
    return y;
  },
  cover({ t, d, ad, n, n2, dy }) {
    const forest = forestAt(t);
    return { forest, grass: t < 300 ? 1 - forest : 0, high: smooth(700, 775, t), camp: smooth(815, 905, t + n * 70), rockAt: lerp(.64, .78, smooth(560, 760, t)), bare: falls(t) * smooth(-31, -40, d) * smooth(-.25, .1, n2 + .1),
      snow: smooth(.02, .3, n + (t - 985) * .0021 + dy * .006) * smooth(840, 930, t), path: smooth(1040, 1015, t) };
  },
  // planting
  slabs: [-311, 1012], edges: [-311, 1005],
  keep: (t, s) => villageAt(t) > .5 ? s > .1 : stairs(t) > .5 ? 1 : t < 780 ? (s > .1 ? .94 : .5) : (s > .16 ? .6 : .12),
  edgeSkip: t => villageAt(t) > .5 ? .75 : stairs(t) > .5 ? .12 : t < 760 ? .3 : .72,
  walls: t => t >= 6 && t < 194 || t > -300 && t < -198,
  highAt: t => t >= 720, grassAt: t => smooth(800, 760, t) * (forestAt(t) < .5 ? .9 : .5), tussockAt: t => smooth(712, 770, t) * (1 - smooth(860, 1010, t) * .72),
  shrubThin: t => smooth(660, 770, t) * .8, shrubEnd: 770, treeThin: t => smooth(680, 742, t), treeEnd: 742, farThin: t => smooth(600, 735, t), farEnd: 735, plantEnd: 1140, cliff: [534, 602],
  noTree: (t, d) => t > 676 && t < 722 && d > -4 || t > 535 && t < 600 && d < -34 && d > -72,
  kinds: (t, pick, r) => t < -26 && villageAt(t) < .5 ? pick(['rhodo', 'rhodo', 'bamboo', 'pine']) : t < 172 ? (r() < .7 ? 'rhodo' : 'bamboo') : t < 300 ? pick(['rhodo', 'rhodo', 'pine', 'bamboo']) : t < 470 ? pick(['bamboo', 'bamboo', 'rhodo', 'pine', 'fir']) : t < 620 ? pick(['fir', 'fir', 'pine', 'rhodo', 'bamboo']) : pick(['fir', 'rhodo', 'fir', 'pine']),
  sound: t => [.05 + .14 * smooth(700, 960, t), .10 * Math.max(smooth(150, 210, t) * smooth(820, 720, t), smooth(-280, -330, t)) + .2 * smooth(520, 556, t) * smooth(605, 572, t)],
  sideRoom: t => road(t) > .9 ? 4 : t < 195 ? 1.35 : 3.2 + 30 * smooth(800, 930, t), rightRoom: t => 7 + 30 * smooth(800, 930, t),
};
