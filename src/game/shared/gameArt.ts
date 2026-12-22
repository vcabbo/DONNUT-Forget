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
    binBack: { src: require('../../../assets/game/room/r2_binback.webp'), at: [0.1104, 0.1976, 0.1264, 0.1328] },
    binFront: { src: require('../../../assets/game/room/r2_binfront.webp'), at: [0.1168, 0.2088, 0.1336, 0.1264] },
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
    binBack: { src: require('../../../assets/game/room/r4_binback.webp'), at: [-0.144, 0.2024, 0.12, 0.1344] },
    binFront: { src: require('../../../assets/game/room/r4_binfront.webp'), at: [-0.152, 0.2136, 0.1264, 0.128] },
    binR: 24,
  },
  {
    bg: { src: require('../../../assets/game/room/r5.webp'), at: [-0.56, -0.56, 1.12, 1.64] },
    boxes: { skate: { src: require('../../../assets/game/room/r5_box_skate.webp'), at: [-0.0832, 0.3, 0.1656, 0.048] } },
    binBack: { src: require('../../../assets/game/room/r5_binback.webp'), at: [-0.0616, 0.192, 0.1232, 0.1392] },
    binFront: { src: require('../../../assets/game/room/r5_binfront.webp'), at: [-0.0648, 0.2032, 0.1296, 0.1328] },
    binR: 24,
  },
  {
    bg: { src: require('../../../assets/game/room/r6.webp'), at: [-0.56, -0.56, 1.12, 1.64] },
    boxes: { shelf: { src: require('../../../assets/game/room/r6_box_shelf.webp'), at: [-0.08, 0.02, 0.2088, 0.0792] }, books: { src: require('../../../assets/game/room/r6_box_books.webp'), at: [0.0488, 0.0728, 0.12, 0.2] } },
    binBack: { src: require('../../../assets/game/room/r6_binback.webp'), at: [0.0936, 0.1472, 0.1032, 0.0976] },
    binFront: { src: require('../../../assets/game/room/r6_binfront.webp'), at: [0.0984, 0.1536, 0.1072, 0.0944] },
    binR: 27,
  },
  {
    bg: { src: require('../../../assets/game/room/r7.webp'), at: [-0.56, -0.56, 1.12, 1.64] },
    boxes: { cushion: { src: require('../../../assets/game/room/r7_box_cushion.webp'), at: [-0.2368, 0.3248, 0.4744, 0.236] }, wall: { src: require('../../../assets/game/room/r7_box_wall.webp'), at: [-0.2384, 0.0928, 0.4776, 0.2304] } },
    binBack: { src: require('../../../assets/game/room/r7_binback.webp'), at: [-0.0464, 0.1568, 0.0928, 0.1016] },
    binFront: { src: require('../../../assets/game/room/r7_binfront.webp'), at: [-0.0488, 0.1632, 0.0976, 0.0984] },
    binR: 24,
  },
  {
    bg: { src: require('../../../assets/game/room/r8.webp'), at: [-0.56, -0.56, 1.12, 1.64] },
    boxes: { fridge: { src: require('../../../assets/game/room/r8_box_fridge.webp'), at: [-0.2848, 0.0072, 0.2192, 0.3312] } },
    binBack: { src: require('../../../assets/game/room/r8_binback.webp'), at: [-0.1208, 0.18, 0.0992, 0.1168] },
    binFront: { src: require('../../../assets/game/room/r8_binfront.webp'), at: [-0.1264, 0.1888, 0.104, 0.112] },
    binR: 22,
  },
  {
    bg: { src: require('../../../assets/game/room/r9.webp'), at: [-0.56, -0.56, 1.12, 1.64] },
    boxes: { sign: { src: require('../../../assets/game/room/r9_box_sign.webp'), at: [-0.1136, -0.2872, 0.2272, 0.3592] } },
    binBack: { src: require('../../../assets/game/room/r9_binback.webp'), at: [0.0144, 0.18, 0.1024, 0.1176] },
    binFront: { src: require('../../../assets/game/room/r9_binfront.webp'), at: [0.0152, 0.1888, 0.1072, 0.112] },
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
      binBack: { src: require('../../../assets/game/sling/s1_binback.webp'), at: [256.2281, 602.3684, 85.5263, 94.2982] },
      binFront: { src: require('../../../assets/game/sling/s1_binfront.webp'), at: [257.5439, 606.7544, 87.7193, 92.1053] },
    },
    shadows: {
      binFront: { src: require('../../../assets/game/sling/s1_binfront_shadow.webp'), at: [277.5439, 639.7544, 120, 124] },
    },
    binW: 74,
  },
  {
    bg: { src: require('../../../assets/game/sling/s2.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      binBack: { src: require('../../../assets/game/sling/s2_binback.webp'), at: [275.9649, 442.2807, 85.9649, 87.2807] },
      binFront: { src: require('../../../assets/game/sling/s2_binfront.webp'), at: [277.7193, 442.7193, 88.1579, 88.1579] },
    },
    shadows: {
      binFront: { src: require('../../../assets/game/sling/s2_binfront_shadow.webp'), at: [297.7193, 475.7193, 120, 120] },
    },
    binW: 74,
  },
  {
    bg: { src: require('../../../assets/game/sling/s3.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      binBack: { src: require('../../../assets/game/sling/s3_binback.webp'), at: [279.9123, 602.807, 78.0702, 92.9825] },
      binFront: { src: require('../../../assets/game/sling/s3_binfront.webp'), at: [281.6667, 606.7544, 79.8246, 91.6667] },
    },
    shadows: {
      binFront: { src: require('../../../assets/game/sling/s3_binfront_shadow.webp'), at: [301.6667, 639.7544, 112, 124] },
    },
    binW: 66,
  },
  {
    bg: { src: require('../../../assets/game/sling/s4.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      binBack: { src: require('../../../assets/game/sling/s4_binback.webp'), at: [285.614, 336.5789, 113.1579, 86.4035] },
      binFront: { src: require('../../../assets/game/sling/s4_binfront.webp'), at: [288.6842, 333.5088, 116.6667, 89.4737] },
    },
    shadows: {
      binFront: { src: require('../../../assets/game/sling/s4_binfront_shadow.webp'), at: [308.6842, 366.5088, 149, 121] },
    },
    binW: 100,
  },
  {
    bg: { src: require('../../../assets/game/sling/s5.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      binBack: { src: require('../../../assets/game/sling/s5_binback.webp'), at: [286.9298, 603.2456, 74.1228, 92.5439] },
      binFront: { src: require('../../../assets/game/sling/s5_binfront.webp'), at: [288.6842, 606.7544, 75.4386, 91.2281] },
    },
    shadows: {
      binFront: { src: require('../../../assets/game/sling/s5_binfront_shadow.webp'), at: [308.6842, 639.7544, 107, 123] },
    },
    binW: 62,
  },
  {
    bg: { src: require('../../../assets/game/sling/s6.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      binBack: { src: require('../../../assets/game/sling/s6_binback.webp'), at: [289.5614, 602.807, 78.5088, 92.9825] },
      binFront: { src: require('../../../assets/game/sling/s6_binfront.webp'), at: [291.7544, 606.7544, 79.8246, 91.6667] },
    },
    shadows: {
      binFront: { src: require('../../../assets/game/sling/s6_binfront_shadow.webp'), at: [311.7544, 639.7544, 112, 124] },
    },
    binW: 66,
  },
  {
    bg: { src: require('../../../assets/game/sling/s7.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      wall0: { src: require('../../../assets/game/sling/s7_wall0.webp'), at: [266.3158, -220, 129.386, 793.8596] },
      binBack: { src: require('../../../assets/game/sling/s7_binback.webp'), at: [289.5614, 475.614, 78.5088, 88.1579] },
      binFront: { src: require('../../../assets/game/sling/s7_binfront.webp'), at: [291.7544, 476.9298, 79.8246, 88.5965] },
    },
    shadows: {
      wall0: { src: require('../../../assets/game/sling/s7_wall0_shadow.webp'), at: [286.3158, -187, 161, 826] },
      binFront: { src: require('../../../assets/game/sling/s7_binfront_shadow.webp'), at: [311.7544, 509.9298, 112, 121] },
    },
    binW: 66,
  },
  {
    bg: { src: require('../../../assets/game/sling/s8.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      wall0: { src: require('../../../assets/game/sling/s8_wall0.webp'), at: [236.4912, 510.2632, 86.8421, 18.8596] },
      binBack: { src: require('../../../assets/game/sling/s8_binback.webp'), at: [276.8421, 602.3684, 84.2105, 93.8596] },
      binFront: { src: require('../../../assets/game/sling/s8_binfront.webp'), at: [278.5965, 606.7544, 86.4035, 92.1053] },
    },
    shadows: {
      wall0: { src: require('../../../assets/game/sling/s8_wall0_shadow.webp'), at: [256.4912, 543.2632, 119, 51] },
      binFront: { src: require('../../../assets/game/sling/s8_binfront_shadow.webp'), at: [298.5965, 639.7544, 118, 124] },
    },
    binW: 72,
  },
  {
    bg: { src: require('../../../assets/game/sling/s9.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      binBack: { src: require('../../../assets/game/sling/s9_binback.webp'), at: [294.386, 602.807, 78.5088, 92.9825] },
      binFront: { src: require('../../../assets/game/sling/s9_binfront.webp'), at: [296.5789, 606.7544, 80.7018, 91.6667] },
    },
    shadows: {
      binFront: { src: require('../../../assets/game/sling/s9_binfront_shadow.webp'), at: [316.5789, 639.7544, 113, 124] },
    },
    binW: 66,
  },
  {
    bg: { src: require('../../../assets/game/sling/s10.webp'), at: [-110, -220, 620, 940] },
    sprites: {
      wall0: { src: require('../../../assets/game/sling/s10_wall0.webp'), at: [176.8421, 460.7018, 106.1404, 18.4211] },
      bumper0: { src: require('../../../assets/game/sling/s10_bumper0.webp'), at: [214.5614, 274.2982, 50.8772, 50.8772] },
      binBack: { src: require('../../../assets/game/sling/s10_binback.webp'), at: [283.4211, 603.6842, 61.4035, 91.2281] },
      binFront: { src: require('../../../assets/game/sling/s10_binfront.webp'), at: [284.7368, 606.7544, 63.1579, 90.3509] },
    },
    shadows: {
      wall0: { src: require('../../../assets/game/sling/s10_wall0_shadow.webp'), at: [196.8421, 493.7018, 138, 50] },
      bumper0: { src: require('../../../assets/game/sling/s10_bumper0_shadow.webp'), at: [234.5614, 307.2982, 83, 83] },
      binFront: { src: require('../../../assets/game/sling/s10_binfront_shadow.webp'), at: [304.7368, 639.7544, 95, 122] },
    },
    binW: 50,
  },
];
