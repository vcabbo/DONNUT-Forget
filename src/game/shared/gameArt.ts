/**
 * Every rendered picture of the game and where it goes. Written by scripts/render3d/pack.py: don't edit by hand.
 * Rooms: for a camera with F = 1, measured from the middle of the horizon. Slingshot: world units.
 */
import type { Art } from './Sprite';

export const FAN_STAND: number = require('../../../assets/game/room/fan_stand.webp');
export const FAN_WALL: number = require('../../../assets/game/room/fan_wall.webp');

export const ROOM_ART: { bg: Art; boxes: Record<string, Art>; binBack: Art; binFront: Art; binR: number }[] = [
  {
    bg: { src: require('../../../assets/game/room/r1.webp'), at: [-0.56, -0.56, 1.12, 1.64] },
    boxes: {},
    binBack: { src: require('../../../assets/game/room/r1_binback.webp'), at: [-0.088, 0.2448, 0.176, 0.1808] },
    binFront: { src: require('../../../assets/game/room/r1_binfront.webp'), at: [-0.0952, 0.2648, 0.1904, 0.1696] },
    binR: 30,
  },
  {
    bg: { src: require('../../../assets/game/room/r2.webp'), at: [-0.56, -0.56, 1.12, 1.64] },
    boxes: {},
    binBack: { src: require('../../../assets/game/room/r2_binback.webp'), at: [0.0987, 0.1867, 0.1493, 0.1547] },
    binFront: { src: require('../../../assets/game/room/r2_binfront.webp'), at: [0.104, 0.1973, 0.1627, 0.1493] },
    binR: 25,
  },
  {
    bg: { src: require('../../../assets/game/room/r3.webp'), at: [-0.56, -0.56, 1.12, 1.64] },
    boxes: { box: { src: require('../../../assets/game/room/r3_box_box.webp'), at: [-0.2184, 0.156, 0.3504, 0.2752] } },
    binBack: { src: require('../../../assets/game/room/r3_binback.webp'), at: [-0.0896, 0.1936, 0.1168, 0.1296] },
    binFront: { src: require('../../../assets/game/room/r3_binfront.webp'), at: [-0.0944, 0.204, 0.124, 0.124] },
    binR: 25,
  },
  {
    bg: { src: require('../../../assets/game/room/r4.webp'), at: [-0.56, -0.56, 1.12, 1.64] },
    boxes: {},
    binBack: { src: require('../../../assets/game/room/r4_binback.webp'), at: [-0.1573, 0.1893, 0.144, 0.16] },
    binFront: { src: require('../../../assets/game/room/r4_binfront.webp'), at: [-0.1653, 0.2, 0.152, 0.1547] },
    binR: 24,
  },
  {
    bg: { src: require('../../../assets/game/room/r5.webp'), at: [-0.56, -0.56, 1.12, 1.64] },
    boxes: { skate: { src: require('../../../assets/game/room/r5_box_skate.webp'), at: [-0.096, 0.288, 0.192, 0.072] } },
    binBack: { src: require('../../../assets/game/room/r5_binback.webp'), at: [-0.0747, 0.1787, 0.1493, 0.1653] },
    binFront: { src: require('../../../assets/game/room/r5_binfront.webp'), at: [-0.0773, 0.192, 0.1547, 0.1573] },
    binR: 24,
  },
  {
    bg: { src: require('../../../assets/game/room/r6.webp'), at: [-0.56, -0.56, 1.12, 1.64] },
    boxes: { shelf: { src: require('../../../assets/game/room/r6_box_shelf.webp'), at: [-0.0933, 0.008, 0.2347, 0.104] }, books: { src: require('../../../assets/game/room/r6_box_books.webp'), at: [0.0373, 0.0613, 0.144, 0.224] } },
    binBack: { src: require('../../../assets/game/room/r6_binback.webp'), at: [0.0827, 0.136, 0.128, 0.12] },
    binFront: { src: require('../../../assets/game/room/r6_binfront.webp'), at: [0.0853, 0.1413, 0.1333, 0.12] },
    binR: 27,
  },
  {
    bg: { src: require('../../../assets/game/room/r7.webp'), at: [-0.56, -0.56, 1.12, 1.64] },
    boxes: { cushion: { src: require('../../../assets/game/room/r7_box_cushion.webp'), at: [-0.248, 0.312, 0.496, 0.2613] }, wall: { src: require('../../../assets/game/room/r7_box_wall.webp'), at: [-0.2507, 0.08, 0.5013, 0.256] } },
    binBack: { src: require('../../../assets/game/room/r7_binback.webp'), at: [-0.0587, 0.144, 0.1173, 0.1253] },
    binFront: { src: require('../../../assets/game/room/r7_binfront.webp'), at: [-0.0613, 0.152, 0.1227, 0.1227] },
    binR: 24,
  },
  {
    bg: { src: require('../../../assets/game/room/r8.webp'), at: [-0.56, -0.56, 1.12, 1.64] },
    boxes: { fridge: { src: require('../../../assets/game/room/r8_box_fridge.webp'), at: [-0.296, -0.0053, 0.2427, 0.3573] } },
    binBack: { src: require('../../../assets/game/room/r8_binback.webp'), at: [-0.1333, 0.168, 0.1253, 0.1413] },
    binFront: { src: require('../../../assets/game/room/r8_binfront.webp'), at: [-0.1387, 0.176, 0.128, 0.136] },
    binR: 22,
  },
  {
    bg: { src: require('../../../assets/game/room/r9.webp'), at: [-0.56, -0.56, 1.12, 1.64] },
    boxes: { sign: { src: require('../../../assets/game/room/r9_box_sign.webp'), at: [-0.1253, -0.2987, 0.2507, 0.384] } },
    binBack: { src: require('../../../assets/game/room/r9_binback.webp'), at: [0.0027, 0.168, 0.1253, 0.1413] },
    binFront: { src: require('../../../assets/game/room/r9_binfront.webp'), at: [0.0027, 0.176, 0.1333, 0.136] },
    binR: 23,
  },
  {
    bg: { src: require('../../../assets/game/room/r10.webp'), at: [-0.56, -0.56, 1.12, 1.64] },
    boxes: { cabinet: { src: require('../../../assets/game/room/r10_box_cabinet.webp'), at: [-0.1176, 0.1032, 0.2352, 0.1696] }, lift: { src: require('../../../assets/game/room/r10_box_lift.webp'), at: [-0.1368, -0.4048, 0.2736, 0.5088] } },
    binBack: { src: require('../../../assets/game/room/r10_binback.webp'), at: [-0.0472, 0.0312, 0.0944, 0.0936] },
    binFront: { src: require('../../../assets/game/room/r10_binfront.webp'), at: [-0.0496, 0.0328, 0.0992, 0.0936] },
    binR: 24,
  },
];

export const SLING_ART: { bg: Art; sprites: Record<string, Art>; shadows: Record<string, Art>; binW: number }[] = [
  {
    bg: { src: require('../../../assets/game/sling/s1.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      binBack: { src: require('../../../assets/game/sling/s1_binback.webp'), at: [256.0714, 601.4286, 86.3095, 95.2381] },
      binFront: { src: require('../../../assets/game/sling/s1_binfront.webp'), at: [257.5595, 605.8929, 87.7976, 92.2619] },
    },
    shadows: {
      binFront: { src: require('../../../assets/game/sling/s1_binfront_shadow.webp'), at: [277.5595, 638.8929, 120, 124] },
    },
    binW: 74,
  },
  {
    bg: { src: require('../../../assets/game/sling/s2.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      binBack: { src: require('../../../assets/game/sling/s2_binback.webp'), at: [275.4167, 442.2024, 86.3095, 86.3095] },
      binFront: { src: require('../../../assets/game/sling/s2_binfront.webp'), at: [276.9048, 442.2024, 87.7976, 87.7976] },
    },
    shadows: {
      binFront: { src: require('../../../assets/game/sling/s2_binfront_shadow.webp'), at: [296.9048, 475.2024, 120, 120] },
    },
    binW: 74,
  },
  {
    bg: { src: require('../../../assets/game/sling/s3.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      binBack: { src: require('../../../assets/game/sling/s3_binback.webp'), at: [279.881, 602.9167, 77.381, 92.2619] },
      binFront: { src: require('../../../assets/game/sling/s3_binfront.webp'), at: [281.369, 605.8929, 78.869, 92.2619] },
    },
    shadows: {
      binFront: { src: require('../../../assets/game/sling/s3_binfront_shadow.webp'), at: [301.369, 638.8929, 111, 124] },
    },
    binW: 66,
  },
  {
    bg: { src: require('../../../assets/game/sling/s4.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      binBack: { src: require('../../../assets/game/sling/s4_binback.webp'), at: [285.8333, 336.5476, 113.0952, 86.3095] },
      binFront: { src: require('../../../assets/game/sling/s4_binfront.webp'), at: [288.8095, 333.5714, 116.0714, 89.2857] },
    },
    shadows: {
      binFront: { src: require('../../../assets/game/sling/s4_binfront_shadow.webp'), at: [308.8095, 366.5714, 148, 121] },
    },
    binW: 100,
  },
  {
    bg: { src: require('../../../assets/game/sling/s5.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      binBack: { src: require('../../../assets/game/sling/s5_binback.webp'), at: [285.8333, 602.9167, 74.4048, 92.2619] },
      binFront: { src: require('../../../assets/game/sling/s5_binfront.webp'), at: [288.8095, 605.8929, 74.4048, 92.2619] },
    },
    shadows: {
      binFront: { src: require('../../../assets/game/sling/s5_binfront_shadow.webp'), at: [308.8095, 638.8929, 106, 124] },
    },
    binW: 62,
  },
  {
    bg: { src: require('../../../assets/game/sling/s6.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      binBack: { src: require('../../../assets/game/sling/s6_binback.webp'), at: [288.8095, 602.9167, 78.869, 92.2619] },
      binFront: { src: require('../../../assets/game/sling/s6_binfront.webp'), at: [291.7857, 605.8929, 78.869, 92.2619] },
    },
    shadows: {
      binFront: { src: require('../../../assets/game/sling/s6_binfront_shadow.webp'), at: [311.7857, 638.8929, 111, 124] },
    },
    binW: 66,
  },
  {
    bg: { src: require('../../../assets/game/sling/s7.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      wall0: { src: require('../../../assets/game/sling/s7_wall0.webp'), at: [266.4881, -220, 130.9524, 793.1548] },
      binBack: { src: require('../../../assets/game/sling/s7_binback.webp'), at: [288.8095, 474.9405, 78.869, 87.7976] },
      binFront: { src: require('../../../assets/game/sling/s7_binfront.webp'), at: [291.7857, 476.4286, 78.869, 89.2857] },
    },
    shadows: {
      wall0: { src: require('../../../assets/game/sling/s7_wall0_shadow.webp'), at: [286.4881, -187, 163, 825] },
      binFront: { src: require('../../../assets/game/sling/s7_binfront_shadow.webp'), at: [311.7857, 509.4286, 111, 121] },
    },
    binW: 66,
  },
  {
    bg: { src: require('../../../assets/game/sling/s8.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      wall0: { src: require('../../../assets/game/sling/s8_wall0.webp'), at: [236.7262, 509.1667, 86.3095, 19.3452] },
      binBack: { src: require('../../../assets/game/sling/s8_binback.webp'), at: [276.9048, 601.4286, 83.3333, 93.75] },
      binFront: { src: require('../../../assets/game/sling/s8_binfront.webp'), at: [278.3929, 605.8929, 86.3095, 92.2619] },
    },
    shadows: {
      wall0: { src: require('../../../assets/game/sling/s8_wall0_shadow.webp'), at: [256.7262, 542.1667, 118, 51] },
      binFront: { src: require('../../../assets/game/sling/s8_binfront_shadow.webp'), at: [298.3929, 638.8929, 118, 124] },
    },
    binW: 72,
  },
  {
    bg: { src: require('../../../assets/game/sling/s9.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      binBack: { src: require('../../../assets/game/sling/s9_binback.webp'), at: [293.2738, 602.9167, 78.869, 92.2619] },
      binFront: { src: require('../../../assets/game/sling/s9_binfront.webp'), at: [296.25, 605.8929, 80.3571, 92.2619] },
    },
    shadows: {
      binFront: { src: require('../../../assets/game/sling/s9_binfront_shadow.webp'), at: [316.25, 638.8929, 112, 124] },
    },
    binW: 66,
  },
  {
    bg: { src: require('../../../assets/game/sling/s10.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      wall0: { src: require('../../../assets/game/sling/s10_wall0.webp'), at: [175.7143, 460.0595, 107.1429, 17.8571] },
      bumper0: { src: require('../../../assets/game/sling/s10_bumper0.webp'), at: [214.4048, 274.0476, 50.5952, 50.5952] },
      binBack: { src: require('../../../assets/game/sling/s10_binback.webp'), at: [282.8571, 602.9167, 61.0119, 90.7738] },
      binFront: { src: require('../../../assets/game/sling/s10_binfront.webp'), at: [284.3452, 605.8929, 62.5, 90.7738] },
    },
    shadows: {
      wall0: { src: require('../../../assets/game/sling/s10_wall0_shadow.webp'), at: [195.7143, 493.0595, 139, 50] },
      bumper0: { src: require('../../../assets/game/sling/s10_bumper0_shadow.webp'), at: [234.4048, 307.0476, 83, 83] },
      binFront: { src: require('../../../assets/game/sling/s10_binfront_shadow.webp'), at: [304.3452, 638.8929, 94, 123] },
    },
    binW: 50,
  },
];
