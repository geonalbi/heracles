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

  // Unified continuous Head + Neck closed silhouette path (extends past bottom frame edge to y=108):
  // M 48 22 C 58 21 65 25 67 34 L 74 47 C 74 49 71 50 68 50 L 70 54 L 67 56 L 69 59 C 70 66 66 74 56 76 L 55 76 L 55 108 L 29 108 L 30 60 C 30 48 37 26 48 22 Z
  const profileShape = {
    ty: 'sh',
    nm: 'Profile',
    ks: staticProp({
      c: true,
      v: [
        [48, 22],
        [67, 34],
        [74, 47],
        [68, 50],
        [70, 54],
        [67, 56],
        [69, 59],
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
        [10, -2],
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
        [1, 7],
        [0, 0],
        [0, 0],
        [0, 0],
        [0, 0],
        [0, -12],
      ],
    }),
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

  // Brow path (ONLY the eyebrow performs the emote; eyeball strictly stays a ball)
  const browQ = quadToCubicInOut([55, 36.8], [60, 34.2], [65, 37.0]);
  const winkBrowQ = quadToCubicInOut([55, 37.2], [60, 34.8], [65, 37.4]);
  const browShape =
    mood === 'smirk' || mood === 'flex'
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
                mood === 'judge'
                  ? [
                      [55, 39.0],
                      [65, 37.2],
                    ]
                  : mood === 'strain'
                    ? [
                        [55, 35.4],
                        [65, 38.2],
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
    mood === 'smirk' || mood === 'flex'
      ? keyframeScalar([
          { t: 0, s: 0 },
          { t: 26, s: -4.2 },
          { t: 58, s: 1.8 },
          { t: 92, s: -1.2 },
          { t: 120, s: 0 },
        ])
      : mood === 'judge'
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
            : keyframeScalar([
                { t: 0, s: 0 },
                { t: 55, s: -1.6 },
                { t: 120, s: 0 },
              ]);

  const headPos = staticProp([42, 88, 0]);

  const headScale =
    mood === 'strain'
      ? keyframeScale2D([
          { t: 0, s: [100, 100] },
          { t: 28, s: [103.5, 98.5] },
          { t: 60, s: [100, 100] },
        ])
      : mood === 'smirk' || mood === 'flex'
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
          mood === 'judge'
            ? keyframeScalar([
                { t: 0, s: 0 },
                { t: 25, s: -5.0 },
                { t: 88, s: -5.0 },
                { t: 120, s: 0 },
              ])
            : mood === 'smirk' || mood === 'flex'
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
                : mood === 'strain'
                  ? keyframeScalar([
                      { t: 0, s: 0 },
                      { t: 22, s: 4.0 },
                      { t: 44, s: 1.5 },
                      { t: 60, s: 0 },
                    ])
                  : staticProp(0),
        p:
          mood === 'judge'
            ? keyframeVec2([
                { t: 0, s: [60, 38] },
                { t: 25, s: [60, 37.0] },
                { t: 88, s: [60, 37.0] },
                { t: 120, s: [60, 38] },
              ])
            : mood === 'smirk' || mood === 'flex'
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
                : mood === 'strain'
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
              w: staticProp(mood === 'strain' ? 2.5 : 2.4),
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
  ];

  // Layer 8: Mouth (Smirk / Wink / Flex / Strain) — locked strictly to silhouette mouth notch (67, 56)
  if (mood === 'smirk' || mood === 'wink' || mood === 'flex') {
    layers.push({
      ddd: 0,
      ind: 8,
      ty: 4,
      parent: 3,
      nm: 'MouthSmirk',
      sr: 1,
      ks: {
        o: staticProp(100),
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

  // Layer 10+: Multi-Spark Victory Burst (Smirk / Flex)
  if (mood === 'smirk' || mood === 'flex') {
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
