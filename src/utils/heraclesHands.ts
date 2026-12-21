/**
 * HERACLES sculpted arm & hand rig.
 *
 * Every raised arm (peaceOut, salute, clockIt, letsCook, flex) is built from the SAME
 * standardized parts so proportions stay identical across moods:
 *
 *   ArmGroup (pivot = elbow, rotates)            <- arm angle (leads)
 *     ├─ HandGroup (pivot = wrist at [0, -30])   <- wrist angle (lags 4-6 frames = overlapping action)
 *     │    ├─ thumb / folded fingers (on top of palm, marble separation halo)
 *     │    ├─ palm + wrist ball (no halo, merges into forearm)
 *     │    └─ extended fingers (under palm, tapered filled silhouettes with marble halo)
 *     ├─ crimson wrist cuff
 *     └─ sculpted forearm (Catmull-Rom smooth silhouette)
 *
 * Hand-local space: wrist at (0, 0), fingers point UP (-y). Units match the 100x100 rig.
 * Each arm layer also gets a "halo twin" layer drawn beneath it that strokes the whole
 * silhouette in canvas colour, so hands crossing the head read as crisp, separate shapes.
 */

export type Vec = [number, number];
export type Rgba = [number, number, number, number];
export interface LottieShapePath {
  c: boolean;
  v: Vec[];
  i: Vec[];
  o: Vec[];
}
export type Keys = Array<{ t: number; s: number }>;
export type Keys2 = Array<{ t: number; s: Vec }>;
type Item = Record<string, unknown>;
type Layer = Record<string, unknown>;

export interface HandPalette {
  ink: Rgba;
  canvas: Rgba;
  crimson: Rgba;
  gold: Rgba;
}

const KAPPA = 0.5523;
/** Marble separation line between overlapping hand parts (half is visible). */
export const PART_HALO = 1.4;
/** Marble separation around the whole arm silhouette where it crosses the head. */
export const SILHOUETTE_HALO = 2.0;
/** Canonical forearm length from elbow pivot to wrist. */
export const FOREARM_LEN = 30;

// Canonical finger proportions (shared by every pose for consistency)
export const FINGER = {
  index: { length: 9.2, wBase: 2.7, wTip: 2.2 },
  middle: { length: 9.9, wBase: 2.7, wTip: 2.2 },
  ring: { length: 9.2, wBase: 2.6, wTip: 2.1 },
  pinky: { length: 7.2, wBase: 2.3, wTip: 1.9 },
  thumb: { length: 6.8, wBase: 3.1, wTip: 2.6 },
  curl: { wBase: 2.6, wTip: 2.4 },
} as const;

// ───────────────────────────── vector math ─────────────────────────────
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1]];
const mul = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k];
const len = (a: Vec) => Math.hypot(a[0], a[1]);
const r2 = (n: number) => Math.round(n * 1000) / 1000;
const rv = (a: Vec): Vec => [r2(a[0]), r2(a[1])];

/** Rotate a vector clockwise (screen space, y down) by `deg` — matches Lottie rotation. */
export function rotate(p: Vec, deg: number): Vec {
  const t = (deg * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
}

/** Map a hand-local point to parent space for a given arm pose (used for FX placement). */
export function armPoint(pivot: Vec, armDeg: number, wristDeg: number, handLocal: Vec): Vec {
  const inArm = add([0, -FOREARM_LEN], rotate(handLocal, wristDeg));
  return add(pivot, rotate(inArm, armDeg));
}

// ───────────────────────────── keyframes ─────────────────────────────
const sProp = <T,>(k: T) => ({ a: 0, k });

export function kScalar(frames: Keys) {
  return {
    a: 1,
    k: frames.map((f, idx) => {
      const next = frames[idx + 1];
      if (!next) return { t: f.t, s: [f.s] };
      return { t: f.t, s: [f.s], e: [next.s], i: { x: [0.42], y: [1] }, o: { x: [0.58], y: [0] } };
    }),
  };
}

export function kVec2(frames: Keys2) {
  return {
    a: 1,
    k: frames.map((f, idx) => {
      const next = frames[idx + 1];
      if (!next) return { t: f.t, s: [f.s[0], f.s[1]] };
      return {
        t: f.t,
        s: [f.s[0], f.s[1]],
        e: [next.s[0], next.s[1]],
        i: { x: [0.42, 0.42], y: [1, 1] },
        o: { x: [0.58, 0.58], y: [0, 0] },
      };
    }),
  };
}

const scalarOrKeys = (v: number | Keys) => (typeof v === 'number' ? sProp(v) : kScalar(v));
const vecOrKeys = (v: Vec | Keys2) => (typeof v[0] === 'number' ? sProp(v as Vec) : kVec2(v as Keys2));

// ───────────────────────────── shape builders ─────────────────────────────
/** Closed Catmull-Rom spline through `points` → organic Lottie path. `corners` stay sharp. */
export function smoothClosed(points: Vec[], corners: number[] = [], tension = 1 / 6): LottieShapePath {
  const n = points.length;
  const i: Vec[] = [];
  const o: Vec[] = [];
  for (let k = 0; k < n; k += 1) {
    if (corners.includes(k)) {
      i.push([0, 0]);
      o.push([0, 0]);
      continue;
    }
    const prev = points[(k - 1 + n) % n];
    const next = points[(k + 1) % n];
    const t = mul(sub(next, prev), tension);
    o.push(rv(t));
    i.push(rv(mul(t, -1)));
  }
  return { c: true, v: points.map(rv), i, o };
}

/**
 * Tapered, gently bulging finger silhouette with a perfectly round fingertip.
 * Drawn pointing UP from `base` (rotation is applied by the finger group transform).
 */
export function taperedFinger(base: Vec, length: number, wBase: number, wTip: number, bend = 0): LottieShapePath {
  const d: Vec = [0, -1];
  const nrm: Vec = [1, 0];
  const wMid = (wBase + wTip) / 2 + 0.18;
  const tip = add(base, mul(d, length));
  const mid = add(add(base, mul(d, length * 0.5)), mul(nrm, bend));
  const r = wTip / 2;

  const p0 = add(base, mul(nrm, -wBase / 2));
  const p1 = add(mid, mul(nrm, -wMid / 2));
  const p2 = add(tip, mul(nrm, -r));
  const apex = add(tip, mul(d, r));
  const p3 = add(tip, mul(nrm, r));
  const p4 = add(mid, mul(nrm, wMid / 2));
  const p5 = add(base, mul(nrm, wBase / 2));

  const v = [p0, p1, p2, apex, p3, p4, p5];
  const i: Vec[] = [
    [0, 0],
    mul(sub(p2, p0), -1 / 6),
    mul(d, -len(sub(p2, p1)) * 0.38),
    mul(nrm, -r * KAPPA),
    mul(d, r * KAPPA),
    mul(sub(p5, p3), -1 / 6),
    mul(sub(p4, p5), 0.33),
  ];
  const o: Vec[] = [
    mul(sub(p1, p0), 0.33),
    mul(sub(p2, p0), 1 / 6),
    mul(d, r * KAPPA),
    mul(nrm, r * KAPPA),
    mul(d, -len(sub(p4, p3)) * 0.38),
    mul(sub(p5, p3), 1 / 6),
    [0, 0],
  ];
  return { c: true, v: v.map(rv), i: i.map(rv), o: o.map(rv) };
}

// ───────────────────────────── group builders ─────────────────────────────
function trItem(opts: { p?: Vec | Keys2; a?: Vec; r?: number | Keys; s?: Vec | Keys2 } = {}): Item {
  return {
    ty: 'tr',
    p: vecOrKeys(opts.p ?? [0, 0]),
    a: sProp(opts.a ?? [0, 0]),
    s: vecOrKeys(opts.s ?? [100, 100]),
    r: scalarOrKeys(opts.r ?? 0),
    o: sProp(100),
  };
}
const pathItem = (nm: string, ks: LottieShapePath): Item => ({ ty: 'sh', nm, ks: sProp(ks) });
const ellipseItem = (nm: string, p: Vec, s: Vec): Item => ({ ty: 'el', nm, p: sProp(p), s: sProp(s) });
const fillItem = (c: Rgba): Item => ({ ty: 'fl', nm: 'Fill', c: sProp(c), o: sProp(100) });
const strokeItem = (c: Rgba, w: number): Item => ({ ty: 'st', nm: 'Stroke', c: sProp(c), o: sProp(100), w: sProp(w), lc: 2, lj: 2 });

/** Solid ink part. `halo` adds a marble separation outline (stroke rendered beneath fill). */
function part(nm: string, shapes: Item[], pal: HandPalette, halo: boolean, color?: Rgba, tr?: Item): Item {
  return {
    ty: 'gr',
    nm,
    it: [...shapes, fillItem(color ?? pal.ink), ...(halo ? [strokeItem(pal.canvas, PART_HALO)] : []), tr ?? trItem()],
  };
}

export interface FingerSpec {
  nm: string;
  base: Vec;
  angle: number | Keys;
  length: number;
  wBase: number;
  wTip: number;
  bend?: number;
  nail?: boolean;
  halo?: boolean;
}

/** Finger group rotating about its knuckle; optional crimson manicured nail tip. */
export function finger(spec: FingerSpec, pal: HandPalette): Item {
  const body = part(
    `${spec.nm}Body`,
    [pathItem(`${spec.nm}Path`, taperedFinger(spec.base, spec.length, spec.wBase, spec.wTip, spec.bend ?? 0))],
    pal,
    spec.halo ?? true,
  );
  const items: Item[] = [];
  if (spec.nail) {
    const nailC: Vec = [spec.base[0], spec.base[1] - spec.length - spec.wTip / 2 + 1.05];
    items.push(part(`${spec.nm}Nail`, [ellipseItem('NailEl', nailC, [spec.wTip * 0.8, 1.9])], pal, false, pal.crimson));
  }
  items.push(body);
  items.push(trItem({ p: spec.base, a: spec.base, r: spec.angle }));
  return { ty: 'gr', nm: spec.nm, it: items };
}

/** Standard open palm + wrist ball (wrist at origin, knuckle line ≈ y -9.6). */
export function openPalm(pal: HandPalette): Item {
  return part(
    'Palm',
    [
      pathItem(
        'PalmPath',
        smoothClosed([
          [-3.7, 0.6],
          [-4.6, -3.6],
          [-4.6, -7.3],
          [-3.5, -9.6],
          [-1.2, -10.3],
          [1.3, -10.3],
          [3.5, -9.8],
          [4.7, -7.6],
          [4.7, -3.6],
          [3.8, 0.6],
        ]),
      ),
      ellipseItem('WristBall', [0, 0.5], [8.0, 7.2]),
    ],
    pal,
    false,
  );
}

/** Compact fist block (for gripping / flexing). */
export function fistPalm(pal: HandPalette, side: 1 | -1): Item {
  const pts: Vec[] = [
    [-3.8, 0.6],
    [-4.7, -3.8],
    [-4.5, -8.4],
    [-2.6, -10.3],
    [1.4, -10.5],
    [3.9, -9.4],
    [4.9, -6.0],
    [4.7, -2.0],
    [3.7, 0.6],
  ];
  return part(
    'FistPalm',
    [pathItem('FistPath', smoothClosed(pts.map(([x, y]) => [x * side, y] as Vec))), ellipseItem('WristBall', [0, 0.5], [8.0, 7.2])],
    pal,
    false,
  );
}

/** Thumb-root mound that sits on top of the thumb base so its halo never cuts across the palm. */
export function thenarPad(pal: HandPalette, p: Vec, s: Vec = [4.2, 5.0]): Item {
  return part('ThenarPad', [ellipseItem('PadEl', p, s)], pal, false);
}

/** Four curled finger knuckles stacked vertically (fist), pointing toward `side`. */
export function curledFingers(pal: HandPalette, side: 1 | -1, baseX = 1.8): Item[] {
  const rows: Array<[string, number, number]> = [
    ['IndexCurl', -8.5, 4.2],
    ['MiddleCurl', -6.3, 4.4],
    ['RingCurl', -4.1, 4.1],
    ['PinkyCurl', -2.0, 3.5],
  ];
  return rows.map(([nm, y, l]) =>
    finger(
      { nm, base: [baseX * side, y], angle: 90 * side, length: l, wBase: FINGER.curl.wBase, wTip: FINGER.curl.wTip },
      pal,
    ),
  );
}

export interface ForearmOpts {
  /** How far the forearm extends past the elbow pivot (long = runs offscreen). */
  tail?: number;
  /** Rounded elbow end (for the flex pose where the elbow is visible). */
  roundedElbow?: boolean;
}

/** Sculpted forearm (elbow pivot at origin, wrist at [0, -30]) + flush crimson wrist cuff. */
export function forearm(pal: HandPalette, opts: ForearmOpts = {}): Item[] {
  const tail = opts.tail ?? 26;
  const L = FOREARM_LEN;
  const top: Vec[] = [
    [3.8, -L + 0.4],
    [-3.8, -L + 0.4],
    [-4.5, -L + 6.5],
    [-5.9, -L + 15.5],
    [-5.7, -L + 26],
  ];
  const bottom: Vec[] = opts.roundedElbow
    ? [
        [-5.2, tail - 1.2],
        [0, tail + 1.6],
        [5.0, tail - 1.4],
      ]
    : [
        [-5.6, tail],
        [5.6, tail],
      ];
  const right: Vec[] = [
    [5.4, -L + 26],
    [5.0, -L + 14.5],
    [4.3, -L + 6.5],
  ];
  const pts = [...top, ...bottom, ...right];
  const corners = opts.roundedElbow ? [0, 1] : [0, 1, top.length, top.length + 1];
  const cuffY = -L + 3.2;
  return [
    {
      ty: 'gr',
      nm: 'WristCuff',
      it: [
        {
          ty: 'sh',
          nm: 'CuffPath',
          ks: sProp({
            c: false,
            v: [
              [-3.7, cuffY],
              [3.8, cuffY - 0.2],
            ],
            i: [
              [0, 0],
              [-2.4, 0.9],
            ],
            o: [
              [2.4, 0.9],
              [0, 0],
            ],
          }),
        },
        strokeItem(pal.crimson, 3.0),
        trItem(),
      ],
    },
    part('Forearm', [pathItem('ForearmPath', smoothClosed(pts, corners))], pal, false),
  ];
}

export interface ArmRig {
  nm: string;
  /** Elbow pivot position in parent-layer space. */
  pivot: Vec | Keys2;
  armAngle: number | Keys;
  wristAngle: number | Keys;
  /** Hand-local items, TOP FIRST. */
  hand: Item[];
  forearm?: ForearmOpts;
}

export function armGroup(rig: ArmRig, pal: HandPalette): Item {
  return {
    ty: 'gr',
    nm: rig.nm,
    it: [
      { ty: 'gr', nm: `${rig.nm}Hand`, it: [...rig.hand, trItem({ p: [0, -FOREARM_LEN], r: rig.wristAngle })] },
      ...forearm(pal, rig.forearm),
      trItem({ p: rig.pivot, r: rig.armAngle }),
    ],
  };
}

export function shapeLayer(ind: number, parent: number, nm: string, shapes: Item[], op: number): Layer {
  return {
    ddd: 0,
    ind,
    ty: 4,
    parent,
    nm,
    sr: 1,
    ks: {
      o: sProp(100),
      r: sProp(0),
      p: sProp([0, 0, 0]),
      a: sProp([0, 0, 0]),
      s: sProp([100, 100, 100]),
    },
    shapes,
    ip: 0,
    op,
    st: 0,
  };
}

const sameColor = (a: unknown, b: Rgba) =>
  Array.isArray(a) && a.length >= 3 && a.slice(0, 3).every((v, idx) => Math.abs(Number(v) - b[idx]) < 1e-6);

function haloItems(items: Item[], pal: HandPalette): Item[] {
  const out: Item[] = [];
  for (const item of items) {
    if (item.ty === 'gr') {
      out.push({ ...item, it: haloItems(item.it as Item[], pal) });
    } else if (item.ty === 'fl') {
      out.push(strokeItem(pal.canvas, SILHOUETTE_HALO));
    } else if (item.ty === 'st') {
      const c = (item.c as { k: unknown }).k;
      if (sameColor(c, pal.canvas)) continue;
      const w = Number((item.w as { k: number }).k);
      out.push(strokeItem(pal.canvas, w + SILHOUETTE_HALO));
    } else {
      out.push(item);
    }
  }
  return out;
}

/** Silhouette halo twin: same transforms, every fill/stroke converted to a canvas outline. */
export function haloTwin(layer: Layer, ind: number, pal: HandPalette): Layer {
  const clone = JSON.parse(JSON.stringify(layer)) as Layer;
  clone.ind = ind;
  clone.nm = `${String(layer.nm)}Halo`;
  clone.shapes = haloItems(clone.shapes as Item[], pal);
  return clone;
}

/** Shared rise-in / settle / drop-out motion so every arm enters & exits identically. */
export function riseAndDrop(rest: Vec, op: number, drop = 50, extra: Keys2 = []): Keys2 {
  const off: Vec = [rest[0] + 2, rest[1] + drop];
  const holdEnd = op - 26;
  return [
    { t: 0, s: off },
    { t: 14, s: [rest[0], rest[1] - 1.6] },
    { t: 20, s: [rest[0], rest[1] + 0.7] },
    { t: 26, s: rest },
    ...extra,
    { t: holdEnd, s: rest },
    { t: op - 4, s: off },
    { t: op, s: off },
  ];
}

// ───────────────────────────── poses ─────────────────────────────
/** Peace-out ✌️ — V fingers pop open, ring+pinky folded under a crossing thumb, gentle wave. */
export function peaceOutLayers(pal: HandPalette, op: number): Layer[] {
  const hand: Item[] = [
    thenarPad(pal, [-2.9, -2.2], [4.0, 4.6]),
    finger({ nm: 'Thumb', base: [-3.3, -2.6], angle: 64, ...FINGER.thumb, length: 6.7 }, pal),
    finger({ nm: 'PinkyFold', base: [4.0, -8.0], angle: 168, length: 3.7, wBase: 2.3, wTip: 2.1 }, pal),
    finger({ nm: 'RingFold', base: [2.0, -8.7], angle: 174, length: 4.5, ...FINGER.curl }, pal),
    openPalm(pal),
    finger(
      {
        nm: 'Middle',
        base: [0.8, -8.2],
        ...FINGER.middle,
        length: 10.6,
        bend: 0.25,
        angle: [
          { t: 0, s: 3 },
          { t: 16, s: 3 },
          { t: 22, s: 16 },
          { t: 28, s: 12 },
          { t: op - 26, s: 12 },
          { t: op - 12, s: 3 },
          { t: op, s: 3 },
        ],
      },
      pal,
    ),
    finger(
      {
        nm: 'Index',
        base: [-1.9, -8.0],
        ...FINGER.index,
        length: 10.0,
        bend: -0.25,
        angle: [
          { t: 0, s: -3 },
          { t: 16, s: -3 },
          { t: 22, s: -18 },
          { t: 28, s: -14 },
          { t: op - 26, s: -14 },
          { t: op - 12, s: -3 },
          { t: op, s: -3 },
        ],
      },
      pal,
    ),
  ];
  const arm = shapeLayer(
    30,
    1,
    'PeaceOutArm',
    [
      armGroup(
        {
          nm: 'PeaceArm',
          pivot: riseAndDrop([82.5, 90], op),
          armAngle: [
            { t: 0, s: 16 },
            { t: 14, s: -8 },
            { t: 22, s: -4 },
            { t: 32, s: -7 },
            { t: 46, s: -2 },
            { t: 60, s: -7 },
            { t: 74, s: -2 },
            { t: op - 26, s: -5 },
            { t: op - 4, s: 14 },
            { t: op, s: 16 },
          ],
          wristAngle: [
            { t: 0, s: 22 },
            { t: 14, s: 10 },
            { t: 19, s: -10 },
            { t: 26, s: 3 },
            { t: 36, s: -4 },
            { t: 50, s: 4 },
            { t: 64, s: -4 },
            { t: 78, s: 3 },
            { t: op - 26, s: 0 },
            { t: op - 4, s: 24 },
            { t: op, s: 22 },
          ],
          hand,
        },
        pal,
      ),
    ],
    op,
  );
  return [haloTwin(arm, 40, pal), arm];
}

/** Crisp salute 🫡 — flat blade hand, four pressed fingers + tucked thumb, snaps to the headband. */
export function saluteLayers(pal: HandPalette, op: number): Layer[] {
  const hand: Item[] = [
    thenarPad(pal, [-3.1, -2.4], [3.8, 4.6]),
    finger({ nm: 'Thumb', base: [-3.5, -2.7], angle: 14, ...FINGER.thumb, length: 6.2 }, pal),
    openPalm(pal),
    finger({ nm: 'Index', base: [-2.4, -8.2], angle: -1.5, ...FINGER.index, length: 9.4 }, pal),
    finger({ nm: 'Middle', base: [-0.4, -8.5], angle: 0, ...FINGER.middle, length: 10.0 }, pal),
    finger({ nm: 'Ring', base: [1.6, -8.3], angle: 1.5, ...FINGER.ring, length: 9.2 }, pal),
    finger({ nm: 'Pinky', base: [3.5, -7.6], angle: 3.5, ...FINGER.pinky, length: 7.6 }, pal),
  ];
  const restPivot: Vec = [93.5, 74];
  const arm = shapeLayer(
    29,
    1,
    'SaluteArm',
    [
      armGroup(
        {
          nm: 'SaluteArm',
          pivot: [
            { t: 0, s: [98, 142] },
            { t: 15, s: [restPivot[0] - 0.8, restPivot[1] - 1.8] },
            { t: 21, s: [restPivot[0] + 0.3, restPivot[1] + 0.6] },
            { t: 27, s: restPivot },
            { t: op - 30, s: restPivot },
            { t: op - 4, s: [98, 142] },
            { t: op, s: [98, 142] },
          ],
          armAngle: [
            { t: 0, s: 0 },
            { t: 15, s: -31 },
            { t: 22, s: -26 },
            { t: 28, s: -28 },
            { t: op - 30, s: -28 },
            { t: op - 22, s: -25 },
            { t: op - 4, s: 0 },
            { t: op, s: 0 },
          ],
          wristAngle: [
            { t: 0, s: 30 },
            { t: 14, s: 8 },
            { t: 20, s: -21 },
            { t: 25, s: -11 },
            { t: 30, s: -14 },
            { t: 60, s: -15.5 },
            { t: 80, s: -13.5 },
            { t: op - 30, s: -14 },
            { t: op - 22, s: -6 },
            { t: op - 4, s: 30 },
            { t: op, s: 30 },
          ],
          hand,
        },
        pal,
      ),
    ],
    op,
  );

  // Gold glint pops the instant the fingertips land on the headband
  const glint: Layer = {
    ...shapeLayer(
      45,
      1,
      'SaluteGlint',
      [
        {
          ty: 'gr',
          nm: 'GlintStar',
          it: [
            pathItem('Star', {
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
            fillItem(pal.gold),
            trItem(),
          ],
        },
      ],
      op,
    ),
    ks: {
      o: kScalar([
        { t: 0, s: 0 },
        { t: 19, s: 0 },
        { t: 23, s: 100 },
        { t: op - 34, s: 100 },
        { t: op - 24, s: 0 },
        { t: op, s: 0 },
      ]),
      r: kScalar([
        { t: 0, s: -20 },
        { t: 23, s: 0 },
        { t: op, s: 20 },
      ]),
      p: sProp([79, 24.8, 0]),
      a: sProp([79, 24.8, 0]),
      s: {
        a: 1,
        k: [
          { t: 0, s: [30, 30, 100], e: [30, 30, 100], i: { x: [0.42], y: [1] }, o: { x: [0.58], y: [0] } },
          { t: 19, s: [30, 30, 100], e: [125, 125, 100], i: { x: [0.42], y: [1] }, o: { x: [0.58], y: [0] } },
          { t: 24, s: [125, 125, 100], e: [100, 100, 100], i: { x: [0.42], y: [1] }, o: { x: [0.58], y: [0] } },
          { t: 30, s: [100, 100, 100] },
        ],
      },
    },
  };
  return [haloTwin(arm, 41, pal), arm, glint];
}

/** Sassy "clock it" — fanned back fingers (pinky out), crimson-tipped index & thumb clap shut twice. */
export function clockItLayers(pal: HandPalette, op: number): { layers: Layer[]; pinch: Vec } {
  const pivotRest: Vec = [79.5, 98];
  const hand: Item[] = [
    thenarPad(pal, [3.0, -2.8], [3.8, 4.6]),
    finger(
      {
        nm: 'Thumb',
        base: [3.4, -3.2],
        ...FINGER.thumb,
        length: 7.2,
        nail: true,
        angle: [
          { t: 0, s: 116 },
          { t: 14, s: 116 },
          { t: 22, s: 121 },
          { t: 25, s: 81 },
          { t: 28, s: 85 },
          { t: 31, s: 108 },
          { t: 36, s: 121 },
          { t: 39, s: 81 },
          { t: 42, s: 85 },
          { t: 46, s: 106 },
          { t: op - 26, s: 106 },
          { t: op, s: 116 },
        ],
      },
      pal,
    ),
    openPalm(pal),
    finger(
      {
        nm: 'Index',
        base: [2.6, -8.0],
        ...FINGER.index,
        length: 9.0,
        nail: true,
        angle: [
          { t: 0, s: 66 },
          { t: 14, s: 66 },
          { t: 22, s: 61 },
          { t: 25, s: 97 },
          { t: 28, s: 92 },
          { t: 31, s: 70 },
          { t: 36, s: 61 },
          { t: 39, s: 97 },
          { t: 42, s: 92 },
          { t: 46, s: 72 },
          { t: op - 26, s: 72 },
          { t: op, s: 66 },
        ],
      },
      pal,
    ),
    finger(
      {
        nm: 'Middle',
        base: [-0.3, -8.4],
        ...FINGER.middle,
        length: 9.4,
        bend: -0.3,
        angle: [
          { t: 0, s: 4 },
          { t: 22, s: 4 },
          { t: 25, s: 1 },
          { t: 29, s: 4 },
          { t: 36, s: 4 },
          { t: 39, s: 1 },
          { t: 44, s: 4 },
          { t: op, s: 4 },
        ],
      },
      pal,
    ),
    finger(
      {
        nm: 'Ring',
        base: [-2.2, -8.0],
        ...FINGER.ring,
        length: 8.6,
        bend: -0.4,
        angle: [
          { t: 0, s: -8 },
          { t: 22, s: -8 },
          { t: 25, s: -12 },
          { t: 29, s: -8 },
          { t: 36, s: -8 },
          { t: 39, s: -12 },
          { t: 44, s: -8 },
          { t: op, s: -8 },
        ],
      },
      pal,
    ),
    finger(
      {
        nm: 'Pinky',
        base: [-3.7, -7.2],
        ...FINGER.pinky,
        length: 6.8,
        bend: -0.6,
        angle: [
          { t: 0, s: -20 },
          { t: 22, s: -20 },
          { t: 25, s: -27 },
          { t: 29, s: -20 },
          { t: 36, s: -20 },
          { t: 39, s: -28 },
          { t: 44, s: -20 },
          { t: op, s: -20 },
        ],
      },
      pal,
    ),
  ];

  const armAngleSnap = -5;
  const wristSnap = -4;
  const arm = shapeLayer(
    19,
    1,
    'ClockItArm',
    [
      armGroup(
        {
          nm: 'ClockArm',
          pivot: riseAndDrop(pivotRest, op, 50, [
            { t: 25, s: [pivotRest[0], pivotRest[1] + 1.1] },
            { t: 29, s: pivotRest },
            { t: 36, s: pivotRest },
            { t: 39, s: [pivotRest[0], pivotRest[1] + 1.3] },
            { t: 44, s: pivotRest },
          ]),
          armAngle: [
            { t: 0, s: 14 },
            { t: 12, s: -10 },
            { t: 18, s: -6 },
            { t: 22, s: -8 },
            { t: 25, s: armAngleSnap },
            { t: 29, s: -8 },
            { t: 36, s: -8 },
            { t: 39, s: -4.5 },
            { t: 44, s: -8 },
            { t: op - 26, s: -8 },
            { t: op - 4, s: 14 },
            { t: op, s: 14 },
          ],
          wristAngle: [
            { t: 0, s: 24 },
            { t: 12, s: 12 },
            { t: 16, s: -6 },
            { t: 20, s: 4 },
            { t: 22, s: 7 },
            { t: 25, s: wristSnap },
            { t: 29, s: 4 },
            { t: 36, s: 7 },
            { t: 39, s: -5 },
            { t: 44, s: 4 },
            { t: op - 26, s: 4 },
            { t: op - 4, s: 24 },
            { t: op, s: 24 },
          ],
          hand,
        },
        pal,
      ),
    ],
    op,
  );

  // Pinch point (between index & thumb pads) at the snap pose → snap burst location
  const pinchLocal: Vec = [12.2, -5.7];
  const pinch = armPoint([pivotRest[0], pivotRest[1] + 1.1], armAngleSnap, wristSnap, pinchLocal);
  return { layers: [haloTwin(arm, 42, pal), arm], pinch: rv(pinch) };
}

/**
 * Chef fist gripping the skillet handle — returns the arm group (skillet travels with the wrist)
 * for placement inside the existing ChefSkilletPivot layer.
 */
export function chefArmGroup(pal: HandPalette, op: number): Item {
  void op;
  const skillet: Item[] = [
    {
      ty: 'gr',
      nm: 'SkilletRim',
      it: [
        pathItem('RimLine', {
          c: false,
          v: [
            [17.4, -7.4],
            [32.4, -7.4],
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
        strokeItem(pal.gold, 1.7),
        trItem(),
      ],
    },
    part(
      'PanBody',
      [
        pathItem('PanBodyPath', {
          c: true,
          v: [
            [15.9, -7.7],
            [33.7, -7.7],
            [31.1, -1.0],
            [18.5, -1.0],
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
      ],
      pal,
      false,
    ),
  ];
  const handle: Item = {
    ty: 'gr',
    nm: 'PanHandle',
    it: [
      pathItem('HandlePath', {
        c: false,
        v: [
          [0, -5.0],
          [17.1, -6.0],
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
      strokeItem(pal.ink, 3.4),
      trItem(),
    ],
  };
  const hand: Item[] = [
    thenarPad(pal, [-2.6, -8.0], [3.6, 3.6]),
    finger({ nm: 'Thumb', base: [-2.4, -8.4], angle: 78, ...FINGER.thumb, length: 6.4 }, pal),
    ...curledFingers(pal, 1, 2.0),
    fistPalm(pal, 1),
    handle,
    ...skillet,
  ];
  return armGroup(
    {
      nm: 'ChefArm',
      pivot: [56, 103.2],
      armAngle: 6,
      wristAngle: [
        { t: 0, s: -6 },
        { t: 26, s: -2 },
        { t: 34, s: -11 },
        { t: 44, s: -6 },
        { t: 56, s: -2 },
        { t: 64, s: -12 },
        { t: 78, s: -6 },
        { t: op, s: -6 },
      ],
      hand,
    },
    pal,
  );
}

/** Flex 💪 — rounded elbow, pumping bicep peak, forearm curl with a knuckles-in fist. */
export function flexLayers(pal: HandPalette, op: number): Layer[] {
  const elbow: Vec = [78, 84];
  const fist: Item[] = [
    thenarPad(pal, [2.6, -8.0], [3.6, 3.6]),
    finger({ nm: 'Thumb', base: [2.4, -8.4], angle: -78, ...FINGER.thumb, length: 6.4 }, pal),
    ...curledFingers(pal, -1, 2.0),
    fistPalm(pal, -1),
  ];
  const forearmGroup = armGroup(
    {
      nm: 'FlexForearm',
      pivot: elbow,
      armAngle: [
        { t: 0, s: 12 },
        { t: 16, s: 3 },
        { t: 26, s: 5 },
        { t: 32, s: -2 },
        { t: 42, s: 5 },
        { t: 56, s: 5 },
        { t: 62, s: -3 },
        { t: 72, s: 5 },
        { t: op, s: 5 },
      ],
      wristAngle: [
        { t: 0, s: 14 },
        { t: 16, s: -4 },
        { t: 22, s: 2 },
        { t: 28, s: 0 },
        { t: 33, s: -8 },
        { t: 44, s: -1 },
        { t: 57, s: 0 },
        { t: 63, s: -9 },
        { t: 74, s: -1 },
        { t: op, s: 0 },
      ],
      hand: fist,
      forearm: { tail: 3.2, roundedElbow: true },
    },
    pal,
  );
  const upperArm: Item = {
    ty: 'gr',
    nm: 'UpperArm',
    it: [
      {
        ty: 'gr',
        nm: 'BicepPeak',
        it: [
          pathItem(
            'BicepPath',
            smoothClosed([
              [78.0, 80.5],
              [81.4, 73.0],
              [88.2, 68.8],
              [95.2, 70.4],
              [100.5, 75.5],
              [100.5, 83],
              [80.0, 83.5],
            ]),
          ),
          fillItem(pal.ink),
          trItem({
            p: [87, 80],
            a: [87, 80],
            s: [
              { t: 0, s: [92, 88] },
              { t: 16, s: [100, 100] },
              { t: 26, s: [100, 100] },
              { t: 33, s: [104, 114] },
              { t: 42, s: [100, 100] },
              { t: 56, s: [100, 100] },
              { t: 63, s: [105, 116] },
              { t: 74, s: [100, 100] },
              { t: op, s: [100, 100] },
            ],
          }),
        ],
      },
      part(
        'UpperArmBody',
        [
          pathItem(
            'UpperArmPath',
            smoothClosed(
              [
                [75.2, 89.6],
                [73.3, 85.4],
                [74.8, 80.5],
                [80.0, 77.6],
                [102, 76.0],
                [102, 98],
                [80.0, 94.0],
              ],
              [4, 5],
            ),
          ),
        ],
        pal,
        false,
      ),
      trItem(),
    ],
  };

  const arm = shapeLayer(
    39,
    1,
    'FlexArm',
    [
      {
        ty: 'gr',
        nm: 'FlexRig',
        it: [
          // Forearm in front of the upper arm (its halo carves the elbow crease)
          {
            ...forearmGroup,
            it: (forearmGroup.it as Item[]).map((it) =>
              it.nm === 'Forearm' ? { ...it, it: [...(it.it as Item[]).slice(0, -1), strokeItem(pal.canvas, PART_HALO), (it.it as Item[]).slice(-1)[0]] } : it,
            ),
          },
          upperArm,
          trItem({
            p: [
              { t: 0, s: [2, 52] },
              { t: 14, s: [0, -1.6] },
              { t: 20, s: [0, 0.7] },
              { t: 26, s: [0, 0] },
              { t: op - 26, s: [0, 0] },
              { t: op - 4, s: [2, 52] },
              { t: op, s: [2, 52] },
            ],
          }),
        ],
      },
    ],
    op,
  );
  return [haloTwin(arm, 44, pal), arm];
}
