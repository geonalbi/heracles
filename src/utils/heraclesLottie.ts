import type { HeraclesMood } from '../components/HeraclesLogo';

export interface HeraclesLottieColors {
  canvas: string;
  ink: string;
  crimson?: string;
  gold?: string;
}

function hexToLottieRgba(hex: string): [number, number, number, number] {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16) / 255;
    const g = parseInt(clean[1] + clean[1], 16) / 255;
    const b = parseInt(clean[2] + clean[2], 16) / 255;
    return [r, g, b, 1];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    return [r, g, b, 1];
  }
  return [0.07, 0.06, 0.05, 1];
}

function quadToCubicInOut(
  p0: [number, number],
  q: [number, number],
  p2: [number, number],
): { o0: [number, number]; i2: [number, number] } {
  const c1: [number, number] = [
    p0[0] + (2 / 3) * (q[0] - p0[0]),
    p0[1] + (2 / 3) * (q[1] - p0[1]),
  ];
  const c2: [number, number] = [
    p2[0] + (2 / 3) * (q[0] - p2[0]),
    p2[1] + (2 / 3) * (q[1] - p2[1]),
  ];
  return {
    o0: [c1[0] - p0[0], c1[1] - p0[1]],
    i2: [c2[0] - p2[0], c2[1] - p2[1]],
  };
}

function staticProp<T>(k: T) {
  return { a: 0, k };
}

function keyframeScalar(
  frames: Array<{ t: number; s: number }>,
) {
  return {
    a: 1,
    k: frames.map((f, idx) => {
      const next = frames[idx + 1];
      if (!next) return { t: f.t, s: [f.s] };
      return {
        t: f.t,
        s: [f.s],
        e: [next.s],
        i: { x: [0.42], y: [1] },
        o: { x: [0.58], y: [0] },
      };
    }),
  };
}

function keyframeVec2(
  frames: Array<{ t: number; s: [number, number] }>,
) {
  return {
    a: 1,
    k: frames.map((f, idx) => {
      const next = frames[idx + 1];
      if (!next) return { t: f.t, s: [f.s[0], f.s[1], 0] };
      return {
        t: f.t,
        s: [f.s[0], f.s[1], 0],
        e: [next.s[0], next.s[1], 0],
        i: { x: [0.42, 0.42], y: [1, 1] },
        o: { x: [0.58, 0.58], y: [0, 0] },
      };
    }),
  };
}

function keyframeScale2D(
  frames: Array<{ t: number; s: [number, number] }>,
) {
  return {
    a: 1,
    k: frames.map((f, idx) => {
      const next = frames[idx + 1];
      if (!next) return { t: f.t, s: [f.s[0], f.s[1], 100] };
      return {
        t: f.t,
        s: [f.s[0], f.s[1], 100],
        e: [next.s[0], next.s[1], 100],
        i: { x: [0.42, 0.42, 0.42], y: [1, 1, 1] },
        o: { x: [0.58, 0.58, 0.58], y: [0, 0, 0] },
      };
    }),
  };
}

function cloneShape<T>(shape: T): T {
  return JSON.parse(JSON.stringify(shape)) as T;
}

function keyframeShape(
  frames: Array<{ t: number; s: Record<string, unknown> }>,
) {
  return {
    a: 1,
    k: frames.map((f, idx) => {
      const next = frames[idx + 1];
      if (!next) return { t: f.t, s: [cloneShape(f.s)] };
      return {
        t: f.t,
        s: [cloneShape(f.s)],
        e: [cloneShape(next.s)],
        i: { x: 0.22, y: 1 },
        o: { x: 0.36, y: 0 },
      };
    }),
  };
}

/**
 * Generates a Bodymovin/Lottie v5.7+ animation JSON for the canonical F1-3 Heracles
 * emblem with mood-specific keyframes and theme-matched colors.
 */
export function buildHeraclesLottie(
  mood: HeraclesMood,
  colors: HeraclesLottieColors,
): Record<string, unknown> {
  const inkRgba = hexToLottieRgba(colors.ink);
  const canvasRgba = hexToLottieRgba(colors.canvas);
  const crimsonRgba = hexToLottieRgba(colors.crimson ?? '#B82936');
  const goldRgba = hexToLottieRgba(colors.gold ?? '#C89B4B');

  const op = mood === 'strain' ? 60 : 120;

  // 13-vertex canonical base profile (shared topology with duckFacePath for 60fps Lottie morphing)
  const baseProfilePath = {
    c: true,
    v: [
      [48, 22],
      [67, 34],
      [74, 47],
      [68, 50],
      [70, 54],
      [67, 56],
      [69, 59],
      [68.0, 63.2],
      [56, 76],
      [55, 76],
      [55, 108],
      [29, 108],
      [30, 60],
    ],
    i: [
      [-11, 4],
      [-2, -9],
      [0, 0],
      [3, 0],
      [0, 0],
      [0, 0],
      [0, 0],
      [0.6, -1.5],
      [9, -1],
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
    ],
    o: [
      [10, -1],
      [0, 0],
      [0, 2],
      [0, 0],
      [0, 0],
      [0, 0],
      [0.4, 1.5],
      [0.8, 5.2],
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
      [0, -12],
    ],
  };

  // 13-vertex sassy duck-face profile (same vertex count & winding for buttery smooth morph)
  const duckFacePath = {
    c: true,
    v: [
      [48, 22],
      [67, 34],
      [74, 47],
      [68.4, 50.2],
      [74.4, 53.6],
      [70.4, 56.2],
      [73.8, 59.2],
      [67.2, 63.0],
      [56, 76],
      [55, 76],
      [55, 108],
      [29, 108],
      [30, 60],
    ],
    i: [
      [-11, 4],
      [-2, -9],
      [0, 0],
      [3, 0],
      [-1.4, -1.6],
      [1.2, -0.6],
      [1.4, -1.4],
      [2.2, -1.0],
      [9, -1],
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
    ],
    o: [
      [10, -1],
      [0, 0],
      [0, 2],
      [1.6, 0.8],
      [1.2, 1.4],
      [1.4, 0.6],
      [-0.8, 2.0],
      [1.0, 5.5],
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
      [0, -12],
    ],
  };

  // Smoothly morph base <-> duck-face on 'clockIt' so frame 0 & frame 120 match base pose 100%
  const profileShape =
    mood === 'clockIt'
      ? {
          ty: 'sh',
          nm: 'ProfileDuckMorph',
          ks: keyframeShape([
            { t: 0, s: baseProfilePath },
            { t: 16, s: duckFacePath },
            { t: 94, s: duckFacePath },
            { t: 114, s: baseProfilePath },
            { t: 120, s: baseProfilePath },
          ]),
        }
      : {
          ty: 'sh',
          nm: 'Profile',
          ks: staticProp(baseProfilePath),
        };

  const curls: Array<[number, number, number]> = [
    [38, 28, 8],
    [48, 23, 8.5],
    [59, 25, 7],
    [31, 38, 8],
    [30, 49, 6.5],
  ];

  // Headband open path: M 29 40 C 40 32 54 29 67 32
  const headbandShape = {
    ty: 'sh',
    nm: 'HeadbandPath',
    ks: staticProp({
      c: false,
      v: [
        [29, 40],
        [67, 32],
      ],
      i: [
        [0, 0],
        [-13, -3],
      ],
      o: [
        [11, -8],
        [0, 0],
      ],
    }),
  };

  // Profile smile cut-in seamlessly continuing from the silhouette mouth notch (67, 56)
  // Exits exact center of V-notch (68.6, 56.1) and sweeps gently UP into cheek (62.0, 54.8)
  const smirkQ = quadToCubicInOut([68.6, 56.1], [65.0, 56.1], [62.0, 54.8]);
  const smirkShape = {
    ty: 'sh',
    nm: 'SmirkPath',
    ks: staticProp({
      c: false,
      v: [
        [68.6, 56.1],
        [62.0, 54.8],
      ],
      i: [[0, 0], smirkQ.i2],
      o: [smirkQ.o0, [0, 0]],
    }),
  };

  // Taut grimace cut-in anchored to mouth notch (67, 56) for strain
  const strainMouthShape = {
    ty: 'sh',
    nm: 'StrainMouthPath',
    ks: staticProp({
      c: false,
      v: [
        [68.6, 56.1],
        [62.0, 56.8],
      ],
      i: [
        [0, 0],
        [0, 0],
      ],
      o: [
        [0, 0],
        [0, 0],
      ],
    }),
  };

  // Sad downward frown cut-in anchored to mouth notch (67, 56) for heartbreak
  const frownQ = quadToCubicInOut([68.6, 56.1], [65.0, 55.6], [62.0, 58.2]);
  const frownMouthShape = {
    ty: 'sh',
    nm: 'FrownMouthPath',
    ks: staticProp({
      c: false,
      v: [
        [68.6, 56.1],
        [62.0, 58.2],
      ],
      i: [[0, 0], frownQ.i2],
      o: [frownQ.o0, [0, 0]],
    }),
  };

  // Battle shout open mouth cut-in anchored to mouth notch (67, 56) for warCry
  const warCryTopQ = quadToCubicInOut([69.2, 54.4], [64.4, 53.6], [61.2, 56.2]);
  const warCryBotQ = quadToCubicInOut([61.2, 56.2], [64.4, 59.0], [69.2, 58.0]);
  const warCryMouthShape = {
    ty: 'sh',
    nm: 'WarCryMouthPath',
    ks: staticProp({
      c: true,
      v: [
        [69.2, 54.4],
        [61.2, 56.2],
        [69.2, 58.0],
      ],
      i: [
        [0, 0],
        warCryTopQ.i2,
        warCryBotQ.i2,
      ],
      o: [
        warCryTopQ.o0,
        warCryBotQ.o0,
        [0, 0],
      ],
    }),
  };

  // Brow path (ONLY the eyebrow performs the emote; eyeball strictly stays a ball)
  const browQ = quadToCubicInOut([55, 36.8], [60, 34.2], [65, 37.0]);
  const winkBrowQ = quadToCubicInOut([55, 37.2], [60, 34.8], [65, 37.4]);
  const isArchedBrow =
    mood === 'smirk' ||
    mood === 'flex' ||
    mood === 'aura' ||
    mood === 'clockIt' ||
    mood === 'letsCook' ||
    mood === 'nod' ||
    mood === 'beastMode' ||
    mood === 'salute' ||
    mood === 'peaceOut' ||
    mood === 'scholar';
  const browShape = isArchedBrow
    ? {
        ty: 'sh',
        nm: 'BrowPath',
        ks: staticProp({
          c: false,
          v: [
            [55, 36.8],
            [65, 37.0],
          ],
          i: [[0, 0], browQ.i2],
          o: [browQ.o0, [0, 0]],
        }),
      }
    : mood === 'wink'
      ? {
          ty: 'sh',
          nm: 'BrowPath',
          ks: staticProp({
            c: false,
            v: [
              [55, 37.2],
              [65, 37.4],
            ],
            i: [[0, 0], winkBrowQ.i2],
            o: [winkBrowQ.o0, [0, 0]],
          }),
        }
      : {
          ty: 'sh',
          nm: 'BrowPath',
          ks: staticProp({
            c: false,
            v:
              mood === 'heartbreak'
                ? [
                    [55, 39.2],
                    [65, 35.8],
                  ]
                : mood === 'judge' || mood === 'sideEye'
                  ? [
                      [55, 39.0],
                      [65, 37.2],
                    ]
                  : mood === 'strain' || mood === 'lockedIn' || mood === 'warCry'
                    ? [
                        [55, 35.2],
                        [65, 38.4],
                      ]
                    : [
                        [55, 37.6],
                        [65, 38.2],
                      ],
            i: [
              [0, 0],
              [0, 0],
            ],
            o: [
              [0, 0],
              [0, 0],
            ],
          }),
        };

  // HeadPivot keyframes by mood (neck stays pinned below)
  const headRotation =
    mood === 'smirk' || mood === 'flex' || mood === 'aura'
      ? keyframeScalar([
          { t: 0, s: 0 },
          { t: 26, s: -4.2 },
          { t: 58, s: 1.8 },
          { t: 92, s: -1.2 },
          { t: 120, s: 0 },
        ])
      : mood === 'beastMode'
        ? keyframeScalar([
            { t: 0, s: 0 },
            { t: 22, s: -5.4 },
            { t: 52, s: -2.0 },
            { t: 84, s: -4.6 },
            { t: 120, s: 0 },
          ])
        : mood === 'warCry'
          ? keyframeScalar([
              { t: 0, s: 0 },
              { t: 16, s: -5.5 },
              { t: 32, s: 3.4 },
              { t: 52, s: -4.8 },
              { t: 74, s: 2.6 },
              { t: 120, s: 0 },
            ])
          : mood === 'heartbreak'
            ? keyframeScalar([
                { t: 0, s: 0 },
                { t: 32, s: 5.8 },
                { t: 88, s: 6.4 },
                { t: 120, s: 0 },
              ])
            : mood === 'salute'
              ? keyframeScalar([
                  { t: 0, s: 0 },
                  { t: 22, s: -2.8 },
                  { t: 88, s: -2.8 },
                  { t: 120, s: 0 },
                ])
              : mood === 'peaceOut'
                ? keyframeScalar([
                    { t: 0, s: 0 },
                    { t: 24, s: -3.2 },
                    { t: 60, s: 2.0 },
                    { t: 94, s: -2.4 },
                    { t: 120, s: 0 },
                  ])
                : mood === 'scholar'
                  ? keyframeScalar([
                      { t: 0, s: 0 },
                      { t: 34, s: 2.6 },
                      { t: 86, s: -1.6 },
                      { t: 120, s: 0 },
                    ])
                  : mood === 'loading'
                    ? keyframeScalar([
                        { t: 0, s: -1.8 },
                        { t: 60, s: 1.8 },
                        { t: 120, s: -1.8 },
                      ])
                    : mood === 'letsCook'
                      ? keyframeScalar([
                          { t: 0, s: 0 },
                          { t: 16, s: -3.2 },
                          { t: 28, s: -4.2 },
                          { t: 36, s: 2.2 },
                          { t: 52, s: -3.6 },
                          { t: 62, s: 2.4 },
                          { t: 94, s: -1.5 },
                          { t: 120, s: 0 },
                        ])
                      : mood === 'clockIt'
                      ? keyframeScalar([
                          { t: 0, s: 0 },
                          { t: 16, s: -4.2 },
                          { t: 28, s: -4.5 },
                          { t: 34, s: 1.5 },
                          { t: 48, s: -3.5 },
                          { t: 58, s: -3.8 },
                          { t: 64, s: 2.0 },
                          { t: 92, s: 1.2 },
                          { t: 120, s: 0 },
                        ])
                      : mood === 'nod'
                        ? keyframeScalar([
                            { t: 0, s: 0 },
                            { t: 18, s: 4.5 },
                            { t: 36, s: -1.0 },
                            { t: 54, s: 4.5 },
                            { t: 72, s: 0 },
                            { t: 120, s: 0 },
                          ])
                        : mood === 'judge' || mood === 'sideEye'
                          ? keyframeScalar([
                              { t: 0, s: 0 },
                              { t: 30, s: 3.2 },
                              { t: 88, s: 3.2 },
                              { t: 120, s: 0 },
                            ])
                          : mood === 'wink'
                            ? keyframeScalar([
                                { t: 0, s: 0 },
                                { t: 54, s: 0 },
                                { t: 78, s: -3.5 },
                                { t: 120, s: 0 },
                              ])
                            : mood === 'strain'
                              ? keyframeScalar([
                                  { t: 0, s: -1.4 },
                                  { t: 15, s: 2.0 },
                                  { t: 30, s: -1.8 },
                                  { t: 45, s: 1.6 },
                                  { t: 60, s: -1.4 },
                                ])
                              : mood === 'lockedIn'
                                ? keyframeScalar([
                                    { t: 0, s: 2.4 },
                                    { t: 60, s: 2.8 },
                                    { t: 120, s: 2.4 },
                                  ])
                                : keyframeScalar([
                                    { t: 0, s: 0 },
                                    { t: 55, s: -1.6 },
                                    { t: 120, s: 0 },
                                  ]);

  const headPos =
    mood === 'clockIt' || mood === 'letsCook' || mood === 'salute' || mood === 'peaceOut'
      ? keyframeVec2([
          { t: 0, s: [42, 88] },
          { t: 16, s: [35.5, 88] },
          { t: 94, s: [35.5, 88] },
          { t: 120, s: [42, 88] },
        ])
      : staticProp([42, 88, 0]);

  const headScale =
    mood === 'strain'
      ? keyframeScale2D([
          { t: 0, s: [100, 100] },
          { t: 28, s: [103.5, 98.5] },
          { t: 60, s: [100, 100] },
        ])
      : mood === 'warCry' || mood === 'beastMode'
        ? keyframeScale2D([
            { t: 0, s: [100, 100] },
            { t: 24, s: [104, 98] },
            { t: 54, s: [99, 102] },
            { t: 120, s: [100, 100] },
          ])
        : mood === 'smirk' || mood === 'flex' || mood === 'aura'
          ? keyframeScale2D([
              { t: 0, s: [100, 100] },
              { t: 28, s: [102, 99] },
              { t: 58, s: [99.5, 101] },
              { t: 120, s: [100, 100] },
            ])
          : staticProp([100, 100, 100]);

  // Secondary follow-through bounce on Headband (3-frame delay)
  const headbandPos =
    mood === 'strain'
      ? keyframeVec2([
          { t: 0, s: [0, 0] },
          { t: 18, s: [0, -1.1] },
          { t: 40, s: [0, 0.8] },
          { t: 60, s: [0, 0] },
        ])
      : keyframeVec2([
          { t: 0, s: [0, 0] },
          { t: 32, s: [0, -1.0] },
          { t: 68, s: [0, 0.6] },
          { t: 120, s: [0, 0] },
        ]);

  // Eyeball strictly remains a fixed round ball at all times (only the eyebrow performs the emote)
  const eyePos = staticProp([60.5, 42.2, 0]);
  const eyeScale = staticProp([100, 100, 100]);

  const layers: Array<Record<string, unknown>> = [
    // Layer 1: Root Rig (matches translate(-8, 2) scale(1.12))
    {
      ddd: 0,
      ind: 1,
      ty: 3,
      nm: 'Rig',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: staticProp(0),
        p: staticProp([-8, 2, 0]),
        a: staticProp([0, 0, 0]),
        s: staticProp([112, 112, 100]),
      },
      ip: 0,
      op,
      st: 0,
    },
  ];

  // Background Layer 15: Expanding golden halo behind Heracles (Aura / BeastMode / Loading)
  if (mood === 'aura' || mood === 'beastMode' || mood === 'loading') {
    layers.push({
      ddd: 0,
      ind: 15,
      ty: 4,
      parent: 1,
      nm: 'AuraRing',
      sr: 1,
      ks: {
        o: keyframeScalar([
          { t: 0, s: 78 },
          { t: 60, s: 22 },
          { t: 120, s: 78 },
        ]),
        r: staticProp(0),
        p: staticProp([48, 52, 0]),
        a: staticProp([48, 52, 0]),
        s: keyframeScale2D([
          { t: 0, s: [82, 82] },
          { t: 60, s: [118, 118] },
          { t: 120, s: [82, 82] },
        ]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'RingGroup',
          it: [
            {
              ty: 'el',
              nm: 'AuraCircle',
              p: staticProp([48, 52]),
              s: staticProp([66, 66]),
            },
            {
              ty: 'st',
              nm: 'AuraStroke',
              c: staticProp(goldRgba),
              o: staticProp(100),
              w: staticProp(3.0),
              lc: 2,
              lj: 2,
            },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  }

  // Secondary Crimson Shockwave Halo behind Heracles for BeastMode
  if (mood === 'beastMode') {
    layers.push({
      ddd: 0,
      ind: 24,
      ty: 4,
      parent: 1,
      nm: 'BeastShockwave',
      sr: 1,
      ks: {
        o: keyframeScalar([
          { t: 0, s: 18 },
          { t: 60, s: 72 },
          { t: 120, s: 18 },
        ]),
        r: staticProp(0),
        p: staticProp([48, 52, 0]),
        a: staticProp([48, 52, 0]),
        s: keyframeScale2D([
          { t: 0, s: [116, 116] },
          { t: 60, s: [80, 80] },
          { t: 120, s: [116, 116] },
        ]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'ShockwaveGroup',
          it: [
            {
              ty: 'el',
              nm: 'ShockwaveCircle',
              p: staticProp([48, 52]),
              s: staticProp([68, 68]),
            },
            {
              ty: 'st',
              nm: 'ShockwaveStroke',
              c: staticProp(crimsonRgba),
              o: staticProp(100),
              w: staticProp(2.6),
              lc: 2,
              lj: 2,
            },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  }

  layers.push(
    // Layer 3: HeadPivot (anchored at collar base [42, 88] so unified Head+Neck rotates & squashes seamlessly)
    {
      ddd: 0,
      ind: 3,
      ty: 3,
      parent: 1,
      nm: 'HeadPivot',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: headRotation,
        p: headPos,
        a: staticProp([42, 88, 0]),
        s: headScale,
      },
      ip: 0,
      op,
      st: 0,
    },
    // Layer 4: Head & Curls
    {
      ddd: 0,
      ind: 4,
      ty: 4,
      parent: 3,
      nm: 'HeadAndCurls',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: staticProp(0),
        p: staticProp([0, 0, 0]),
        a: staticProp([0, 0, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'HeadGroup',
          it: [
            ...curls.map(([cx, cy, r], i) => ({
              ty: 'el',
              nm: `Curl${i + 1}`,
              p: staticProp([cx, cy]),
              s: staticProp([r * 2, r * 2]),
            })),
            profileShape,
            { ty: 'fl', nm: 'HeadFill', c: staticProp(inkRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    },
    // Layer 5: Crimson Headband (with secondary bounce)
    {
      ddd: 0,
      ind: 5,
      ty: 4,
      parent: 3,
      nm: 'Headband',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: staticProp(0),
        p: headbandPos,
        a: staticProp([0, 0, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'HeadbandGroup',
          it: [
            headbandShape,
            {
              ty: 'st',
              nm: 'HeadbandStroke',
              c: staticProp(crimsonRgba),
              o: staticProp(100),
              w: staticProp(4.5),
              lc: 2,
              lj: 2,
            },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    },
    // Layer 6: Brow (sole facial emote driver above the round ball eye)
    {
      ddd: 0,
      ind: 6,
      ty: 4,
      parent: 3,
      nm: 'Brow',
      sr: 1,
      ks: {
        o: staticProp(100),
        r:
          mood === 'judge' || mood === 'sideEye'
            ? keyframeScalar([
                { t: 0, s: 0 },
                { t: 25, s: -5.0 },
                { t: 88, s: -5.0 },
                { t: 120, s: 0 },
              ])
            : mood === 'clockIt'
              ? keyframeScalar([
                  { t: 0, s: 0 },
                  { t: 28, s: -2.0 },
                  { t: 34, s: -6.0 },
                  { t: 48, s: -1.5 },
                  { t: 58, s: -2.0 },
                  { t: 64, s: -6.5 },
                  { t: 92, s: -3.5 },
                  { t: 120, s: 0 },
                ])
              : mood === 'smirk' || mood === 'flex' || mood === 'aura'
                ? keyframeScalar([
                    { t: 0, s: 0 },
                    { t: 26, s: -4.5 },
                    { t: 62, s: 0 },
                    { t: 120, s: 0 },
                  ])
                : mood === 'wink'
                  ? keyframeScalar([
                      { t: 0, s: 0 },
                      { t: 48, s: 0 },
                      { t: 58, s: -5.5 },
                      { t: 68, s: 0 },
                      { t: 78, s: -4.5 },
                      { t: 92, s: 0 },
                      { t: 120, s: 0 },
                    ])
                  : mood === 'strain' || mood === 'lockedIn'
                    ? keyframeScalar([
                        { t: 0, s: 0 },
                        { t: 22, s: 4.0 },
                        { t: 44, s: 1.5 },
                        { t: 60, s: 0 },
                      ])
                    : staticProp(0),
        p:
          mood === 'judge' || mood === 'sideEye'
            ? keyframeVec2([
                { t: 0, s: [60, 38] },
                { t: 25, s: [60, 37.0] },
                { t: 88, s: [60, 37.0] },
                { t: 120, s: [60, 38] },
              ])
            : mood === 'clockIt'
              ? keyframeVec2([
                  { t: 0, s: [60, 38] },
                  { t: 28, s: [60, 37.4] },
                  { t: 34, s: [60, 35.4] },
                  { t: 48, s: [60, 37.4] },
                  { t: 58, s: [60, 37.4] },
                  { t: 64, s: [60, 35.2] },
                  { t: 92, s: [60, 36.4] },
                  { t: 120, s: [60, 38] },
                ])
              : mood === 'smirk' || mood === 'flex' || mood === 'aura'
                ? keyframeVec2([
                    { t: 0, s: [60, 38] },
                    { t: 26, s: [60, 35.8] },
                    { t: 62, s: [60, 38] },
                    { t: 120, s: [60, 38] },
                  ])
                : mood === 'wink'
                  ? keyframeVec2([
                      { t: 0, s: [60, 38] },
                      { t: 48, s: [60, 38] },
                      { t: 58, s: [60, 35.2] },
                      { t: 68, s: [60, 38] },
                      { t: 78, s: [60, 35.5] },
                      { t: 92, s: [60, 38] },
                      { t: 120, s: [60, 38] },
                    ])
                  : mood === 'strain' || mood === 'lockedIn'
                    ? keyframeVec2([
                        { t: 0, s: [60, 38] },
                        { t: 22, s: [60, 38.5] },
                        { t: 44, s: [60, 38.1] },
                        { t: 60, s: [60, 38] },
                      ])
                    : keyframeVec2([
                        { t: 0, s: [60, 38] },
                        { t: 55, s: [60, 37.1] },
                        { t: 120, s: [60, 38] },
                      ]),
        a: staticProp([60, 38, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'BrowGroup',
          it: [
            browShape,
            {
              ty: 'st',
              nm: 'BrowStroke',
              c: staticProp(canvasRgba),
              o: staticProp(100),
              w: staticProp(mood === 'strain' || mood === 'lockedIn' ? 2.5 : 2.4),
              lc: 2,
              lj: 2,
            },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    },
    // Layer 7: Eye (strictly a perfect circular ball at all times)
    {
      ddd: 0,
      ind: 7,
      ty: 4,
      parent: 3,
      nm: 'Eye',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: staticProp(0),
        p: eyePos,
        a: staticProp([60.5, 42.2, 0]),
        s: eyeScale,
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'EyeGroup',
          it: [
            {
              ty: 'el',
              nm: 'EyeBall',
              p: staticProp([60.5, 42.2]),
              s: staticProp([4.0, 4.0]),
            },
            { ty: 'fl', nm: 'EyeFill', c: staticProp(canvasRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    },
  );

  // Layer 8: Mouth — locked strictly to silhouette mouth notch
  if (
    mood === 'smirk' ||
    mood === 'wink' ||
    mood === 'flex' ||
    mood === 'letsCook' ||
    mood === 'aura' ||
    mood === 'nod' ||
    mood === 'beastMode' ||
    mood === 'salute' ||
    mood === 'peaceOut'
  ) {
    layers.push({
      ddd: 0,
      ind: 8,
      ty: 4,
      parent: 3,
      nm: 'MouthSmirk',
      sr: 1,
      ks: {
        o:
          mood === 'letsCook' || mood === 'salute' || mood === 'peaceOut'
            ? keyframeScalar([
                { t: 0, s: 0 },
                { t: 14, s: 100 },
                { t: 96, s: 100 },
                { t: 114, s: 0 },
                { t: 120, s: 0 },
              ])
            : staticProp(100),
        r: staticProp(0),
        p: staticProp([68.2, 56.1, 0]),
        a: staticProp([68.2, 56.1, 0]),
        s: keyframeScale2D([
          { t: 0, s: [88, 100] },
          { t: 28, s: [104, 100] },
          { t: 62, s: [98, 100] },
          { t: 120, s: [88, 100] },
        ]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'SmirkGroup',
          it: [
            smirkShape,
            {
              ty: 'st',
              nm: 'SmirkStroke',
              c: staticProp(canvasRgba),
              o: staticProp(100),
              w: staticProp(1.8),
              lc: 2,
              lj: 2,
            },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  } else if (mood === 'clockIt') {
    // Sleek duck-face pout crease fades in/out smoothly with the lip morph
    layers.push({
      ddd: 0,
      ind: 8,
      ty: 4,
      parent: 3,
      nm: 'DuckPoutCrease',
      sr: 1,
      ks: {
        o: keyframeScalar([
          { t: 0, s: 0 },
          { t: 8, s: 0 },
          { t: 16, s: 100 },
          { t: 94, s: 100 },
          { t: 108, s: 0 },
          { t: 120, s: 0 },
        ]),
        r: staticProp(0),
        p: staticProp([71.2, 56.2, 0]),
        a: staticProp([71.2, 56.2, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'PoutGroup',
          it: [
            {
              ty: 'sh',
              nm: 'PoutCreasePath',
              ks: staticProp({
                c: false,
                v: [
                  [71.6, 56.2],
                  [67.2, 56.2],
                ],
                i: [[0, 0], [0, 0]],
                o: [[0, 0], [0, 0]],
              }),
            },
            {
              ty: 'st',
              nm: 'PoutStroke',
              c: staticProp(canvasRgba),
              o: staticProp(100),
              w: staticProp(1.5),
              lc: 2,
              lj: 2,
            },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  } else if (mood === 'warCry') {
    layers.push({
      ddd: 0,
      ind: 8,
      ty: 4,
      parent: 3,
      nm: 'WarCryMouth',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: staticProp(0),
        p: staticProp([68.8, 56.2, 0]),
        a: staticProp([68.8, 56.2, 0]),
        s: keyframeScale2D([
          { t: 0, s: [65, 55] },
          { t: 18, s: [112, 118] },
          { t: 36, s: [92, 90] },
          { t: 54, s: [115, 122] },
          { t: 90, s: [95, 95] },
          { t: 120, s: [65, 55] },
        ]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'WarCryMouthGroup',
          it: [
            warCryMouthShape,
            { ty: 'fl', nm: 'WarCryFill', c: staticProp(canvasRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  } else if (mood === 'heartbreak') {
    layers.push({
      ddd: 0,
      ind: 8,
      ty: 4,
      parent: 3,
      nm: 'HeartbreakMouth',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: staticProp(0),
        p: staticProp([68.2, 56.1, 0]),
        a: staticProp([68.2, 56.1, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'FrownGroup',
          it: [
            frownMouthShape,
            {
              ty: 'st',
              nm: 'FrownStroke',
              c: staticProp(canvasRgba),
              o: staticProp(100),
              w: staticProp(1.9),
              lc: 2,
              lj: 2,
            },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  } else if (mood === 'strain') {
    layers.push({
      ddd: 0,
      ind: 8,
      ty: 4,
      parent: 3,
      nm: 'StrainMouth',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: staticProp(0),
        p: staticProp([68.2, 56.1, 0]),
        a: staticProp([68.2, 56.1, 0]),
        s: keyframeScale2D([
          { t: 0, s: [94, 100] },
          { t: 24, s: [106, 100] },
          { t: 48, s: [96, 100] },
          { t: 60, s: [94, 100] },
        ]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'StrainMouthGroup',
          it: [
            strainMouthShape,
            {
              ty: 'st',
              nm: 'StrainMouthStroke',
              c: staticProp(canvasRgba),
              o: staticProp(100),
              w: staticProp(1.9),
              lc: 2,
              lj: 2,
            },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  }

  // Layer 9: Sweat Drop (Judge / Strain)
  if (mood === 'judge' || mood === 'strain') {
    const sweatQ1 = quadToCubicInOut([79, 27], [83, 32], [83, 34.5]);
    const sweatQ2 = quadToCubicInOut([75, 34.5], [75, 32], [79, 27]);
    layers.push({
      ddd: 0,
      ind: 9,
      ty: 4,
      parent: 3,
      nm: 'SweatDrop',
      sr: 1,
      ks: {
        o:
          mood === 'strain'
            ? keyframeScalar([
                { t: 0, s: 0 },
                { t: 14, s: 100 },
                { t: 46, s: 95 },
                { t: 60, s: 0 },
              ])
            : keyframeScalar([
                { t: 0, s: 0 },
                { t: 25, s: 100 },
                { t: 90, s: 95 },
                { t: 120, s: 0 },
              ]),
        r: staticProp(0),
        p:
          mood === 'strain'
            ? keyframeVec2([
                { t: 0, s: [79, 27] },
                { t: 60, s: [79, 39] },
              ])
            : keyframeVec2([
                { t: 0, s: [79, 28] },
                { t: 120, s: [79, 37] },
              ]),
        a: staticProp([79, 33, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'SweatGroup',
          it: [
            {
              ty: 'sh',
              nm: 'SweatPath',
              ks: staticProp({
                c: true,
                v: [
                  [79, 27],
                  [83, 34.5],
                  [79, 38.5],
                  [75, 34.5],
                ],
                i: [sweatQ2.i2, sweatQ1.i2, [2.2, 0], [0, 2.2]],
                o: [sweatQ1.o0, [0, 2.2], [-2.2, 0], sweatQ2.o0],
              }),
            },
            { ty: 'fl', nm: 'SweatFill', c: staticProp(crimsonRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  }

  // Layer 10+: Multi-Spark Victory Burst (Smirk / Flex / Aura / BeastMode)
  if (mood === 'smirk' || mood === 'flex' || mood === 'aura' || mood === 'beastMode') {
    const sparks: Array<{ ind: number; x: number; y: number; scale: number; phase: number }> = [
      { ind: 10, x: 79, y: 26, scale: 100, phase: 0 },
      { ind: 11, x: 71, y: 15, scale: 62, phase: 22 },
      { ind: 12, x: 86, y: 39, scale: 52, phase: 44 },
    ];
    for (const sp of sparks) {
      layers.push({
        ddd: 0,
        ind: sp.ind,
        ty: 4,
        parent: 3,
        nm: `VictorySpark_${sp.ind}`,
        sr: 1,
        ks: {
          o: keyframeScalar([
            { t: 0, s: 55 },
            { t: (45 + sp.phase) % 120, s: 100 },
            { t: 120, s: 55 },
          ]),
          r: keyframeScalar([
            { t: 0, s: 0 },
            { t: 60, s: 25 },
            { t: 120, s: 0 },
          ]),
          p: staticProp([sp.x, sp.y, 0]),
          a: staticProp([79, 27, 0]),
          s: keyframeScale2D([
            { t: 0, s: [sp.scale * 0.72, sp.scale * 0.72] },
            { t: 60, s: [sp.scale * 1.18, sp.scale * 1.18] },
            { t: 120, s: [sp.scale * 0.72, sp.scale * 0.72] },
          ]),
        },
        shapes: [
          {
            ty: 'gr',
            nm: 'SparkGroup',
            it: [
              {
                ty: 'sh',
                nm: 'SparkPath',
                ks: staticProp({
                  c: true,
                  v: [
                    [79, 20],
                    [81, 25],
                    [86, 27],
                    [81, 29],
                    [79, 34],
                    [77, 29],
                    [72, 27],
                    [77, 25],
                  ],
                  i: Array(8).fill([0, 0]),
                  o: Array(8).fill([0, 0]),
                }),
              },
              { ty: 'fl', nm: 'SparkFill', c: staticProp(goldRgba), o: staticProp(100) },
              { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
            ],
          },
        ],
        ip: 0,
        op,
        st: 0,
      });
    }
  }

  // Layers 18-23: "Clock It" — True viral sassy flat-pinch ("clock, clock!"):
  // Cocked sassy wrist, crimson wrist cuff, fanned back fingers (pinky out!),
  // STRAIGHT flat-pinching index + thumb (NO OK/bingo O-circle!), manicured crimson tips,
  // and double gold/crimson snap burst.
  if (mood === 'clockIt') {
    const pinkyQ = quadToCubicInOut([70.6, 61.5], [70.2, 54.0], [72.4, 48.2]);
    const ringQ = quadToCubicInOut([73.0, 59.5], [73.6, 51.8], [76.2, 46.2]);
    const middleQ = quadToCubicInOut([75.4, 58.6], [77.2, 50.8], [80.4, 45.8]);
    const cuffQ = quadToCubicInOut([67.2, 76.0], [71.4, 74.6], [75.6, 75.2]);

    // Layer 18: ClockArmPivot (sassy cocked wrist pop + recoil on each flat pinch)
    layers.push({
      ddd: 0,
      ind: 18,
      ty: 3,
      parent: 1,
      nm: 'ClockArmPivot',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: keyframeScalar([
          { t: 0, s: 14 },
          { t: 16, s: 3 },
          { t: 28, s: 0 },
          { t: 33, s: 6.5 },
          { t: 48, s: 1.5 },
          { t: 58, s: 0 },
          { t: 63, s: 7.0 },
          { t: 92, s: 3.5 },
          { t: 120, s: 14 },
        ]),
        p: keyframeVec2([
          { t: 0, s: [71, 144] },
          { t: 16, s: [71, 95] },
          { t: 28, s: [71, 93.5] },
          { t: 33, s: [71, 96.2] },
          { t: 48, s: [71, 93.8] },
          { t: 58, s: [71, 93.2] },
          { t: 63, s: [71, 96.4] },
          { t: 92, s: [71, 95] },
          { t: 120, s: [71, 144] },
        ]),
        a: staticProp([71, 96, 0]),
        s: staticProp([100, 100, 100]),
      },
      ip: 0,
      op,
      st: 0,
    });

    // Layer 19: Raised Forearm, Cocked Sassy Palm & Flush Crimson Wrist Cuff
    layers.push({
      ddd: 0,
      ind: 19,
      ty: 4,
      parent: 18,
      nm: 'ClockArmAndPalm',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: staticProp(0),
        p: staticProp([0, 0, 0]),
        a: staticProp([0, 0, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'WristCuffGroup',
          it: [
            {
              ty: 'sh',
              nm: 'WristCuffPath',
              ks: staticProp({
                c: false,
                v: [
                  [67.2, 76.0],
                  [75.6, 75.2],
                ],
                i: [[0, 0], cuffQ.i2],
                o: [cuffQ.o0, [0, 0]],
              }),
            },
            {
              ty: 'st',
              nm: 'WristCuffStroke',
              c: staticProp(crimsonRgba),
              o: staticProp(100),
              w: staticProp(3.0),
              lc: 2,
              lj: 2,
            },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'ArmPalmGroup',
          it: [
            {
              ty: 'sh',
              nm: 'ForearmPalmPath',
              ks: staticProp({
                c: true,
                v: [
                  [60.8, 116],
                  [64.8, 86],
                  [67.2, 75.5],
                  [68.4, 65.5],
                  [71.2, 59.5],
                  [76.8, 58.2],
                  [78.6, 63.0],
                  [78.2, 68.2],
                  [76.0, 75.5],
                  [75.8, 89],
                  [74.5, 116],
                ],
                i: [
                  [0, 0],
                  [-1.0, 6],
                  [-0.6, 3.5],
                  [-0.4, 3],
                  [-1.2, 1.5],
                  [-1.8, -0.3],
                  [0.6, -1.5],
                  [0.6, -1.6],
                  [1.0, -2.2],
                  [0.6, -5.0],
                  [0, 0],
                ],
                o: [
                  [1.4, -10],
                  [0.9, -4.5],
                  [0.4, -3.5],
                  [0.6, -2.5],
                  [1.8, -0.6],
                  [1.0, 1.4],
                  [0.2, 1.8],
                  [-0.6, 2.4],
                  [0.4, 4.5],
                  [-0.5, 8.0],
                  [0, 0],
                ],
              }),
            },
            { ty: 'fl', nm: 'ArmFill', c: staticProp(inkRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });

    // Layer 20: Sassy Fanned Back Fingers (Pinky out, Ring, Middle) with snappy recoil
    layers.push({
      ddd: 0,
      ind: 20,
      ty: 4,
      parent: 18,
      nm: 'ClockBackFingers',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: keyframeScalar([
          { t: 0, s: 0 },
          { t: 28, s: 2 },
          { t: 33, s: -7 },
          { t: 44, s: 0 },
          { t: 58, s: 2 },
          { t: 63, s: -8 },
          { t: 76, s: 0 },
          { t: 120, s: 0 },
        ]),
        p: staticProp([74.0, 59.0, 0]),
        a: staticProp([74.0, 59.0, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'KnuckleCuts',
          it: [
            {
              ty: 'sh',
              nm: 'Cut1',
              ks: staticProp({ c: false, v: [[71.8, 59.4], [72.6, 55.2]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            {
              ty: 'sh',
              nm: 'Cut2',
              ks: staticProp({ c: false, v: [[74.2, 58.6], [75.6, 54.4]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            { ty: 'st', nm: 'CutStroke', c: staticProp(canvasRgba), o: staticProp(100), w: staticProp(0.95), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'PinkyGroup',
          it: [
            {
              ty: 'sh',
              nm: 'PinkyPath',
              ks: staticProp({
                c: false,
                v: [
                  [70.6, 61.5],
                  [72.4, 48.2],
                ],
                i: [[0, 0], pinkyQ.i2],
                o: [pinkyQ.o0, [0, 0]],
              }),
            },
            { ty: 'st', nm: 'PinkyStroke', c: staticProp(inkRgba), o: staticProp(100), w: staticProp(2.5), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'RingGroup',
          it: [
            {
              ty: 'sh',
              nm: 'RingPath',
              ks: staticProp({
                c: false,
                v: [
                  [73.0, 59.5],
                  [76.2, 46.2],
                ],
                i: [[0, 0], ringQ.i2],
                o: [ringQ.o0, [0, 0]],
              }),
            },
            { ty: 'st', nm: 'RingStroke', c: staticProp(inkRgba), o: staticProp(100), w: staticProp(2.8), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'MiddleGroup',
          it: [
            {
              ty: 'sh',
              nm: 'MiddlePath',
              ks: staticProp({
                c: false,
                v: [
                  [75.4, 58.6],
                  [80.4, 45.8],
                ],
                i: [[0, 0], middleQ.i2],
                o: [middleQ.o0, [0, 0]],
              }),
            },
            { ty: 'st', nm: 'MiddleStroke', c: staticProp(inkRgba), o: staticProp(100), w: staticProp(3.0), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });

    // Layer 21: STRAIGHT Flat-Pinching Index Finger + Manicured Crimson Tip (NO curved O-loop!)
    layers.push({
      ddd: 0,
      ind: 21,
      ty: 4,
      parent: 18,
      nm: 'ClockIndexFinger',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: keyframeScalar([
          { t: 0, s: -20 },
          { t: 16, s: -20 },
          { t: 28, s: -23 },
          { t: 33, s: 2 },
          { t: 38, s: 0 },
          { t: 52, s: -22 },
          { t: 58, s: -23 },
          { t: 63, s: 2 },
          { t: 68, s: 0 },
          { t: 92, s: 0 },
          { t: 120, s: -20 },
        ]),
        p: staticProp([76.2, 58.6, 0]),
        a: staticProp([76.2, 58.6, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'IndexNailTip',
          it: [
            {
              ty: 'sh',
              nm: 'IndexNailPath',
              ks: staticProp({
                c: false,
                v: [
                  [85.8, 58.5],
                  [87.5, 58.2],
                ],
                i: [[0, 0], [0, 0]],
                o: [[0, 0], [0, 0]],
              }),
            },
            { ty: 'st', nm: 'IndexNailStroke', c: staticProp(crimsonRgba), o: staticProp(100), w: staticProp(2.3), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'IndexFingerGroup',
          it: [
            {
              ty: 'sh',
              nm: 'IndexFingerPath',
              ks: staticProp({
                c: false,
                v: [
                  [76.2, 58.6],
                  [86.2, 58.6],
                ],
                i: [[0, 0], [0, 0]],
                o: [[0, 0], [0, 0]],
              }),
            },
            { ty: 'st', nm: 'IndexStroke', c: staticProp(inkRgba), o: staticProp(100), w: staticProp(3.3), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });

    // Layer 22: STRAIGHT Flat-Pinching Thumb + Manicured Crimson Tip (claps flat onto index!)
    layers.push({
      ddd: 0,
      ind: 22,
      ty: 4,
      parent: 18,
      nm: 'ClockThumb',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: keyframeScalar([
          { t: 0, s: 18 },
          { t: 16, s: 18 },
          { t: 28, s: 22 },
          { t: 33, s: -2 },
          { t: 38, s: 0 },
          { t: 52, s: 20 },
          { t: 58, s: 22 },
          { t: 63, s: -2 },
          { t: 68, s: 0 },
          { t: 92, s: 0 },
          { t: 120, s: 18 },
        ]),
        p: staticProp([76.2, 62.2, 0]),
        a: staticProp([76.2, 62.2, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'ThumbNailTip',
          it: [
            {
              ty: 'sh',
              nm: 'ThumbNailPath',
              ks: staticProp({
                c: false,
                v: [
                  [85.6, 61.5],
                  [87.2, 61.8],
                ],
                i: [[0, 0], [0, 0]],
                o: [[0, 0], [0, 0]],
              }),
            },
            { ty: 'st', nm: 'ThumbNailStroke', c: staticProp(crimsonRgba), o: staticProp(100), w: staticProp(2.3), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'ThumbGroup',
          it: [
            {
              ty: 'sh',
              nm: 'ThumbPath',
              ks: staticProp({
                c: false,
                v: [
                  [76.2, 62.2],
                  [85.8, 61.5],
                ],
                i: [[0, 0], [0, 0]],
                o: [[0, 0], [0, 0]],
              }),
            },
            { ty: 'st', nm: 'ThumbStroke', c: staticProp(inkRgba), o: staticProp(100), w: staticProp(3.5), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });

    // Layer 23: Crisp Double Zesty Snap Burst right at the flat pinch point [86.8, 60.0]
    layers.push({
      ddd: 0,
      ind: 23,
      ty: 4,
      parent: 18,
      nm: 'ClockSnapBurst',
      sr: 1,
      ks: {
        o: keyframeScalar([
          { t: 0, s: 0 },
          { t: 31, s: 0 },
          { t: 33, s: 100 },
          { t: 42, s: 90 },
          { t: 48, s: 0 },
          { t: 61, s: 0 },
          { t: 63, s: 100 },
          { t: 74, s: 90 },
          { t: 82, s: 0 },
          { t: 120, s: 0 },
        ]),
        r: staticProp(0),
        p: staticProp([86.8, 60.0, 0]),
        a: staticProp([86.8, 60.0, 0]),
        s: keyframeScale2D([
          { t: 0, s: [30, 30] },
          { t: 31, s: [30, 30] },
          { t: 34, s: [104, 104] },
          { t: 48, s: [110, 110] },
          { t: 52, s: [30, 30] },
          { t: 61, s: [30, 30] },
          { t: 64, s: [106, 106] },
          { t: 82, s: [112, 112] },
          { t: 120, s: [30, 30] },
        ]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'SnapRaysGold',
          it: [
            {
              ty: 'sh',
              nm: 'RayUpRight',
              ks: staticProp({ c: false, v: [[88.2, 55.6], [91.0, 51.8]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            {
              ty: 'sh',
              nm: 'RayRight',
              ks: staticProp({ c: false, v: [[89.0, 60.0], [92.2, 60.0]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            {
              ty: 'sh',
              nm: 'RayDownRight',
              ks: staticProp({ c: false, v: [[88.2, 64.4], [91.0, 68.0]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            { ty: 'st', nm: 'GoldRayStroke', c: staticProp(goldRgba), o: staticProp(100), w: staticProp(2.2), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'SnapAccentCrimson',
          it: [
            {
              ty: 'sh',
              nm: 'MiniRayTop',
              ks: staticProp({ c: false, v: [[88.8, 57.6], [91.4, 56.0]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            {
              ty: 'sh',
              nm: 'MiniRayBot',
              ks: staticProp({ c: false, v: [[88.8, 62.4], [91.4, 64.0]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            { ty: 'st', nm: 'CrimsonRayStroke', c: staticProp(crimsonRgba), o: staticProp(100), w: staticProp(1.8), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'SnapStar',
          it: [
            {
              ty: 'sh',
              nm: 'StarGlint',
              ks: staticProp({
                c: true,
                v: [
                  [86.8, 44.2],
                  [87.8, 46.8],
                  [90.4, 47.8],
                  [87.8, 48.8],
                  [86.8, 51.4],
                  [85.8, 48.8],
                  [83.2, 47.8],
                  [85.8, 46.8],
                ],
                i: Array(8).fill([0, 0]),
                o: Array(8).fill([0, 0]),
              }),
            },
            { ty: 'fl', nm: 'StarFill', c: staticProp(goldRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  }

  // Layer 14: "Locked In" — Focus speed-lines radiating behind head
  if (mood === 'lockedIn') {
    layers.push({
      ddd: 0,
      ind: 14,
      ty: 4,
      parent: 1,
      nm: 'LockedInLines',
      sr: 1,
      ks: {
        o: keyframeScalar([
          { t: 0, s: 45 },
          { t: 60, s: 100 },
          { t: 120, s: 45 },
        ]),
        r: staticProp(0),
        p: staticProp([0, 0, 0]),
        a: staticProp([0, 0, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'SpeedLines',
          it: [
            {
              ty: 'sh',
              nm: 'Line1',
              ks: staticProp({
                c: false,
                v: [[14, 24], [24, 28]],
                i: [[0, 0], [0, 0]],
                o: [[0, 0], [0, 0]],
              }),
            },
            {
              ty: 'sh',
              nm: 'Line2',
              ks: staticProp({
                c: false,
                v: [[12, 36], [21, 37]],
                i: [[0, 0], [0, 0]],
                o: [[0, 0], [0, 0]],
              }),
            },
            {
              ty: 'sh',
              nm: 'Line3',
              ks: staticProp({
                c: false,
                v: [[15, 48], [23, 47]],
                i: [[0, 0], [0, 0]],
                o: [[0, 0], [0, 0]],
              }),
            },
            {
              ty: 'st',
              nm: 'SpeedStroke',
              c: staticProp(crimsonRgba),
              o: staticProp(100),
              w: staticProp(2.4),
              lc: 2,
              lj: 2,
            },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  }

  // Layer 16: "Bombastic Side-Eye" — "..." deadpan dots
  if (mood === 'sideEye') {
    layers.push({
      ddd: 0,
      ind: 16,
      ty: 4,
      parent: 1,
      nm: 'SideEyeDots',
      sr: 1,
      ks: {
        o: keyframeScalar([
          { t: 0, s: 25 },
          { t: 35, s: 100 },
          { t: 90, s: 100 },
          { t: 120, s: 25 },
        ]),
        r: staticProp(0),
        p: staticProp([0, 0, 0]),
        a: staticProp([0, 0, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'DotsGroup',
          it: [
            { ty: 'el', nm: 'Dot1', p: staticProp([75, 29]), s: staticProp([3.2, 3.2]) },
            { ty: 'el', nm: 'Dot2', p: staticProp([81, 29]), s: staticProp([3.2, 3.2]) },
            { ty: 'el', nm: 'Dot3', p: staticProp([87, 29]), s: staticProp([3.2, 3.2]) },
            { ty: 'fl', nm: 'DotsFill', c: staticProp(crimsonRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  }

  // Layer 17: "No Cap / Fr" — Crisp confirmation spark on nod
  if (mood === 'nod') {
    layers.push({
      ddd: 0,
      ind: 17,
      ty: 4,
      parent: 1,
      nm: 'NodCheck',
      sr: 1,
      ks: {
        o: keyframeScalar([
          { t: 0, s: 0 },
          { t: 45, s: 100 },
          { t: 95, s: 100 },
          { t: 120, s: 0 },
        ]),
        r: staticProp(0),
        p: staticProp([80, 26, 0]),
        a: staticProp([80, 26, 0]),
        s: keyframeScale2D([
          { t: 0, s: [60, 60] },
          { t: 55, s: [112, 112] },
          { t: 120, s: [90, 90] },
        ]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'CheckGroup',
          it: [
            {
              ty: 'sh',
              nm: 'CheckPath',
              ks: staticProp({
                c: false,
                v: [
                  [75, 27],
                  [79, 31],
                  [86, 22],
                ],
                i: [[0, 0], [0, 0], [0, 0]],
                o: [[0, 0], [0, 0], [0, 0]],
              }),
            },
            {
              ty: 'st',
              nm: 'CheckStroke',
              c: staticProp(goldRgba),
              o: staticProp(100),
              w: staticProp(2.8),
              lc: 2,
              lj: 2,
            },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  }

  // Layer 25: "War Cry" (Begin New Labour) — Crimson battle lightning arcs + shout shock lines
  if (mood === 'warCry') {
    layers.push({
      ddd: 0,
      ind: 25,
      ty: 4,
      parent: 1,
      nm: 'WarCryFX',
      sr: 1,
      ks: {
        o: keyframeScalar([
          { t: 0, s: 30 },
          { t: 20, s: 100 },
          { t: 54, s: 100 },
          { t: 95, s: 70 },
          { t: 120, s: 30 },
        ]),
        r: staticProp(0),
        p: staticProp([74, 54, 0]),
        a: staticProp([74, 54, 0]),
        s: keyframeScale2D([
          { t: 0, s: [75, 75] },
          { t: 20, s: [112, 112] },
          { t: 54, s: [116, 116] },
          { t: 120, s: [75, 75] },
        ]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'ShoutWaves',
          it: [
            {
              ty: 'sh',
              nm: 'Wave1',
              ks: staticProp({ c: false, v: [[76, 48], [84, 42]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            {
              ty: 'sh',
              nm: 'Wave2',
              ks: staticProp({ c: false, v: [[78, 55], [88, 54]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            {
              ty: 'sh',
              nm: 'Wave3',
              ks: staticProp({ c: false, v: [[76, 62], [84, 67]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            { ty: 'st', nm: 'WaveStroke', c: staticProp(crimsonRgba), o: staticProp(100), w: staticProp(2.6), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'BattleBolt',
          it: [
            {
              ty: 'sh',
              nm: 'BoltPath',
              ks: staticProp({
                c: false,
                v: [
                  [77, 16],
                  [72, 24],
                  [78, 25],
                  [73, 34],
                ],
                i: [[0, 0], [0, 0], [0, 0], [0, 0]],
                o: [[0, 0], [0, 0], [0, 0], [0, 0]],
              }),
            },
            { ty: 'st', nm: 'BoltStroke', c: staticProp(goldRgba), o: staticProp(100), w: staticProp(2.6), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  }

  // Layers 26-27: "Heartbreak" (Abandon Workout) — Falling teardrop + cracked crimson heart
  if (mood === 'heartbreak') {
    const tearQ1 = quadToCubicInOut([61.5, 46.5], [63.8, 49.5], [63.8, 51.0]);
    const tearQ2 = quadToCubicInOut([59.2, 51.0], [59.2, 49.5], [61.5, 46.5]);
    layers.push({
      ddd: 0,
      ind: 26,
      ty: 4,
      parent: 3,
      nm: 'HeartbreakTear',
      sr: 1,
      ks: {
        o: keyframeScalar([
          { t: 0, s: 0 },
          { t: 18, s: 100 },
          { t: 92, s: 95 },
          { t: 120, s: 0 },
        ]),
        r: staticProp(0),
        p: keyframeVec2([
          { t: 0, s: [61.5, 45.5] },
          { t: 120, s: [61.5, 59.5] },
        ]),
        a: staticProp([61.5, 50.0, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'TearGroup',
          it: [
            {
              ty: 'sh',
              nm: 'TearPath',
              ks: staticProp({
                c: true,
                v: [
                  [61.5, 46.5],
                  [63.8, 51.0],
                  [61.5, 53.3],
                  [59.2, 51.0],
                ],
                i: [tearQ2.i2, tearQ1.i2, [1.2, 0], [0, 1.2]],
                o: [tearQ1.o0, [0, 1.2], [-1.2, 0], tearQ2.o0],
              }),
            },
            { ty: 'fl', nm: 'TearFill', c: staticProp(canvasRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });

    layers.push({
      ddd: 0,
      ind: 27,
      ty: 4,
      parent: 1,
      nm: 'BrokenHeart',
      sr: 1,
      ks: {
        o: keyframeScalar([
          { t: 0, s: 40 },
          { t: 28, s: 100 },
          { t: 92, s: 100 },
          { t: 120, s: 40 },
        ]),
        r: keyframeScalar([
          { t: 0, s: -6 },
          { t: 60, s: 6 },
          { t: 120, s: -6 },
        ]),
        p: keyframeVec2([
          { t: 0, s: [80, 29] },
          { t: 60, s: [80, 25] },
          { t: 120, s: [80, 29] },
        ]),
        a: staticProp([80, 27, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'HeartCrack',
          it: [
            {
              ty: 'sh',
              nm: 'CrackZig',
              ks: staticProp({
                c: false,
                v: [
                  [80.0, 22.8],
                  [78.8, 26.2],
                  [81.2, 28.4],
                  [79.8, 32.0],
                ],
                i: [[0, 0], [0, 0], [0, 0], [0, 0]],
                o: [[0, 0], [0, 0], [0, 0], [0, 0]],
              }),
            },
            { ty: 'st', nm: 'CrackStroke', c: staticProp(canvasRgba), o: staticProp(100), w: staticProp(1.7), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'HeartBody',
          it: [
            {
              ty: 'sh',
              nm: 'HeartPath',
              ks: staticProp({
                c: true,
                v: [
                  [80, 24],
                  [86, 22],
                  [80, 33],
                  [74, 22],
                ],
                i: [
                  [-2, -3],
                  [0, -4],
                  [4, -3],
                  [-3, -2],
                ],
                o: [
                  [2, -3],
                  [3, 4],
                  [-4, -3],
                  [0, -4],
                ],
              }),
            },
            { ty: 'fl', nm: 'HeartFill', c: staticProp(crimsonRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  }

  // Layer 28: "Beast Mode" (Heavy / Monster Workout Finished) — Floating Golden Olympian Crown + Sparks
  if (mood === 'beastMode') {
    layers.push({
      ddd: 0,
      ind: 28,
      ty: 4,
      parent: 3,
      nm: 'BeastCrown',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: keyframeScalar([
          { t: 0, s: -8 },
          { t: 60, s: -2 },
          { t: 120, s: -8 },
        ]),
        p: keyframeVec2([
          { t: 0, s: [48, 12] },
          { t: 60, s: [48, 9] },
          { t: 120, s: [48, 12] },
        ]),
        a: staticProp([48, 12, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'CrownGroup',
          it: [
            {
              ty: 'sh',
              nm: 'CrownPath',
              ks: staticProp({
                c: true,
                v: [
                  [38, 16],
                  [39, 7],
                  [44, 12],
                  [48, 5],
                  [52, 12],
                  [57, 7],
                  [58, 16],
                ],
                i: Array(7).fill([0, 0]),
                o: Array(7).fill([0, 0]),
              }),
            },
            { ty: 'fl', nm: 'CrownFill', c: staticProp(goldRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  }

  // Layer 29: "Salute" (Logging In / Welcome Back) — Raised arm + crimson cuff + crisp 2-finger Olympian salute + glint
  if (mood === 'salute') {
    const salCuffQ = quadToCubicInOut([69.0, 62.5], [73.5, 61.5], [78.0, 62.2]);
    layers.push({
      ddd: 0,
      ind: 29,
      ty: 4,
      parent: 1,
      nm: 'SaluteArm',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: keyframeScalar([
          { t: 0, s: 18 },
          { t: 22, s: 0 },
          { t: 88, s: 0 },
          { t: 120, s: 18 },
        ]),
        p: keyframeVec2([
          { t: 0, s: [74, 122] },
          { t: 22, s: [74, 92] },
          { t: 88, s: [74, 92] },
          { t: 120, s: [74, 122] },
        ]),
        a: staticProp([74, 92, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'SaluteGlint',
          it: [
            {
              ty: 'sh',
              nm: 'GlintStar',
              ks: staticProp({
                c: true,
                v: [
                  [79, 20],
                  [80.4, 23.4],
                  [83.8, 24.8],
                  [80.4, 26.2],
                  [79, 29.6],
                  [77.6, 26.2],
                  [74.2, 24.8],
                  [77.6, 23.4],
                ],
                i: Array(8).fill([0, 0]),
                o: Array(8).fill([0, 0]),
              }),
            },
            { ty: 'fl', nm: 'GlintFill', c: staticProp(goldRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'SaluteCuff',
          it: [
            {
              ty: 'sh',
              nm: 'SalCuffPath',
              ks: staticProp({
                c: false,
                v: [
                  [69.0, 62.5],
                  [78.0, 62.2],
                ],
                i: [[0, 0], salCuffQ.i2],
                o: [salCuffQ.o0, [0, 0]],
              }),
            },
            { ty: 'st', nm: 'SalCuffStroke', c: staticProp(crimsonRgba), o: staticProp(100), w: staticProp(3.0), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'SaluteFingers',
          it: [
            {
              ty: 'sh',
              nm: 'SalFinger1',
              ks: staticProp({ c: false, v: [[72.0, 46.5], [64.0, 32.5]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            {
              ty: 'sh',
              nm: 'SalFinger2',
              ks: staticProp({ c: false, v: [[75.5, 46.0], [67.8, 31.8]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            { ty: 'st', nm: 'SalFingerStroke', c: staticProp(inkRgba), o: staticProp(100), w: staticProp(3.4), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'SaluteForearm',
          it: [
            {
              ty: 'sh',
              nm: 'SalForearmPath',
              ks: staticProp({
                c: true,
                v: [
                  [67.0, 114],
                  [69.2, 62],
                  [70.2, 46.5],
                  [77.8, 46.5],
                  [78.2, 62],
                  [79.5, 114],
                ],
                i: Array(6).fill([0, 0]),
                o: Array(6).fill([0, 0]),
              }),
            },
            { ty: 'fl', nm: 'SalArmFill', c: staticProp(inkRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  }

  // Layer 30: "Peace Out" (Logging Off / Farewell) — Raised arm + crimson cuff + crisp V peace sign
  if (mood === 'peaceOut') {
    const peaceCuffQ = quadToCubicInOut([69.0, 74.2], [73.5, 73.0], [78.0, 73.6]);
    layers.push({
      ddd: 0,
      ind: 30,
      ty: 4,
      parent: 1,
      nm: 'PeaceHand',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: keyframeScalar([
          { t: 0, s: -6 },
          { t: 30, s: 6 },
          { t: 60, s: -6 },
          { t: 90, s: 6 },
          { t: 120, s: -6 },
        ]),
        p: staticProp([73.5, 92, 0]),
        a: staticProp([73.5, 92, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'PeaceCuff',
          it: [
            {
              ty: 'sh',
              nm: 'PeaceCuffPath',
              ks: staticProp({
                c: false,
                v: [
                  [69.0, 74.2],
                  [78.0, 73.6],
                ],
                i: [[0, 0], peaceCuffQ.i2],
                o: [peaceCuffQ.o0, [0, 0]],
              }),
            },
            { ty: 'st', nm: 'PeaceCuffStroke', c: staticProp(crimsonRgba), o: staticProp(100), w: staticProp(3.0), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'PeaceV',
          it: [
            {
              ty: 'sh',
              nm: 'PeaceLeft',
              ks: staticProp({ c: false, v: [[72.2, 60.0], [67.0, 41.5]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            {
              ty: 'sh',
              nm: 'PeaceRight',
              ks: staticProp({ c: false, v: [[75.8, 60.0], [82.6, 42.0]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            { ty: 'st', nm: 'PeaceVStroke', c: staticProp(inkRgba), o: staticProp(100), w: staticProp(3.6), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'PeacePalmArm',
          it: [
            {
              ty: 'sh',
              nm: 'PeaceArmPath',
              ks: staticProp({
                c: true,
                v: [
                  [65.0, 114],
                  [68.8, 74],
                  [68.5, 62],
                  [71.5, 58],
                  [77.5, 58],
                  [80.2, 63],
                  [78.2, 74],
                  [78.5, 114],
                ],
                i: Array(8).fill([0, 0]),
                o: Array(8).fill([0, 0]),
              }),
            },
            { ty: 'fl', nm: 'PeaceFill', c: staticProp(inkRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  }

  // Layer 31: "Scholar" (Checking Atlas) — Floating Golden Magnifying Astrolabe Lens + Data Glint
  if (mood === 'scholar') {
    layers.push({
      ddd: 0,
      ind: 31,
      ty: 4,
      parent: 1,
      nm: 'ScholarLens',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: keyframeScalar([
          { t: 0, s: -4 },
          { t: 60, s: 5 },
          { t: 120, s: -4 },
        ]),
        p: keyframeVec2([
          { t: 0, s: [80, 39] },
          { t: 60, s: [80, 35] },
          { t: 120, s: [80, 39] },
        ]),
        a: staticProp([80, 38, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'LensGroup',
          it: [
            {
              ty: 'el',
              nm: 'LensRing',
              p: staticProp([80, 34]),
              s: staticProp([14, 14]),
            },
            {
              ty: 'sh',
              nm: 'LensHandle',
              ks: staticProp({ c: false, v: [[85.2, 39.2], [90.5, 45.2]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            { ty: 'st', nm: 'LensStroke', c: staticProp(goldRgba), o: staticProp(100), w: staticProp(2.6), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'LensDot',
          it: [
            { ty: 'el', nm: 'CenterDot', p: staticProp([80, 34]), s: staticProp([3.2, 3.2]) },
            { ty: 'fl', nm: 'DotFill', c: staticProp(crimsonRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  }

  // Layer 32: "Loading" (App Splash) — Rising Gold Forge Embers
  if (mood === 'loading') {
    const embers: Array<{ ind: number; x: number; yStart: number; yEnd: number; s: number }> = [
      { ind: 32, x: 76, yStart: 62, yEnd: 24, s: 3.6 },
      { ind: 33, x: 85, yStart: 50, yEnd: 18, s: 2.8 },
      { ind: 34, x: 20, yStart: 54, yEnd: 20, s: 3.0 },
    ];
    for (const em of embers) {
      layers.push({
        ddd: 0,
        ind: em.ind,
        ty: 4,
        parent: 1,
        nm: `LoadingEmber_${em.ind}`,
        sr: 1,
        ks: {
          o: keyframeScalar([
            { t: 0, s: 0 },
            { t: 30, s: 100 },
            { t: 95, s: 85 },
            { t: 120, s: 0 },
          ]),
          r: staticProp(0),
          p: keyframeVec2([
            { t: 0, s: [em.x, em.yStart] },
            { t: 120, s: [em.x, em.yEnd] },
          ]),
          a: staticProp([em.x, em.yStart, 0]),
          s: staticProp([100, 100, 100]),
        },
        shapes: [
          {
            ty: 'gr',
            nm: 'EmberGroup',
            it: [
              { ty: 'el', nm: 'EmberDot', p: staticProp([em.x, em.yStart]), s: staticProp([em.s, em.s]) },
              { ty: 'fl', nm: 'EmberFill', c: staticProp(goldRgba), o: staticProp(100) },
              { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
            ],
          },
        ],
        ip: 0,
        op,
        st: 0,
      });
    }
  }

  // Layers 35-38: "Let's Cook" (Chef Heracles) — Tall pleated marble chef toque with crimson band,
  // raised athletic arm with crimson cuff holding a sizzling cast-iron skillet, double pan-toss flip,
  // and flaring crimson + gold flames & sizzle sparks.
  if (mood === 'letsCook') {
    const chefCuffQ = quadToCubicInOut([61.5, 81.5], [66.2, 80.2], [71.0, 81.0]);

    // Layer 35: Pleated Chef Toque Hat (parented to HeadPivot so it bobs with Heracles!)
    layers.push({
      ddd: 0,
      ind: 35,
      ty: 4,
      parent: 3,
      nm: 'ChefToqueHat',
      sr: 1,
      ks: {
        o: keyframeScalar([
          { t: 0, s: 0 },
          { t: 12, s: 100 },
          { t: 98, s: 100 },
          { t: 114, s: 0 },
          { t: 120, s: 0 },
        ]),
        r: keyframeScalar([
          { t: 0, s: -10 },
          { t: 16, s: -6 },
          { t: 36, s: -2 },
          { t: 62, s: -8 },
          { t: 98, s: -6 },
          { t: 120, s: -10 },
        ]),
        p: keyframeVec2([
          { t: 0, s: [47, 10] },
          { t: 14, s: [47, 20] },
          { t: 98, s: [47, 20] },
          { t: 116, s: [47, 10] },
          { t: 120, s: [47, 10] },
        ]),
        a: staticProp([47, 20, 0]),
        s: keyframeScale2D([
          { t: 0, s: [65, 50] },
          { t: 14, s: [106, 106] },
          { t: 22, s: [100, 100] },
          { t: 98, s: [100, 100] },
          { t: 116, s: [65, 50] },
          { t: 120, s: [65, 50] },
        ]),
      },
      shapes: [
        // Crimson chef band along bottom of toque (in front of toque base)
        {
          ty: 'gr',
          nm: 'ToqueCrimsonBand',
          it: [
            {
              ty: 'sh',
              nm: 'BandPath',
              ks: staticProp({
                c: false,
                v: [
                  [35.2, 20.5],
                  [59.0, 20.0],
                ],
                i: [[0, 0], [0, 0]],
                o: [[0, 0], [0, 0]],
              }),
            },
            { ty: 'st', nm: 'BandStroke', c: staticProp(crimsonRgba), o: staticProp(100), w: staticProp(2.6), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        // Subtle vertical chef pleats inside the white/marble toque
        {
          ty: 'gr',
          nm: 'ToquePleats',
          it: [
            {
              ty: 'sh',
              nm: 'Pleat1',
              ks: staticProp({ c: false, v: [[42.5, 11.2], [43.0, 17.5]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            {
              ty: 'sh',
              nm: 'Pleat2',
              ks: staticProp({ c: false, v: [[51.2, 10.8], [50.8, 17.4]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            { ty: 'st', nm: 'PleatStroke', c: staticProp(inkRgba), o: staticProp(45), w: staticProp(1.3), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        // Fluffy pleated chef toque silhouette (crisp canvas fill + bold ink outline)
        {
          ty: 'gr',
          nm: 'ToqueBody',
          it: [
            {
              ty: 'sh',
              nm: 'ToquePath',
              ks: staticProp({
                c: true,
                v: [
                  [35.0, 21.0],
                  [34.5, 13.5],
                  [40.0, 7.2],
                  [47.0, 5.2],
                  [54.2, 7.0],
                  [59.8, 13.0],
                  [59.2, 20.6],
                ],
                i: [
                  [0, 0],
                  [-3.5, 2.2],
                  [-3.6, 0.4],
                  [-3.2, 0],
                  [-2.8, -1.6],
                  [1.2, -3.4],
                  [0, 0],
                ],
                o: [
                  [-0.4, -3.0],
                  [-1.2, -3.6],
                  [2.6, -2.0],
                  [3.2, 0],
                  [3.8, 0.2],
                  [2.6, 2.6],
                  [0, 0],
                ],
              }),
            },
            { ty: 'fl', nm: 'ToqueFill', c: staticProp(canvasRgba), o: staticProp(100) },
            { ty: 'st', nm: 'ToqueOutline', c: staticProp(inkRgba), o: staticProp(100), w: staticProp(2.3), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });

    // Layer 36: ChefSkilletPivot (null anchored at wrist [66, 94] for rhythmic pan-toss flips)
    layers.push({
      ddd: 0,
      ind: 36,
      ty: 3,
      parent: 1,
      nm: 'ChefSkilletPivot',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: keyframeScalar([
          { t: 0, s: 18 },
          { t: 16, s: 0 },
          { t: 26, s: 5 },
          { t: 34, s: -8 },
          { t: 44, s: 1 },
          { t: 56, s: 5 },
          { t: 64, s: -9 },
          { t: 78, s: 0 },
          { t: 96, s: 0 },
          { t: 120, s: 18 },
        ]),
        p: keyframeVec2([
          { t: 0, s: [69.5, 134] },
          { t: 16, s: [69.5, 94] },
          { t: 26, s: [69.5, 96] },
          { t: 34, s: [69.5, 90.5] },
          { t: 44, s: [69.5, 94] },
          { t: 56, s: [69.5, 96] },
          { t: 64, s: [69.5, 90] },
          { t: 78, s: [69.5, 94] },
          { t: 96, s: [69.5, 94] },
          { t: 120, s: [69.5, 134] },
        ]),
        a: staticProp([66, 94, 0]),
        s: staticProp([100, 100, 100]),
      },
      ip: 0,
      op,
      st: 0,
    });

    // Layer 37: Chef Arm + Crimson Wrist Cuff + Cast-Iron Skillet Pan
    layers.push({
      ddd: 0,
      ind: 37,
      ty: 4,
      parent: 36,
      nm: 'ChefArmAndSkillet',
      sr: 1,
      ks: {
        o: staticProp(100),
        r: staticProp(0),
        p: staticProp([0, 0, 0]),
        a: staticProp([0, 0, 0]),
        s: staticProp([100, 100, 100]),
      },
      shapes: [
        // Flush crimson wrist cuff on top of forearm
        {
          ty: 'gr',
          nm: 'ChefCuffGroup',
          it: [
            {
              ty: 'sh',
              nm: 'ChefCuffPath',
              ks: staticProp({
                c: false,
                v: [
                  [61.5, 81.5],
                  [71.0, 81.0],
                ],
                i: [[0, 0], chefCuffQ.i2],
                o: [chefCuffQ.o0, [0, 0]],
              }),
            },
            { ty: 'st', nm: 'ChefCuffStroke', c: staticProp(crimsonRgba), o: staticProp(100), w: staticProp(3.0), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        // Gold rim highlight on skillet
        {
          ty: 'gr',
          nm: 'SkilletRimHighlight',
          it: [
            {
              ty: 'sh',
              nm: 'RimLine',
              ks: staticProp({ c: false, v: [[76.5, 65.8], [91.5, 65.8]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            { ty: 'st', nm: 'RimStroke', c: staticProp(goldRgba), o: staticProp(100), w: staticProp(1.7), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        // Cast-iron Skillet (pan body + handle) & Forearm gripping it
        {
          ty: 'gr',
          nm: 'SkilletAndArm',
          it: [
            // Skillet handle
            {
              ty: 'sh',
              nm: 'PanHandle',
              ks: staticProp({ c: false, v: [[66.5, 68.5], [76.2, 67.2]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] }),
            },
            { ty: 'st', nm: 'HandleStroke', c: staticProp(inkRgba), o: staticProp(100), w: staticProp(3.6), lc: 2, lj: 2 },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'PanBodyGroup',
          it: [
            {
              ty: 'sh',
              nm: 'PanBodyPath',
              ks: staticProp({
                c: true,
                v: [
                  [75.0, 65.5],
                  [92.8, 65.5],
                  [90.2, 72.2],
                  [77.6, 72.2],
                ],
                i: [
                  [0, 0],
                  [0, 0],
                  [1.8, 0],
                  [-1.8, 0],
                ],
                o: [
                  [0, 0],
                  [0, 2.5],
                  [-2.0, 0],
                  [0, -2.5],
                ],
              }),
            },
            { ty: 'fl', nm: 'PanFill', c: staticProp(inkRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        {
          ty: 'gr',
          nm: 'ChefForearmGroup',
          it: [
            {
              ty: 'sh',
              nm: 'ChefForearmPath',
              ks: staticProp({
                c: true,
                v: [
                  [56.5, 116],
                  [61.2, 81],
                  [62.2, 68.0],
                  [69.8, 67.2],
                  [71.2, 81],
                  [69.5, 116],
                ],
                i: Array(6).fill([0, 0]),
                o: Array(6).fill([0, 0]),
              }),
            },
            { ty: 'fl', nm: 'ChefArmFill', c: staticProp(inkRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });

    // Layer 38: Sizzling Crimson & Gold Flame Tongues + Sparks above the Skillet on each pan toss
    const flameOuterQ1 = quadToCubicInOut([84.0, 44.0], [90.2, 52.0], [88.2, 61.5]);
    const flameOuterQ2 = quadToCubicInOut([79.8, 61.5], [77.8, 52.0], [84.0, 44.0]);
    const flameInnerQ1 = quadToCubicInOut([84.0, 50.2], [87.4, 55.2], [86.2, 61.5]);
    const flameInnerQ2 = quadToCubicInOut([81.8, 61.5], [80.6, 55.2], [84.0, 50.2]);
    layers.push({
      ddd: 0,
      ind: 38,
      ty: 4,
      parent: 36,
      nm: 'ChefFlames',
      sr: 1,
      ks: {
        o: keyframeScalar([
          { t: 0, s: 0 },
          { t: 18, s: 65 },
          { t: 34, s: 100 },
          { t: 46, s: 70 },
          { t: 64, s: 100 },
          { t: 88, s: 70 },
          { t: 104, s: 0 },
          { t: 120, s: 0 },
        ]),
        r: keyframeScalar([
          { t: 0, s: 0 },
          { t: 34, s: 6 },
          { t: 50, s: -4 },
          { t: 64, s: 7 },
          { t: 120, s: 0 },
        ]),
        p: staticProp([84.0, 62.5, 0]),
        a: staticProp([84.0, 62.5, 0]),
        s: keyframeScale2D([
          { t: 0, s: [40, 30] },
          { t: 18, s: [82, 75] },
          { t: 34, s: [115, 125] },
          { t: 48, s: [86, 82] },
          { t: 64, s: [118, 130] },
          { t: 88, s: [82, 78] },
          { t: 104, s: [40, 30] },
          { t: 120, s: [40, 30] },
        ]),
      },
      shapes: [
        // Gold sizzle star above the flame
        {
          ty: 'gr',
          nm: 'SizzleStar',
          it: [
            {
              ty: 'sh',
              nm: 'StarPath',
              ks: staticProp({
                c: true,
                v: [
                  [84.0, 35.5],
                  [85.2, 38.5],
                  [88.2, 39.7],
                  [85.2, 40.9],
                  [84.0, 43.9],
                  [82.8, 40.9],
                  [79.8, 39.7],
                  [82.8, 38.5],
                ],
                i: Array(8).fill([0, 0]),
                o: Array(8).fill([0, 0]),
              }),
            },
            { ty: 'fl', nm: 'StarFill', c: staticProp(goldRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        // Inner bright gold flame core
        {
          ty: 'gr',
          nm: 'InnerFlame',
          it: [
            {
              ty: 'sh',
              nm: 'InnerFlamePath',
              ks: staticProp({
                c: true,
                v: [
                  [84.0, 50.2],
                  [86.2, 61.5],
                  [81.8, 61.5],
                ],
                i: [flameInnerQ2.i2, flameInnerQ1.i2, [0, 0]],
                o: [flameInnerQ1.o0, [0, 0], flameInnerQ2.o0],
              }),
            },
            { ty: 'fl', nm: 'InnerFlameFill', c: staticProp(goldRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
        // Outer crimson flame body
        {
          ty: 'gr',
          nm: 'OuterFlame',
          it: [
            {
              ty: 'sh',
              nm: 'OuterFlamePath',
              ks: staticProp({
                c: true,
                v: [
                  [84.0, 44.0],
                  [88.2, 61.5],
                  [79.8, 61.5],
                ],
                i: [flameOuterQ2.i2, flameOuterQ1.i2, [0, 0]],
                o: [flameOuterQ1.o0, [0, 0], flameOuterQ2.o0],
              }),
            },
            { ty: 'fl', nm: 'OuterFlameFill', c: staticProp(crimsonRgba), o: staticProp(100) },
            { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100) },
          ],
        },
      ],
      ip: 0,
      op,
      st: 0,
    });
  }

  return {
    v: '5.7.4',
    fr: 60,
    ip: 0,
    op,
    w: 100,
    h: 100,
    nm: `Heracles_${mood}`,
    ddd: 0,
    assets: [],
    layers: layers.reverse(),
  };
}
