import type {AiDifficulty} from '../strategyTypes';
import {safeLocalStorage} from '../../../utils/safeStorage';

export const OUTER_W = 1000;
export const OUTER_H = 560;
export const TABLE_LEFT = 62;
export const TABLE_TOP = 62;
export const TABLE_W = 876;
export const TABLE_H = 436;
export const TABLE_RIGHT = TABLE_LEFT + TABLE_W; // 938
export const TABLE_BOTTOM = TABLE_TOP + TABLE_H; // 498
export const HEAD_STRING_X = TABLE_LEFT + TABLE_W * 0.25; // ~281
export const FOOT_SPOT_X = TABLE_LEFT + TABLE_W * 0.72;
export const TABLE_CENTER_Y = TABLE_TOP + TABLE_H / 2;
export const BALL_R = 15.9; // +15% enlarged for crisp mobile visibility & satisfying pots
export const MAX_SHOT_SPEED = 1380;
export const MIN_SHOT_SPEED = 185;
export const MAX_TRICK_STAGE = 150;

export type BallGroup = 'solid' | 'stripe';
export type PoolVariant = '8ball' | '9ball' | 'trick' | 'blitz';
export type TableShape = 'rect' | 'L' | '8pocket';

export interface LaserWall {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
}

// Shared cutout rectangle for L-shaped trick-shot tables (blocks bottom-right corner quadrant)
export const L_SHAPE_CUTOUT = {
  x: TABLE_LEFT + TABLE_W * 0.62,
  y: TABLE_TOP + TABLE_H * 0.56,
  w: TABLE_W * 0.38,
  h: TABLE_H * 0.44,
};

export interface PoolPocket {
  index: number;
  x: number;
  y: number;
  r: number;
  kind: 'corner' | 'side';
  labelAr: string;
  labelEn: string;
}

// Standard 6 pockets (+15% wider mouths)
export const POCKETS: PoolPocket[] = [
  {index: 0, x: TABLE_LEFT - 4, y: TABLE_TOP - 4, r: 32.2, kind: 'corner', labelAr: 'أعلى يسار', labelEn: 'Top Left'},
  {index: 1, x: TABLE_LEFT + TABLE_W / 2, y: TABLE_TOP - 11, r: 29.9, kind: 'side', labelAr: 'أعلى وسط', labelEn: 'Top Side'},
  {index: 2, x: TABLE_RIGHT + 4, y: TABLE_TOP - 4, r: 32.2, kind: 'corner', labelAr: 'أعلى يمين', labelEn: 'Top Right'},
  {index: 3, x: TABLE_LEFT - 4, y: TABLE_BOTTOM + 4, r: 32.2, kind: 'corner', labelAr: 'أسفل يسار', labelEn: 'Bottom Left'},
  {index: 4, x: TABLE_LEFT + TABLE_W / 2, y: TABLE_BOTTOM + 11, r: 29.9, kind: 'side', labelAr: 'أسفل وسط', labelEn: 'Bottom Side'},
  {index: 5, x: TABLE_RIGHT + 4, y: TABLE_BOTTOM + 4, r: 32.2, kind: 'corner', labelAr: 'أسفل يمين', labelEn: 'Bottom Right'},
];

// L-Shape table pockets (replaces blocked bottom-right pocket with inner corner pocket)
export const L_POCKETS: PoolPocket[] = [
  POCKETS[0],
  POCKETS[1],
  POCKETS[2],
  POCKETS[3],
  {index: 4, x: L_SHAPE_CUTOUT.x - 4, y: TABLE_BOTTOM + 4, r: 31, kind: 'corner', labelAr: 'وسط أسفل', labelEn: 'Lower Mid'},
  {index: 5, x: TABLE_RIGHT + 4, y: L_SHAPE_CUTOUT.y - 4, r: 31, kind: 'corner', labelAr: 'يمين وسط', labelEn: 'Right Mid'},
];

// 8-Pocket Arena (4 corners + 4 evenly spaced side pockets)
export const EIGHT_POCKETS: PoolPocket[] = [
  {index: 0, x: TABLE_LEFT - 4, y: TABLE_TOP - 4, r: 32.2, kind: 'corner', labelAr: 'أعلى يسار', labelEn: 'Top Left'},
  {index: 1, x: TABLE_LEFT + TABLE_W * 0.34, y: TABLE_TOP - 11, r: 29.9, kind: 'side', labelAr: 'أعلى يسار وسط', labelEn: 'Top Left Side'},
  {index: 2, x: TABLE_LEFT + TABLE_W * 0.66, y: TABLE_TOP - 11, r: 29.9, kind: 'side', labelAr: 'أعلى يمين وسط', labelEn: 'Top Right Side'},
  {index: 3, x: TABLE_RIGHT + 4, y: TABLE_TOP - 4, r: 32.2, kind: 'corner', labelAr: 'أعلى يمين', labelEn: 'Top Right'},
  {index: 4, x: TABLE_LEFT - 4, y: TABLE_BOTTOM + 4, r: 32.2, kind: 'corner', labelAr: 'أسفل يسار', labelEn: 'Bottom Left'},
  {index: 5, x: TABLE_LEFT + TABLE_W * 0.34, y: TABLE_BOTTOM + 11, r: 29.9, kind: 'side', labelAr: 'أسفل يسار وسط', labelEn: 'Bottom Left Side'},
  {index: 6, x: TABLE_LEFT + TABLE_W * 0.66, y: TABLE_BOTTOM + 11, r: 29.9, kind: 'side', labelAr: 'أسفل يمين وسط', labelEn: 'Bottom Right Side'},
  {index: 7, x: TABLE_RIGHT + 4, y: TABLE_BOTTOM + 4, r: 32.2, kind: 'corner', labelAr: 'أسفل يمين', labelEn: 'Bottom Right'},
];

export function getActivePockets(shape: TableShape = 'rect'): PoolPocket[] {
  if (shape === 'L') return L_POCKETS;
  if (shape === '8pocket') return EIGHT_POCKETS;
  return POCKETS;
}

// Row-major 3x3 rotation matrix representing real 3D orientation of each rolling ball
export type Mat3 = [number, number, number, number, number, number, number, number, number];

export function identityMat3(): Mat3 {
  return [1, 0, 0, 0, 1, 0, 0, 0, 1];
}

function randomInitialMat3(seed: number): Mat3 {
  const angle = (seed * 2.39996) % (Math.PI * 2);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const tilt = 0.25 * Math.sin(seed * 1.7);
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  // Slight initial natural tilt so numbers/stripes show nicely when racked
  return [c, -s * ct, s * st, s, c * ct, -c * st, 0, st, ct];
}

export function rotateMat3ByDelta(m: Mat3, dx: number, dy: number, dz = 0): Mat3 {
  const angle = Math.hypot(dx, dy) / BALL_R;
  let r00 = 1, r01 = 0, r02 = 0;
  let r10 = 0, r11 = 1, r12 = 0;
  let r20 = 0, r21 = 0, r22 = 1;

  if (angle > 1e-5) {
    // Roll axis perpendicular to horizontal displacement (dx, dy, 0) in screen coords: (-dy, dx, 0)
    const inv = 1 / Math.hypot(dx, dy);
    const ax = -dy * inv;
    const ay = dx * inv;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const t = 1 - c;

    r00 = t * ax * ax + c;
    r01 = t * ax * ay;
    r02 = s * ay;
    r10 = t * ax * ay;
    r11 = t * ay * ay + c;
    r12 = -s * ax;
    r20 = -s * ay;
    r21 = s * ax;
    r22 = c;
  }

  // Apply Z-axis twist from English side-spin
  if (Math.abs(dz) > 1e-5) {
    const cz = Math.cos(dz);
    const sz = Math.sin(dz);
    const nr00 = cz * r00 - sz * r10;
    const nr01 = cz * r01 - sz * r11;
    const nr02 = cz * r02 - sz * r12;
    const nr10 = sz * r00 + cz * r10;
    const nr11 = sz * r01 + cz * r11;
    const nr12 = sz * r02 + cz * r12;
    r00 = nr00; r01 = nr01; r02 = nr02;
    r10 = nr10; r11 = nr11; r12 = nr12;
  }

  // Multiply R * M
  return [
    r00 * m[0] + r01 * m[3] + r02 * m[6],
    r00 * m[1] + r01 * m[4] + r02 * m[7],
    r00 * m[2] + r01 * m[5] + r02 * m[8],
    r10 * m[0] + r11 * m[3] + r12 * m[6],
    r10 * m[1] + r11 * m[4] + r12 * m[7],
    r10 * m[2] + r11 * m[5] + r12 * m[8],
    r20 * m[0] + r21 * m[3] + r22 * m[6],
    r20 * m[1] + r21 * m[4] + r22 * m[7],
    r20 * m[2] + r21 * m[5] + r22 * m[8],
  ];
}

export interface PoolSpin {
  x: number; // -1 (left English) .. +1 (right English)
  y: number; // -1 (back-spin/draw) .. +1 (top-spin/follow)
}

export interface PoolBall {
  id: number; // 0 = cue, 1-7 = solids, 8 = eight, 9-15 = stripes
  x: number;
  y: number;
  vx: number;
  vy: number;
  pocketed: boolean;
  pocketAnim?: number; // 0..1 shrink into pocket
  pocketX?: number;
  pocketY?: number;
  pocketIndex?: number;
  rot?: Mat3;
  spinZ?: number; // visual English twist rad/s
}

export interface BallStyle {
  color: string;
  stripe: boolean;
  label: string;
}

export const BALL_STYLES: Record<number, BallStyle> = {
  0: {color: '#F8FAFC', stripe: false, label: ''},
  1: {color: '#FACC15', stripe: false, label: '1'},
  2: {color: '#2563EB', stripe: false, label: '2'},
  3: {color: '#DC2626', stripe: false, label: '3'},
  4: {color: '#7C3AED', stripe: false, label: '4'},
  5: {color: '#EA580C', stripe: false, label: '5'},
  6: {color: '#16A34A', stripe: false, label: '6'},
  7: {color: '#9F1239', stripe: false, label: '7'},
  8: {color: '#111827', stripe: false, label: '8'},
  9: {color: '#FACC15', stripe: true, label: '9'},
  10: {color: '#2563EB', stripe: true, label: '10'},
  11: {color: '#DC2626', stripe: true, label: '11'},
  12: {color: '#7C3AED', stripe: true, label: '12'},
  13: {color: '#EA580C', stripe: true, label: '13'},
  14: {color: '#16A34A', stripe: true, label: '14'},
  15: {color: '#9F1239', stripe: true, label: '15'},
};

export interface ImpactEvent {
  x: number;
  y: number;
  strength: number;
}

export interface PocketedEvent {
  id: number;
  pocketIndex: number;
  x: number;
  y: number;
}

export interface ExplosionEvent {
  x: number;
  y: number;
  ballId: number;
}

export interface PhysicsStepEvents {
  ballClacks: number[];
  railBounces: number[];
  laserBounces: number[];
  pocketedIds: number[];
  pocketedEvents: PocketedEvent[];
  impacts: ImpactEvent[];
  explosions: ExplosionEvent[];
  firstHitBallId: number | null;
}

export interface CueSpinState {
  topBack: number; // residual follow (+) or draw (-) velocity impulse after first object ball hit
  side: number; // residual side English (-1..+1) applied on cushion bounces
  shotDirX: number;
  shotDirY: number;
  appliedAfterHit: boolean;
}

export interface AimPreview {
  hitType: 'ball' | 'rail' | 'laser';
  ghostX: number;
  ghostY: number;
  hitBallId: number | null;
  objDirX?: number;
  objDirY?: number;
  objEndX?: number;
  objEndY?: number;
  objPocketHit?: number | null;
  cueDeflectX?: number;
  cueDeflectY?: number;
  spinPostX?: number;
  spinPostY?: number;
  laserReflectX?: number;
  laserReflectY?: number;
}

export interface TrickStageData {
  stage: number;
  balls: PoolBall[];
  parShots: number;
  targetIds: number[];
  tableShape: TableShape;
  laserWalls: LaserWall[];
  bombBallIds: number[];
  titleEn: string;
  titleAr: string;
}

export interface PoolProgressData {
  highestUnlocked: number;
  completed: Record<number, {stars: number; bestShots: number}>;
}

const POOL_PROGRESS_KEY = 'juzoor_pool_progress';

export function getBallGroup(id: number): BallGroup | 'cue' | 'eight' {
  if (id === 0) return 'cue';
  if (id === 8) return 'eight';
  return id < 8 ? 'solid' : 'stripe';
}

export function cloneBalls(balls: PoolBall[]): PoolBall[] {
  return balls.map((b) => ({
    ...b,
    rot: b.rot ? ([...b.rot] as Mat3) : identityMat3(),
  }));
}

export function createStandardRack(): PoolBall[] {
  const balls: PoolBall[] = [
    {
      id: 0,
      x: TABLE_LEFT + TABLE_W * 0.24,
      y: TABLE_CENTER_Y,
      vx: 0,
      vy: 0,
      pocketed: false,
      rot: identityMat3(),
      spinZ: 0,
    },
  ];

  // Official 8-ball triangle rack: 8 in center, solid & stripe on opposite rear corners
  const layout: number[][] = [
    [1],
    [9, 2],
    [3, 8, 10],
    [11, 4, 12, 5],
    [6, 13, 14, 7, 15],
  ];

  const dx = BALL_R * Math.sqrt(3) + 0.5;
  const dy = BALL_R * 2 + 0.5;

  for (let row = 0; row < layout.length; row++) {
    const ids = layout[row];
    const startY = TABLE_CENTER_Y - ((ids.length - 1) * dy) / 2;
    for (let col = 0; col < ids.length; col++) {
      const id = ids[col];
      balls.push({
        id,
        x: FOOT_SPOT_X + row * dx,
        y: startY + col * dy,
        vx: 0,
        vy: 0,
        pocketed: false,
        rot: randomInitialMat3(id),
        spinZ: 0,
      });
    }
  }

  return balls;
}

export function createNineBallRack(): PoolBall[] {
  const balls: PoolBall[] = [
    {
      id: 0,
      x: TABLE_LEFT + TABLE_W * 0.24,
      y: TABLE_CENTER_Y,
      vx: 0,
      vy: 0,
      pocketed: false,
      rot: identityMat3(),
      spinZ: 0,
    },
  ];

  // Official 9-Ball diamond rack: 1 on apex, 9 in center
  const layout: number[][] = [
    [1],
    [2, 3],
    [4, 9, 5],
    [6, 7],
    [8],
  ];

  const dx = BALL_R * Math.sqrt(3) + 0.5;
  const dy = BALL_R * 2 + 0.5;

  for (let row = 0; row < layout.length; row++) {
    const ids = layout[row];
    const startY = TABLE_CENTER_Y - ((ids.length - 1) * dy) / 2;
    for (let col = 0; col < ids.length; col++) {
      const id = ids[col];
      balls.push({
        id,
        x: FOOT_SPOT_X + row * dx,
        y: startY + col * dy,
        vx: 0,
        vy: 0,
        pocketed: false,
        rot: randomInitialMat3(id + 10),
        spinZ: 0,
      });
    }
  }

  return balls;
}

export function createBlitzRack(): PoolBall[] {
  const balls: PoolBall[] = [
    {
      id: 0,
      x: TABLE_LEFT + TABLE_W * 0.22,
      y: TABLE_CENTER_Y,
      vx: 0,
      vy: 0,
      pocketed: false,
      rot: identityMat3(),
      spinZ: 0,
    },
  ];
  // Spread 9 high-action balls generously near pockets for rapid Blitz combos!
  const blitzSpots: Array<[number, number, number]> = [
    [1, TABLE_LEFT + TABLE_W * 0.52, TABLE_TOP + 62],
    [2, TABLE_LEFT + TABLE_W * 0.52, TABLE_BOTTOM - 62],
    [3, TABLE_RIGHT - 78, TABLE_TOP + 76],
    [4, TABLE_RIGHT - 78, TABLE_BOTTOM - 76],
    [5, TABLE_LEFT + TABLE_W * 0.68, TABLE_CENTER_Y],
    [6, TABLE_LEFT + TABLE_W * 0.80, TABLE_CENTER_Y - 64],
    [7, TABLE_LEFT + TABLE_W * 0.80, TABLE_CENTER_Y + 64],
    [9, TABLE_LEFT + TABLE_W * 0.36, TABLE_TOP + 86],
    [10, TABLE_LEFT + TABLE_W * 0.36, TABLE_BOTTOM - 86],
  ];
  for (const [id, x, y] of blitzSpots) {
    balls.push({
      id,
      x,
      y,
      vx: 0,
      vy: 0,
      pocketed: false,
      rot: randomInitialMat3(id + 3),
      spinZ: 0,
    });
  }
  return balls;
}

export function getLowestBallId(balls: PoolBall[]): number | null {
  let lowest = Infinity;
  for (const b of balls) {
    if (!b.pocketed && b.id > 0 && b.id < lowest) {
      lowest = b.id;
    }
  }
  return lowest === Infinity ? null : lowest;
}

export function areBallsMoving(balls: PoolBall[]): boolean {
  for (const b of balls) {
    if (b.pocketed) continue;
    if (b.vx * b.vx + b.vy * b.vy > 6.25) return true; // > 2.5 px/s
  }
  return false;
}

export function isCuePlacementValid(
  balls: PoolBall[],
  x: number,
  y: number,
  restrictKitchen = false
): boolean {
  const maxX = restrictKitchen ? HEAD_STRING_X - BALL_R : TABLE_RIGHT - BALL_R - 2;
  if (
    x < TABLE_LEFT + BALL_R + 2 ||
    x > maxX ||
    y < TABLE_TOP + BALL_R + 2 ||
    y > TABLE_BOTTOM - BALL_R - 2
  ) {
    return false;
  }
  for (const b of balls) {
    if (b.id === 0 || b.pocketed) continue;
    if (Math.hypot(x - b.x, y - b.y) < BALL_R * 2 + 1.5) return false;
  }
  return true;
}

export function clampCuePlacement(balls: PoolBall[], x: number, y: number): {x: number; y: number} {
  let cx = Math.max(TABLE_LEFT + BALL_R + 3, Math.min(TABLE_RIGHT - BALL_R - 3, x));
  let cy = Math.max(TABLE_TOP + BALL_R + 3, Math.min(TABLE_BOTTOM - BALL_R - 3, y));
  for (let iter = 0; iter < 6; iter++) {
    for (const b of balls) {
      if (b.id === 0 || b.pocketed) continue;
      const dx = cx - b.x;
      const dy = cy - b.y;
      const d = Math.hypot(dx, dy);
      const minD = BALL_R * 2 + 2;
      if (d < minD) {
        const nx = d > 0.001 ? dx / d : 1;
        const ny = d > 0.001 ? dy / d : 0;
        cx = Math.max(TABLE_LEFT + BALL_R + 3, Math.min(TABLE_RIGHT - BALL_R - 3, b.x + nx * minD));
        cy = Math.max(TABLE_TOP + BALL_R + 3, Math.min(TABLE_BOTTOM - BALL_R - 3, b.y + ny * minD));
      }
    }
  }
  return {x: cx, y: cy};
}

function isNearPocketMouth(x: number, y: number, pockets: PoolPocket[]): boolean {
  for (const p of pockets) {
    if (Math.hypot(x - p.x, y - p.y) < p.r + BALL_R * 0.5) return true;
  }
  return false;
}

export interface PhysicsOptions {
  tableShape?: TableShape;
  laserWalls?: LaserWall[];
  bombBallIds?: number[];
  detonatedBombIds?: Set<number>;
}

function triggerBombDetonation(
  balls: PoolBall[],
  bx: number,
  by: number,
  sourceId: number,
  events: PhysicsStepEvents
) {
  events.explosions.push({x: bx, y: by, ballId: sourceId});
  const blastR = 175;
  for (const other of balls) {
    if (other.pocketed || other.id === sourceId) continue;
    const dx = other.x - bx;
    const dy = other.y - by;
    const d = Math.hypot(dx, dy);
    if (d > 0.1 && d < blastR) {
      const falloff = 1 - d / blastR;
      const kick = (other.id === 0 ? 420 : 780) * (0.45 + 0.55 * falloff);
      other.vx += (dx / d) * kick;
      other.vy += (dy / d) * kick;
    }
  }
}

export function stepPoolPhysics(
  balls: PoolBall[],
  dtSeconds: number,
  currentFirstHit: number | null,
  cueSpin?: CueSpinState | null,
  options?: PhysicsOptions
): PhysicsStepEvents {
  const shape: TableShape = options?.tableShape ?? 'rect';
  const pockets = getActivePockets(shape);
  const laserWalls = options?.laserWalls ?? [];
  const bombIds = options?.bombBallIds ?? [];
  const detonated = options?.detonatedBombIds;

  const events: PhysicsStepEvents = {
    ballClacks: [],
    railBounces: [],
    laserBounces: [],
    pocketedIds: [],
    pocketedEvents: [],
    impacts: [],
    explosions: [],
    firstHitBallId: currentFirstHit,
  };

  const clampedDt = Math.min(0.035, Math.max(0.001, dtSeconds));
  const subSteps = 4;
  const subDt = clampedDt / subSteps;
  const frictionPerSec = 0.82;
  const frictionFactor = Math.exp(-frictionPerSec * subDt);
  const ballRestitution = 0.965;
  const railTangentialDamp = 0.965;
  // Realistic vulcanized rubber restitution: slightly livelier on soft touches, firmer absorption on break slams
  const getRailRestitution = (normalSpeed: number) =>
    Math.max(0.8, Math.min(0.88, 0.88 - (normalSpeed / 1200) * 0.08));

  for (let step = 0; step < subSteps; step++) {
    // Integrate positions, drag & 3D rolling rotation
    for (const b of balls) {
      if (b.pocketed) continue;
      if (b.id === 0 && cueSpin && Math.abs(cueSpin.side) > 0.15) {
        const spdNow = Math.hypot(b.vx, b.vy);
        if (spdNow > 45) {
          const vx0 = b.vx;
          const vy0 = b.vy;
          const swerve = cueSpin.side * (cueSpin.topBack < 0 ? 52 : 24) * subDt;
          const inv = 1 / spdNow;
          const nx = vx0 - vy0 * inv * swerve;
          const ny = vy0 + vx0 * inv * swerve;
          const nSpd = Math.hypot(nx, ny);
          const scale = nSpd > 0 ? spdNow / nSpd : 1;
          b.vx = nx * scale;
          b.vy = ny * scale;
        }
      }
      const dx = b.vx * subDt;
      const dy = b.vy * subDt;
      b.x += dx;
      b.y += dy;

      const spinZ = b.spinZ ?? 0;
      b.rot = rotateMat3ByDelta(b.rot ?? identityMat3(), dx, dy, spinZ * subDt);
      if (Math.abs(spinZ) > 0.02) {
        b.spinZ = spinZ * Math.exp(-1.4 * subDt);
      } else {
        b.spinZ = 0;
      }

      b.vx *= frictionFactor;
      b.vy *= frictionFactor;
      const spd = Math.hypot(b.vx, b.vy);
      if (spd > 0 && spd < 115) {
        // Continuous Coulomb rolling ramp down to zero — eliminates step-change deceleration & stop jitter
        const ramp = 1 - spd / 115;
        const decel = (34 * ramp + 4) * subDt;
        const nextSpd = Math.max(0, spd - decel);
        if (nextSpd <= 2.5) {
          b.vx = 0;
          b.vy = 0;
          if (Math.abs(b.spinZ ?? 0) < 0.25) b.spinZ = 0;
        } else {
          const ratio = nextSpd / spd;
          b.vx *= ratio;
          b.vy *= ratio;
        }
      }
    }

    if (cueSpin) {
      cueSpin.side *= Math.exp(-0.48 * subDt);
      if (!cueSpin.appliedAfterHit) {
        cueSpin.topBack *= Math.exp(-0.32 * subDt);
      }
    }

    // Pocket capture check + realistic inner-lip gravity pull
    for (const b of balls) {
      if (b.pocketed) continue;
      for (const p of pockets) {
        const dxp = p.x - b.x;
        const dyp = p.y - b.y;
        const dist = Math.hypot(dxp, dyp);
        const rimOuter = p.r + BALL_R * 0.88;
        if (dist < rimOuter && dist > p.r - 1.2) {
          const pullStrength = (1 - (dist - (p.r - 1.2)) / (rimOuter - (p.r - 1.2))) * 680;
          b.vx += (dxp / Math.max(0.01, dist)) * pullStrength * subDt;
          b.vy += (dyp / Math.max(0.01, dist)) * pullStrength * subDt;
        }
        if (dist < p.r - 0.8) {
          b.pocketed = true;
          b.vx = 0;
          b.vy = 0;
          b.pocketAnim = 0;
          b.pocketX = p.x;
          b.pocketY = p.y;
          b.pocketIndex = p.index;
          events.pocketedIds.push(b.id);
          events.pocketedEvents.push({id: b.id, pocketIndex: p.index, x: p.x, y: p.y});
          if (bombIds.includes(b.id) && detonated && !detonated.has(b.id)) {
            detonated.add(b.id);
            triggerBombDetonation(balls, p.x, p.y, b.id, events);
          }
          break;
        }
      }
    }

    // Cushion wall bounces (with real English side-spin throw + L-shape quadrant cutout!)
    for (const b of balls) {
      if (b.pocketed) continue;
      const nearPocket = isNearPocketMouth(b.x, b.y, pockets);
      if (!nearPocket) {
        const englishKick = b.id === 0 && cueSpin ? cueSpin.side * 240 : 0;

        if (b.x - BALL_R < TABLE_LEFT) {
          const overshoot = TABLE_LEFT + BALL_R - b.x;
          const vAbs = Math.abs(b.vx);
          const rest = getRailRestitution(vAbs);
          b.x = Math.min(TABLE_RIGHT - BALL_R, TABLE_LEFT + BALL_R + overshoot * rest);
          if (b.vx < 0) {
            if (vAbs > 4) {
              const strength = Math.min(1, vAbs / 720);
              events.railBounces.push(strength);
              events.impacts.push({x: TABLE_LEFT, y: b.y, strength});
              b.vx = -b.vx * rest;
              b.vy *= railTangentialDamp;
              if (b.id === 0 && Math.abs(englishKick) > 4) {
                b.vy += -englishKick * Math.max(0.25, strength);
                if (cueSpin) cueSpin.side *= 0.45;
              }
            } else {
              b.vx = 0;
            }
          }
        } else if (b.x + BALL_R > TABLE_RIGHT) {
          const overshoot = b.x + BALL_R - TABLE_RIGHT;
          const vAbs = Math.abs(b.vx);
          const rest = getRailRestitution(vAbs);
          b.x = Math.max(TABLE_LEFT + BALL_R, TABLE_RIGHT - BALL_R - overshoot * rest);
          if (b.vx > 0) {
            if (vAbs > 4) {
              const strength = Math.min(1, vAbs / 720);
              events.railBounces.push(strength);
              events.impacts.push({x: TABLE_RIGHT, y: b.y, strength});
              b.vx = -b.vx * rest;
              b.vy *= railTangentialDamp;
              if (b.id === 0 && Math.abs(englishKick) > 4) {
                b.vy += englishKick * Math.max(0.25, strength);
                if (cueSpin) cueSpin.side *= 0.45;
              }
            } else {
              b.vx = 0;
            }
          }
        }

        if (b.y - BALL_R < TABLE_TOP) {
          const overshoot = TABLE_TOP + BALL_R - b.y;
          const vAbs = Math.abs(b.vy);
          const rest = getRailRestitution(vAbs);
          b.y = Math.min(TABLE_BOTTOM - BALL_R, TABLE_TOP + BALL_R + overshoot * rest);
          if (b.vy < 0) {
            if (vAbs > 4) {
              const strength = Math.min(1, vAbs / 720);
              events.railBounces.push(strength);
              events.impacts.push({x: b.x, y: TABLE_TOP, strength});
              b.vy = -b.vy * rest;
              b.vx *= railTangentialDamp;
              if (b.id === 0 && Math.abs(englishKick) > 4) {
                b.vx += englishKick * Math.max(0.25, strength);
                if (cueSpin) cueSpin.side *= 0.45;
              }
            } else {
              b.vy = 0;
            }
          }
        } else if (b.y + BALL_R > TABLE_BOTTOM) {
          const overshoot = b.y + BALL_R - TABLE_BOTTOM;
          const vAbs = Math.abs(b.vy);
          const rest = getRailRestitution(vAbs);
          b.y = Math.max(TABLE_TOP + BALL_R, TABLE_BOTTOM - BALL_R - overshoot * rest);
          if (b.vy > 0) {
            if (vAbs > 4) {
              const strength = Math.min(1, vAbs / 720);
              events.railBounces.push(strength);
              events.impacts.push({x: b.x, y: TABLE_BOTTOM, strength});
              b.vy = -b.vy * rest;
              b.vx *= railTangentialDamp;
              if (b.id === 0 && Math.abs(englishKick) > 4) {
                b.vx += -englishKick * Math.max(0.25, strength);
                if (cueSpin) cueSpin.side *= 0.45;
              }
            } else {
              b.vy = 0;
            }
          }
        }

        // L-shape solid inner corner quadrant wall reflection
        if (shape === 'L') {
          const cx = L_SHAPE_CUTOUT.x;
          const cy = L_SHAPE_CUTOUT.y;
          if (b.x + BALL_R > cx && b.y + BALL_R > cy) {
            const penX = b.x + BALL_R - cx;
            const penY = b.y + BALL_R - cy;
            if (penX < penY) {
              const vAbs = Math.abs(b.vx);
              const rest = getRailRestitution(vAbs);
              b.x = cx - BALL_R - penX * rest;
              if (b.vx > 0) {
                if (vAbs > 4) {
                  const strength = Math.min(1, vAbs / 720);
                  events.railBounces.push(strength);
                  events.impacts.push({x: cx, y: b.y, strength});
                  b.vx = -b.vx * rest;
                  b.vy *= railTangentialDamp;
                } else {
                  b.vx = 0;
                }
              }
            } else {
              const vAbs = Math.abs(b.vy);
              const rest = getRailRestitution(vAbs);
              b.y = cy - BALL_R - penY * rest;
              if (b.vy > 0) {
                if (vAbs > 4) {
                  const strength = Math.min(1, vAbs / 720);
                  events.railBounces.push(strength);
                  events.impacts.push({x: b.x, y: cy, strength});
                  b.vy = -b.vy * rest;
                  b.vx *= railTangentialDamp;
                } else {
                  b.vy = 0;
                }
              }
            }
          }
        }
      } else {
        if (b.x < TABLE_LEFT - 20) b.x = TABLE_LEFT - 20;
        if (b.x > TABLE_RIGHT + 20) b.x = TABLE_RIGHT + 20;
        if (b.y < TABLE_TOP - 20) b.y = TABLE_TOP - 20;
        if (b.y > TABLE_BOTTOM + 20) b.y = TABLE_BOTTOM + 20;
      }
    }

    // Reflective Laser Barrier bounces (high-energy neon bumper with 1.14x boost!)
    if (laserWalls.length > 0) {
      for (const wall of laserWalls) {
        const wx = wall.x2 - wall.x1;
        const wy = wall.y2 - wall.y1;
        const lenSq = wx * wx + wy * wy;
        if (lenSq < 1) continue;
        const wallR = BALL_R + 4.5;
        for (const b of balls) {
          if (b.pocketed) continue;
          const t = Math.max(0, Math.min(1, ((b.x - wall.x1) * wx + (b.y - wall.y1) * wy) / lenSq));
          const px = wall.x1 + t * wx;
          const py = wall.y1 + t * wy;
          const dx = b.x - px;
          const dy = b.y - py;
          const d = Math.hypot(dx, dy);
          if (d < wallR && d > 0.001) {
            const nx = dx / d;
            const ny = dy / d;
            b.x = px + nx * (wallR + 0.5);
            b.y = py + ny * (wallR + 0.5);
            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) {
              const boost = 1.12;
              b.vx -= (1 + boost) * vn * nx;
              b.vy -= (1 + boost) * vn * ny;
              const spdNow = Math.hypot(b.vx, b.vy);
              if (spdNow > 1320) {
                b.vx = (b.vx / spdNow) * 1320;
                b.vy = (b.vy / spdNow) * 1320;
              }
              const s = Math.min(1, Math.abs(vn) / 620);
              events.laserBounces.push(s);
              events.impacts.push({x: px, y: py, strength: Math.max(0.55, s)});
            }
          }
        }
      }
    }

    // Ball-to-ball elastic collisions
    const minDist = BALL_R * 2;
    const minDistSq = minDist * minDist;
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i];
      if (a.pocketed) continue;
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j];
        if (b.pocketed) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = dx * dx + dy * dy;
        if (distSq >= minDistSq || distSq === 0) continue;

        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const ny = dy / dist;

        const overlap = minDist - dist;
        const half = overlap * 0.502;
        a.x -= nx * half;
        a.y -= ny * half;
        b.x += nx * half;
        b.y += ny * half;

        const dvx = b.vx - a.vx;
        const dvy = b.vy - a.vy;
        const velAlongNormal = dvx * nx + dvy * ny;
        if (velAlongNormal > 0) continue;

        const impulse = (-(1 + ballRestitution) * velAlongNormal) * 0.5;
        const ix = impulse * nx;
        const iy = impulse * ny;
        a.vx -= ix;
        a.vy -= iy;
        b.vx += ix;
        b.vy += iy;

        const impactStrength = Math.min(1, Math.abs(velAlongNormal) / 760);
        if (impactStrength > 0.04) {
          events.ballClacks.push(impactStrength);
          events.impacts.push({
            x: (a.x + b.x) * 0.5,
            y: (a.y + b.y) * 0.5,
            strength: impactStrength,
          });
        }

        // Explosive Bomb Ball detonation on solid collision!
        if (impactStrength > 0.14 && detonated) {
          if (bombIds.includes(a.id) && !detonated.has(a.id)) {
            detonated.add(a.id);
            triggerBombDetonation(balls, a.x, a.y, a.id, events);
          } else if (bombIds.includes(b.id) && !detonated.has(b.id)) {
            detonated.add(b.id);
            triggerBombDetonation(balls, b.x, b.y, b.id, events);
          }
        }

        // Apply Follow (top-spin) / Draw (back-spin) cleanly on cue's first object collision
        if (cueSpin && !cueSpin.appliedAfterHit && (a.id === 0 || b.id === 0)) {
          const cueBall = a.id === 0 ? a : b;
          const objBall = a.id === 0 ? b : a;
          const hitNormalX = a.id === 0 ? nx : -nx;
          const hitNormalY = a.id === 0 ? ny : -ny;

          if (Math.abs(cueSpin.side) > 0.08) {
            const tx = -hitNormalY;
            const ty = hitNormalX;
            objBall.vx += tx * cueSpin.side * 28 * impactStrength;
            objBall.vy += ty * cueSpin.side * 28 * impactStrength;
          }

          if (Math.abs(cueSpin.topBack) > 10) {
            cueBall.vx += cueSpin.shotDirX * cueSpin.topBack;
            cueBall.vy += cueSpin.shotDirY * cueSpin.topBack;
          }
          cueSpin.appliedAfterHit = true;
        }

        if (events.firstHitBallId === null) {
          if (a.id === 0) events.firstHitBallId = b.id;
          else if (b.id === 0) events.firstHitBallId = a.id;
        }
      }
    }
  }

  return events;
}

export function computeAimPreview(
  balls: PoolBall[],
  aimAngle: number,
  spin: PoolSpin = {x: 0, y: 0},
  options?: {tableShape?: TableShape; laserWalls?: LaserWall[]; aimLengthScale?: number}
): AimPreview | null {
  const cue = balls.find((b) => b.id === 0 && !b.pocketed);
  if (!cue) return null;

  const shape = options?.tableShape ?? 'rect';
  const pockets = getActivePockets(shape);
  const laserWalls = options?.laserWalls ?? [];
  const aimScale = options?.aimLengthScale ?? 1;

  const dx = Math.cos(aimAngle);
  const dy = Math.sin(aimAngle);

  let tMin = Infinity;
  if (dx > 1e-6) tMin = Math.min(tMin, (TABLE_RIGHT - BALL_R - cue.x) / dx);
  if (dx < -1e-6) tMin = Math.min(tMin, (TABLE_LEFT + BALL_R - cue.x) / dx);
  if (dy > 1e-6) tMin = Math.min(tMin, (TABLE_BOTTOM - BALL_R - cue.y) / dy);
  if (dy < -1e-6) tMin = Math.min(tMin, (TABLE_TOP + BALL_R - cue.y) / dy);

  // Check raycast against reflective Laser Barriers
  let hitLaserWall: LaserWall | null = null;
  let laserNormalX = 0;
  let laserNormalY = 0;
  for (const wall of laserWalls) {
    const wx = wall.x2 - wall.x1;
    const wy = wall.y2 - wall.y1;
    const wLen = Math.hypot(wx, wy) || 1;
    const denom = dx * wy - dy * wx;
    if (Math.abs(denom) < 1e-5) continue;
    const qpx = wall.x1 - cue.x;
    const qpy = wall.y1 - cue.y;
    const t = (qpx * wy - qpy * wx) / denom;
    const u = (qpx * dy - qpy * dx) / denom;
    if (t > BALL_R && t < tMin && u >= -0.05 && u <= 1.05) {
      tMin = t - BALL_R * 0.85;
      hitLaserWall = wall;
      let nx = -wy / wLen;
      let ny = wx / wLen;
      if (nx * dx + ny * dy > 0) {
        nx = -nx;
        ny = -ny;
      }
      laserNormalX = nx;
      laserNormalY = ny;
    }
  }

  let hitBall: PoolBall | null = null;
  const rSum = BALL_R * 2;
  const rSumSq = rSum * rSum;

  for (const b of balls) {
    if (b.id === 0 || b.pocketed) continue;
    const fx = b.x - cue.x;
    const fy = b.y - cue.y;
    const proj = fx * dx + fy * dy;
    if (proj <= 0) continue;
    const perpSq = fx * fx + fy * fy - proj * proj;
    if (perpSq >= rSumSq) continue;
    const thc = Math.sqrt(rSumSq - perpSq);
    const tHit = proj - thc;
    if (tHit > 0 && tHit < tMin) {
      tMin = tHit;
      hitBall = b;
      hitLaserWall = null;
    }
  }

  const ghostX = cue.x + dx * Math.max(0, tMin);
  const ghostY = cue.y + dy * Math.max(0, tMin);

  if (!hitBall && hitLaserWall) {
    const dot = dx * laserNormalX + dy * laserNormalY;
    const rx = dx - 2 * dot * laserNormalX;
    const ry = dy - 2 * dot * laserNormalY;
    const refLen = 190 * aimScale;
    return {
      hitType: 'laser',
      ghostX,
      ghostY,
      hitBallId: null,
      laserReflectX: ghostX + rx * refLen,
      laserReflectY: ghostY + ry * refLen,
    };
  }

  if (!hitBall) {
    return {hitType: 'rail', ghostX, ghostY, hitBallId: null};
  }

  const ox = hitBall.x - ghostX;
  const oy = hitBall.y - ghostY;
  const olen = Math.hypot(ox, oy) || 1;
  const objDirX = ox / olen;
  const objDirY = oy / olen;

  // Raycast target ball trajectory cleanly (scales with Aim upgrade level!)
  let objTMax = 380 * aimScale;
  if (objDirX > 1e-6) objTMax = Math.min(objTMax, (TABLE_RIGHT - BALL_R - hitBall.x) / objDirX);
  if (objDirX < -1e-6) objTMax = Math.min(objTMax, (TABLE_LEFT + BALL_R - hitBall.x) / objDirX);
  if (objDirY > 1e-6) objTMax = Math.min(objTMax, (TABLE_BOTTOM - BALL_R - hitBall.y) / objDirY);
  if (objDirY < -1e-6) objTMax = Math.min(objTMax, (TABLE_TOP + BALL_R - hitBall.y) / objDirY);

  for (const b of balls) {
    if (b.id === 0 || b.id === hitBall.id || b.pocketed) continue;
    const fx = b.x - hitBall.x;
    const fy = b.y - hitBall.y;
    const proj = fx * objDirX + fy * objDirY;
    if (proj <= 0) continue;
    const perpSq = fx * fx + fy * fy - proj * proj;
    if (perpSq >= rSumSq) continue;
    const tBlock = proj - Math.sqrt(rSumSq - perpSq);
    if (tBlock > 0 && tBlock < objTMax) {
      objTMax = tBlock;
    }
  }

  let objPocketHit: number | null = null;
  for (const p of pockets) {
    const fx = p.x - hitBall.x;
    const fy = p.y - hitBall.y;
    const proj = fx * objDirX + fy * objDirY;
    if (proj <= 0 || proj > objTMax + p.r * 1.4) continue;
    const perp = Math.hypot(fx - proj * objDirX, fy - proj * objDirY);
    if (perp <= p.r - 1.5) {
      objTMax = proj;
      objPocketHit = p.index;
      break;
    }
  }

  const objEndX = hitBall.x + objDirX * Math.max(24, objTMax);
  const objEndY = hitBall.y + objDirY * Math.max(24, objTMax);

  const vn = dx * objDirX + dy * objDirY;
  let defX = dx - vn * objDirX;
  let defY = dy - vn * objDirY;
  const dlen = Math.hypot(defX, defY);
  if (dlen > 0.01) {
    defX /= dlen;
    defY /= dlen;
  } else {
    defX = 0;
    defY = 0;
  }

  let spX = defX * 0.72 + dx * spin.y * 0.78 + (-dy) * spin.x * 0.14;
  let spY = defY * 0.72 + dy * spin.y * 0.78 + dx * spin.x * 0.14;
  const slen = Math.hypot(spX, spY);
  if (slen > 0.05) {
    spX /= slen;
    spY /= slen;
  } else {
    spX = defX;
    spY = defY;
  }

  return {
    hitType: 'ball',
    ghostX,
    ghostY,
    hitBallId: hitBall.id,
    objDirX,
    objDirY,
    objEndX,
    objEndY,
    objPocketHit,
    cueDeflectX: defX,
    cueDeflectY: defY,
    spinPostX: spX,
    spinPostY: spY,
  };
}

export interface TurnEvaluation {
  winner: 1 | 2 | null;
  loser: 1 | 2 | null;
  nextTurn: 1 | 2;
  ballInHand: boolean;
  foul: boolean;
  foulReasonEn?: string;
  foulReasonAr?: string;
  assignedGroups: {1: BallGroup | null; 2: BallGroup | null};
  keepTurn: boolean;
  soundEvent: 'win' | 'loss' | 'foul' | 'pocket' | 'none';
}

export function getRemainingCountForGroup(balls: PoolBall[], group: BallGroup): number {
  return balls.filter((b) => !b.pocketed && getBallGroup(b.id) === group).length;
}

export function evaluatePoolTurn(
  balls: PoolBall[],
  activePlayer: 1 | 2,
  groups: {1: BallGroup | null; 2: BallGroup | null},
  firstHitBallId: number | null,
  pocketedEvents: PocketedEvent[],
  calledPocketIndex: number | null = null
): TurnEvaluation {
  const pocketedIds = pocketedEvents.map((e) => e.id);
  const opponent: 1 | 2 = activePlayer === 1 ? 2 : 1;
  const myGroup = groups[activePlayer];
  const oppGroup = groups[opponent];
  const scratched = pocketedIds.includes(0);
  const eightEvent = pocketedEvents.find((e) => e.id === 8) ?? null;
  const pocketed8 = eightEvent !== null;
  const myRemainingBefore = myGroup
    ? getRemainingCountForGroup(balls, myGroup) +
      pocketedIds.filter((id) => getBallGroup(id) === myGroup).length
    : 7;

  // Handle 8-ball pocketed (with pocket call rule!)
  if (pocketed8) {
    const validGroupCleared = myGroup !== null && myRemainingBefore === 0 && !scratched;
    const hitCalledPocket =
      calledPocketIndex === null || eightEvent.pocketIndex === calledPocketIndex;
    if (validGroupCleared && hitCalledPocket) {
      return {
        winner: activePlayer,
        loser: opponent,
        nextTurn: activePlayer,
        ballInHand: false,
        foul: false,
        assignedGroups: groups,
        keepTurn: true,
        soundEvent: 'win',
      };
    }
    let reasonEn = '8-ball pocketed too early! Opponent wins.';
    let reasonAr = 'أُدخلت الكرة 8 قبل إنهاء مجموعتك! فاز الخصم.';
    if (scratched) {
      reasonEn = 'Scratch on the 8-ball! Opponent wins.';
      reasonAr = 'سقطت البيضاء مع الكرة 8! فاز الخصم.';
    } else if (validGroupCleared && !hitCalledPocket) {
      reasonEn = 'Wrong pocket for the 8-ball! Opponent wins.';
      reasonAr = 'دخلت الكرة 8 في جيب غير مُحدَّد! فاز الخصم.';
    }
    return {
      winner: opponent,
      loser: activePlayer,
      nextTurn: opponent,
      ballInHand: false,
      foul: true,
      foulReasonEn: reasonEn,
      foulReasonAr: reasonAr,
      assignedGroups: groups,
      keepTurn: false,
      soundEvent: 'loss',
    };
  }

  let foul = false;
  let foulReasonEn: string | undefined;
  let foulReasonAr: string | undefined;

  if (scratched) {
    foul = true;
    foulReasonEn = 'Cue ball scratch — Ball-in-Hand!';
    foulReasonAr = 'خطأ: سقطت الكرة البيضاء — الكرة باليد للخصم!';
  } else if (firstHitBallId === null) {
    foul = true;
    foulReasonEn = 'No ball struck — Ball-in-Hand!';
    foulReasonAr = 'خطأ: لم تُلمس أي كرة — الكرة باليد للخصم!';
  } else if (myGroup !== null) {
    const myStillOnTable = myRemainingBefore > 0;
    const hitGroup = getBallGroup(firstHitBallId);
    if (myStillOnTable && hitGroup !== myGroup) {
      foul = true;
      foulReasonEn = 'Wrong ball hit first — Ball-in-Hand!';
      foulReasonAr = 'خطأ: لمست كرة الخصم أولاً — الكرة باليد!';
    } else if (!myStillOnTable && firstHitBallId !== 8) {
      foul = true;
      foulReasonEn = 'Must hit the 8-ball first — Ball-in-Hand!';
      foulReasonAr = 'خطأ: يجب لمس الكرة 8 أولاً!';
    }
  } else if (firstHitBallId === 8) {
    foul = true;
    foulReasonEn = 'Hit the 8-ball on an open table — Ball-in-Hand!';
    foulReasonAr = 'خطأ: لمس الكرة 8 قبل تحديد المجموعة!';
  }

  const nextGroups = {...groups};
  const nonCuePocketed = pocketedIds.filter((id) => id !== 0 && id !== 8);

  if (!foul && nextGroups[1] === null && nonCuePocketed.length > 0) {
    const firstPocketGroup = getBallGroup(nonCuePocketed[0]);
    if (firstPocketGroup === 'solid' || firstPocketGroup === 'stripe') {
      nextGroups[activePlayer] = firstPocketGroup;
      nextGroups[opponent] = firstPocketGroup === 'solid' ? 'stripe' : 'solid';
    }
  }

  if (foul) {
    return {
      winner: null,
      loser: null,
      nextTurn: opponent,
      ballInHand: true,
      foul: true,
      foulReasonEn,
      foulReasonAr,
      assignedGroups: nextGroups,
      keepTurn: false,
      soundEvent: 'foul',
    };
  }

  const activeGroupNow = nextGroups[activePlayer];
  const pottedOwn =
    activeGroupNow !== null
      ? nonCuePocketed.some((id) => getBallGroup(id) === activeGroupNow)
      : nonCuePocketed.length > 0;

  if (pottedOwn) {
    return {
      winner: null,
      loser: null,
      nextTurn: activePlayer,
      ballInHand: false,
      foul: false,
      assignedGroups: nextGroups,
      keepTurn: true,
      soundEvent: 'pocket',
    };
  }

  void oppGroup;
  return {
    winner: null,
    loser: null,
    nextTurn: opponent,
    ballInHand: false,
    foul: false,
    assignedGroups: nextGroups,
    keepTurn: false,
    soundEvent: nonCuePocketed.length > 0 ? 'pocket' : 'none',
  };
}

export function evaluateNineBallTurn(
  activePlayer: 1 | 2,
  lowestBallBeforeShot: number | null,
  firstHitBallId: number | null,
  pocketedIds: number[]
): TurnEvaluation & {respotNine: boolean} {
  const opponent: 1 | 2 = activePlayer === 1 ? 2 : 1;
  const scratched = pocketedIds.includes(0);
  const pocketed9 = pocketedIds.includes(9);
  const nonCuePocketed = pocketedIds.filter((id) => id !== 0);

  let foul = false;
  let foulReasonEn: string | undefined;
  let foulReasonAr: string | undefined;

  if (scratched) {
    foul = true;
    foulReasonEn = 'Cue scratch — Ball-in-Hand!';
    foulReasonAr = 'خطأ: سقطت الكرة البيضاء — الكرة باليد!';
  } else if (firstHitBallId === null) {
    foul = true;
    foulReasonEn = 'No ball hit — Ball-in-Hand!';
    foulReasonAr = 'خطأ: لم تُلمس أي كرة — الكرة باليد!';
  } else if (lowestBallBeforeShot !== null && firstHitBallId !== lowestBallBeforeShot) {
    foul = true;
    foulReasonEn = `Must hit ball #${lowestBallBeforeShot} first — Ball-in-Hand!`;
    foulReasonAr = `خطأ: يجب ضرب الكرة رقم ${lowestBallBeforeShot} أولاً!`;
  }

  // Legal 9-ball pocket wins immediately (including combo shots after hitting lowest first!)
  if (pocketed9 && !foul) {
    return {
      winner: activePlayer,
      loser: opponent,
      nextTurn: activePlayer,
      ballInHand: false,
      foul: false,
      assignedGroups: {1: null, 2: null},
      keepTurn: true,
      soundEvent: 'win',
      respotNine: false,
    };
  }

  if (foul) {
    return {
      winner: null,
      loser: null,
      nextTurn: opponent,
      ballInHand: true,
      foul: true,
      foulReasonEn,
      foulReasonAr,
      assignedGroups: {1: null, 2: null},
      keepTurn: false,
      soundEvent: 'foul',
      respotNine: pocketed9,
    };
  }

  const pottedAny = nonCuePocketed.length > 0;
  return {
    winner: null,
    loser: null,
    nextTurn: pottedAny ? activePlayer : opponent,
    ballInHand: false,
    foul: false,
    assignedGroups: {1: null, 2: null},
    keepTurn: pottedAny,
    soundEvent: pottedAny ? 'pocket' : 'none',
    respotNine: false,
  };
}

function isSegmentClear(
  balls: PoolBall[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  ignoreIds: number[],
  clearanceRadius: number
): boolean {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1) return true;
  for (const b of balls) {
    if (b.pocketed || ignoreIds.includes(b.id)) continue;
    const t = Math.max(0, Math.min(1, ((b.x - x1) * vx + (b.y - y1) * vy) / lenSq));
    const px = x1 + t * vx;
    const py = y1 + t * vy;
    if (Math.hypot(b.x - px, b.y - py) < clearanceRadius) return false;
  }
  return true;
}

interface AiSimResult {
  firstHit: number | null;
  targetPocketed: boolean;
  pocketIndex: number | null;
  scratched: boolean;
  earlyEight: boolean;
  rolledShort: boolean;
  minDistToPocket: number;
}

function simulateAiShot(
  balls: PoolBall[],
  angle: number,
  power: number,
  targetId: number,
  pocket: PoolPocket,
  variant: PoolVariant
): AiSimResult {
  const simBalls = cloneBalls(balls);
  const cue = simBalls.find((b) => b.id === 0 && !b.pocketed);
  if (!cue) {
    return {
      firstHit: null,
      targetPocketed: false,
      pocketIndex: null,
      scratched: false,
      earlyEight: false,
      rolledShort: false,
      minDistToPocket: Infinity,
    };
  }
  const speed = MIN_SHOT_SPEED + Math.max(0.12, Math.min(1, power)) * (MAX_SHOT_SPEED - MIN_SHOT_SPEED);
  cue.vx = Math.cos(angle) * speed;
  cue.vy = Math.sin(angle) * speed;

  let firstHit: number | null = null;
  let targetPocketed = false;
  let pocketIndex: number | null = null;
  let scratched = false;
  let earlyEight = false;
  let minDistToPocket = Infinity;
  let postPocketTicks = 0;

  const dt = 0.016;
  const maxTicks = 175;
  for (let tick = 0; tick < maxTicks; tick++) {
    const ev = stepPoolPhysics(simBalls, dt, firstHit, null, {tableShape: 'rect'});
    firstHit = ev.firstHitBallId;

    for (const pe of ev.pocketedEvents) {
      if (pe.id === 0) scratched = true;
      if (pe.id === targetId && !targetPocketed) {
        targetPocketed = true;
        pocketIndex = pe.pocketIndex;
      }
      if (variant === '8ball' && pe.id === 8 && targetId !== 8) {
        earlyEight = true;
      }
    }

    const tBall = simBalls.find((b) => b.id === targetId && !b.pocketed);
    if (tBall) {
      const d = Math.hypot(tBall.x - pocket.x, tBall.y - pocket.y);
      if (d < minDistToPocket) minDistToPocket = d;
    }

    if (targetPocketed) {
      postPocketTicks++;
      if (postPocketTicks > 28) break;
    }

    if (!areBallsMoving(simBalls)) break;
  }

  const targetNow = simBalls.find((b) => b.id === targetId && !b.pocketed);
  const rolledShort = !targetPocketed && targetNow !== undefined && minDistToPocket > pocket.r * 1.15 && minDistToPocket < 150;

  return {
    firstHit,
    targetPocketed,
    pocketIndex,
    scratched,
    earlyEight,
    rolledShort,
    minDistToPocket,
  };
}

export function computeAiPoolShot(
  balls: PoolBall[],
  aiGroup: BallGroup | null,
  difficulty: AiDifficulty,
  variant: PoolVariant = '8ball'
): {angle: number; power: number; calledPocketIndex: number | null; spin: PoolSpin} {
  const cue = balls.find((b) => b.id === 0 && !b.pocketed);
  if (!cue) return {angle: 0, power: 0.65, calledPocketIndex: null, spin: {x: 0, y: 0}};

  let targets: PoolBall[];
  if (variant === '9ball') {
    const low = getLowestBallId(balls);
    targets = low !== null ? balls.filter((b) => !b.pocketed && b.id === low) : [];
  } else {
    const myRemaining = aiGroup ? getRemainingCountForGroup(balls, aiGroup) : 7;
    if (aiGroup === null) {
      targets = balls.filter((b) => !b.pocketed && b.id !== 0 && b.id !== 8);
    } else if (myRemaining === 0) {
      targets = balls.filter((b) => !b.pocketed && b.id === 8);
    } else {
      targets = balls.filter((b) => !b.pocketed && getBallGroup(b.id) === aiGroup);
    }
  }

  if (targets.length === 0) {
    targets = balls.filter((b) => !b.pocketed && b.id !== 0);
  }
  if (targets.length === 0) {
    return {angle: 0, power: 0.5, calledPocketIndex: null, spin: {x: 0, y: 0}};
  }

  const shootingEight = variant === '8ball' && targets.length === 1 && targets[0].id === 8;

  interface CandidateShot {
    target: PoolBall;
    pocket: PoolPocket;
    angle: number;
    power: number;
    score: number;
    clearCue: boolean;
    clearObj: boolean;
    alignment: number;
    cDist: number;
    oDist: number;
  }

  const candidates: CandidateShot[] = [];

  for (const t of targets) {
    for (const p of POCKETS) {
      const ox = p.x - t.x;
      const oy = p.y - t.y;
      const oDist = Math.hypot(ox, oy);
      if (oDist < 6) continue;
      const ux = ox / oDist;
      const uy = oy / oDist;

      // Exact ghost-ball contact center so object ball travels straight into the pocket
      const gx = t.x - ux * (BALL_R * 2);
      const gy = t.y - uy * (BALL_R * 2);
      if (
        gx < TABLE_LEFT + BALL_R - 1.5 ||
        gx > TABLE_RIGHT - BALL_R + 1.5 ||
        gy < TABLE_TOP + BALL_R - 1.5 ||
        gy > TABLE_BOTTOM - BALL_R + 1.5
      ) {
        continue;
      }

      // Ensure ghost ball does not overlap any third ball
      let ghostBlocked = false;
      for (const b of balls) {
        if (b.pocketed || b.id === 0 || b.id === t.id) continue;
        if (Math.hypot(gx - b.x, gy - b.y) < BALL_R * 2 - 0.25) {
          ghostBlocked = true;
          break;
        }
      }
      if (ghostBlocked) continue;

      const cx = gx - cue.x;
      const cy = gy - cue.y;
      const cDist = Math.hypot(cx, cy);
      if (cDist < 6) continue;
      const cux = cx / cDist;
      const cuy = cy / cDist;

      const alignment = cux * ux + cuy * uy;
      // Reject extreme back-cuts / near-90deg grazes that cannot realistically drop
      if (alignment < 0.14) continue;

      // Strict full-diameter path clearance check for both cue-to-ghost and object-to-pocket
      const clearCue = isSegmentClear(balls, cue.x, cue.y, gx, gy, [0, t.id], BALL_R * 2 + 0.5);
      const clearObj = isSegmentClear(balls, t.x, t.y, p.x, p.y, [0, t.id], BALL_R * 2 + 0.5);

      // Avoid shallow side-pocket entry angles that hit side pocket jaws
      const sidePocketPenalty = p.kind === 'side' && Math.abs(uy) < 0.34 ? -65 : 0;

      // Heavily prioritize clean open paths, then closest ball / shortest shot, then straightest cut
      let score =
        (clearCue && clearObj ? 320 : clearCue ? 60 : clearObj ? 40 : -140) +
        alignment * 105 -
        cDist * 0.28 -
        oDist * 0.22 +
        sidePocketPenalty;

      // Small bonus for very easy tap-in shots close to pockets
      if (oDist < 120 && alignment > 0.55) score += 25;

      // Calibrated sweet-spot power (avoid rattling out pockets or falling short)
      const basePower = 0.42 + (cDist + oDist) / 1450 + (1 - alignment) * 0.08;
      const power = Math.max(0.38, Math.min(0.84, basePower));

      candidates.push({
        target: t,
        pocket: p,
        angle: Math.atan2(cy, cx),
        power,
        score,
        clearCue,
        clearObj,
        alignment,
        cDist,
        oDist,
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  let chosenAngle: number | null = null;
  let chosenPower = 0.62;
  let chosenPocket = 0;

  let backupSafeAngle: number | null = null;
  let backupSafePower = 0.62;
  let backupSafePocket = 0;

  // Physics-verify top candidates with the exact game engine so balls actually drop cleanly!
  const topCandidates = candidates.filter((c) => c.clearCue && c.clearObj).slice(0, 14);
  if (topCandidates.length === 0) {
    topCandidates.push(...candidates.slice(0, 8));
  }

  const microOffsets = [0, -0.006, 0.006, -0.012, 0.012, -0.02, 0.02];

  for (const cand of topCandidates) {
    const baseSim = simulateAiShot(balls, cand.angle, cand.power, cand.target.id, cand.pocket, variant);
    const hitRightBall = baseSim.firstHit === cand.target.id;

    if (hitRightBall && !baseSim.scratched && !baseSim.earlyEight && backupSafeAngle === null) {
      backupSafeAngle = cand.angle;
      backupSafePower = cand.power;
      backupSafePocket = cand.pocket.index;
    }

    if (
      baseSim.targetPocketed &&
      hitRightBall &&
      !baseSim.scratched &&
      !baseSim.earlyEight &&
      (!shootingEight || baseSim.pocketIndex === cand.pocket.index)
    ) {
      chosenAngle = cand.angle;
      chosenPower = cand.power;
      chosenPocket = cand.pocket.index;
      break;
    }

    // Try micro-angle refinement (accounts for pocket mouth angle & rail lips)
    const testPower = baseSim.rolledShort ? Math.min(0.88, cand.power + 0.14) : cand.power;
    let foundRefined = false;
    for (const off of microOffsets) {
      if (off === 0 && !baseSim.rolledShort) continue;
      const testAngle = cand.angle + off;
      const sim = simulateAiShot(balls, testAngle, testPower, cand.target.id, cand.pocket, variant);
      if (
        sim.targetPocketed &&
        sim.firstHit === cand.target.id &&
        !sim.scratched &&
        !sim.earlyEight &&
        (!shootingEight || sim.pocketIndex === cand.pocket.index)
      ) {
        chosenAngle = testAngle;
        chosenPower = testPower;
        chosenPocket = cand.pocket.index;
        foundRefined = true;
        break;
      }
    }
    if (foundRefined) break;
  }

  // Fallback 1: verified legal non-scratching shot from candidate pool
  if (chosenAngle === null && backupSafeAngle !== null) {
    chosenAngle = backupSafeAngle;
    chosenPower = backupSafePower;
    chosenPocket = backupSafePocket;
  }

  // Fallback 2: find the closest legal ball with a direct clear line so AI avoids fouls
  if (chosenAngle === null) {
    const targetIds = new Set(targets.map((t) => t.id));
    const sortedTargets = [...targets].sort(
      (a, b) => Math.hypot(a.x - cue.x, a.y - cue.y) - Math.hypot(b.x - cue.x, b.y - cue.y)
    );
    for (const t of sortedTargets) {
      if (isSegmentClear(balls, cue.x, cue.y, t.x, t.y, [0, t.id], BALL_R * 2 - 0.5)) {
        chosenAngle = Math.atan2(t.y - cue.y, t.x - cue.x);
        chosenPower = 0.62;
        let bestP = 0;
        let minD = Infinity;
        for (const p of POCKETS) {
          const d = Math.hypot(p.x - t.x, p.y - t.y);
          if (d < minD) {
            minD = d;
            bestP = p.index;
          }
        }
        chosenPocket = bestP;
        break;
      }
    }

    // Fallback 3: angle sweep raycast to find any direct legal hit
    if (chosenAngle === null) {
      for (let i = 0; i < 180; i++) {
        const ang = (i * Math.PI) / 90;
        const preview = computeAimPreview(balls, ang, {x: 0, y: 0}, {tableShape: 'rect'});
        if (preview && preview.hitType === 'ball' && preview.hitBallId !== null && targetIds.has(preview.hitBallId)) {
          chosenAngle = ang;
          chosenPower = 0.66;
          chosenPocket = preview.objPocketHit ?? 0;
          break;
        }
      }
    }

    if (chosenAngle === null) {
      const t = sortedTargets[0];
      chosenAngle = Math.atan2(t.y - cue.y, t.x - cue.x);
      chosenPower = 0.68;
      chosenPocket = 0;
    }
  }

  // Calibrated difficulty scaling:
  // - Easy:   45% slight random aiming deviation (fun & beatable for beginners)
  // - Medium: 20% natural human miss rate (balanced play)
  // - Hard:   95% pro-level surgical accuracy (only 5% slight edge variance)
  const missRoll = Math.random();
  const sign = Math.random() < 0.5 ? -1 : 1;
  let angleOffset = 0;
  let powerOffset = 0;

  if (difficulty === 'easy') {
    if (missRoll < 0.45) {
      angleOffset = sign * (0.044 + Math.random() * 0.036); // ~2.5°–4.6° slight miss
      powerOffset = (Math.random() * 2 - 1) * 0.08;
    } else {
      angleOffset = (Math.random() * 2 - 1) * 0.004;
      powerOffset = (Math.random() * 2 - 1) * 0.025;
    }
  } else if (difficulty === 'medium') {
    if (missRoll < 0.2) {
      angleOffset = sign * (0.034 + Math.random() * 0.026); // ~1.9°–3.4° natural miss
      powerOffset = (Math.random() * 2 - 1) * 0.05;
    } else {
      angleOffset = (Math.random() * 2 - 1) * 0.002;
      powerOffset = (Math.random() * 2 - 1) * 0.015;
    }
  } else {
    // Hard: 95% dead-on precision
    if (missRoll < 0.05) {
      angleOffset = sign * (0.02 + Math.random() * 0.014);
      powerOffset = (Math.random() * 2 - 1) * 0.02;
    } else {
      angleOffset = 0;
      powerOffset = (Math.random() * 2 - 1) * 0.004;
    }
  }

  return {
    angle: chosenAngle + angleOffset,
    power: Math.max(0.32, Math.min(0.92, chosenPower + powerOffset)),
    calledPocketIndex: shootingEight ? chosenPocket : null,
    spin: {x: 0, y: 0},
  };
}

// 150 Deterministic Trick-Shot Stages
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateTrickShotStage(stage: number): TrickStageData {
  const safe = Math.max(1, Math.min(MAX_TRICK_STAGE, Math.floor(stage)));
  const rng = createRng(safe * 1337);

  // Geometric variety across 150 viral trick-shot stages:
  // Rect classic, L-Shaped table, and 8-Pocket Arena!
  const tableShape: TableShape =
    safe % 5 === 0 ? '8pocket' : safe % 4 === 0 && safe >= 4 ? 'L' : 'rect';

  const laserWalls: LaserWall[] = [];
  if (safe >= 3 && safe % 3 === 0) {
    // Central angled neon reflector
    const cy = TABLE_TOP + 130 + rng() * 170;
    const len = 105 + rng() * 50;
    const ang = (rng() - 0.5) * 0.85 + Math.PI * 0.5;
    const mx = TABLE_LEFT + TABLE_W * (0.44 + rng() * 0.1);
    laserWalls.push({
      id: `lw-${safe}-1`,
      x1: mx - Math.cos(ang) * len * 0.5,
      y1: cy - Math.sin(ang) * len * 0.5,
      x2: mx + Math.cos(ang) * len * 0.5,
      y2: cy + Math.sin(ang) * len * 0.5,
      color: '#22D3EE',
    });
  }
  if (safe >= 18 && safe % 6 === 0) {
    laserWalls.push({
      id: `lw-${safe}-2`,
      x1: TABLE_LEFT + TABLE_W * 0.72,
      y1: TABLE_TOP + 45,
      x2: TABLE_LEFT + TABLE_W * 0.72,
      y2: TABLE_TOP + 150,
      color: '#E879F9',
    });
  }

  const count =
    safe <= 8 ? 1 : safe <= 25 ? 2 : safe <= 60 ? 3 : safe <= 105 ? 4 : safe <= 135 ? 5 : 6;
  const targetIds: number[] = [];
  const bombBallIds: number[] = [];
  const balls: PoolBall[] = [];

  const cueX = TABLE_LEFT + 95 + rng() * 155;
  const cueY =
    tableShape === 'L'
      ? TABLE_TOP + 85 + rng() * (TABLE_H * 0.55)
      : TABLE_TOP + 85 + rng() * (TABLE_H - 170);
  balls.push({
    id: 0,
    x: cueX,
    y: cueY,
    vx: 0,
    vy: 0,
    pocketed: false,
    rot: identityMat3(),
    spinZ: 0,
  });

  const paletteIds = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 8];
  const isInsideLCutout = (x: number, y: number) =>
    tableShape === 'L' && x > L_SHAPE_CUTOUT.x - BALL_R * 2.2 && y > L_SHAPE_CUTOUT.y - BALL_R * 2.2;

  const isNearLaser = (x: number, y: number) =>
    laserWalls.some((w) => {
      const wx = w.x2 - w.x1;
      const wy = w.y2 - w.y1;
      const l2 = wx * wx + wy * wy || 1;
      const t = Math.max(0, Math.min(1, ((x - w.x1) * wx + (y - w.y1) * wy) / l2));
      return Math.hypot(x - (w.x1 + t * wx), y - (w.y1 + t * wy)) < BALL_R * 2.3;
    });

  const placeUnique = (id: number, minX: number, maxX: number, minY: number, maxY: number) => {
    for (let attempt = 0; attempt < 65; attempt++) {
      const x = minX + rng() * (maxX - minX);
      const y = minY + rng() * (maxY - minY);
      if (isInsideLCutout(x, y) || isNearLaser(x, y)) continue;
      const overlaps = balls.some((b) => Math.hypot(x - b.x, y - b.y) < BALL_R * 2.5);
      if (!overlaps) {
        balls.push({
          id,
          x,
          y,
          vx: 0,
          vy: 0,
          pocketed: false,
          rot: randomInitialMat3(id + safe),
          spinZ: 0,
        });
        return;
      }
    }
    const fallbackY = tableShape === 'L' ? TABLE_TOP + 95 : TABLE_TOP + 90 + (balls.length * 48) % (TABLE_H - 160);
    balls.push({
      id,
      x: TABLE_LEFT + TABLE_W * 0.6 + (balls.length * 36) % 160,
      y: fallbackY,
      vx: 0,
      vy: 0,
      pocketed: false,
      rot: randomInitialMat3(id + safe),
      spinZ: 0,
    });
  };

  if (safe === 1) {
    balls[0].x = 280;
    balls[0].y = 260;
    balls.push({
      id: 3,
      x: 640,
      y: 162,
      vx: 0,
      vy: 0,
      pocketed: false,
      rot: randomInitialMat3(3),
      spinZ: 0,
    });
    targetIds.push(3);
  } else {
    for (let i = 0; i < count; i++) {
      const id = i === count - 1 && safe >= 12 ? 8 : paletteIds[(safe + i * 3) % 14];
      const finalId = targetIds.includes(id) ? paletteIds[(id + i + 2) % 14] : id;
      placeUnique(
        finalId,
        TABLE_LEFT + 340,
        TABLE_RIGHT - 78,
        TABLE_TOP + 68,
        tableShape === 'L' ? L_SHAPE_CUTOUT.y - 45 : TABLE_BOTTOM - 68
      );
      targetIds.push(finalId);
    }

    // Explosive Plasma Bomb Ball starting at stage 2 (and every 3rd/5th stage thereafter)
    if (safe === 2 || (safe >= 7 && safe % 3 === 1)) {
      const bombId = paletteIds.find((pid) => pid !== 8 && !balls.some((x) => x.id === pid)) || 11;
      placeUnique(
        bombId,
        TABLE_LEFT + 360,
        TABLE_RIGHT - 130,
        TABLE_TOP + 85,
        tableShape === 'L' ? L_SHAPE_CUTOUT.y - 55 : TABLE_BOTTOM - 85
      );
      bombBallIds.push(bombId);
    }

    if (safe >= 20) {
      const blockerCount = safe >= 85 ? 2 : 1;
      for (let b = 0; b < blockerCount; b++) {
        const blockerId = paletteIds.find((pid) => pid !== 8 && !balls.some((x) => x.id === pid)) || 7;
        placeUnique(
          blockerId,
          TABLE_LEFT + 220,
          TABLE_RIGHT - 150,
          TABLE_TOP + 80,
          tableShape === 'L' ? L_SHAPE_CUTOUT.y - 55 : TABLE_BOTTOM - 80
        );
      }
    }
  }

  const shapeTagAr =
    tableShape === 'L' ? ' · طاولة L' : tableShape === '8pocket' ? ' · 8 جيوب' : '';
  const shapeTagEn =
    tableShape === 'L' ? ' · L-Table' : tableShape === '8pocket' ? ' · 8-Pocket' : '';

  const parShots = count + (safe >= 15 ? 2 : 1);
  return {
    stage: safe,
    balls,
    parShots,
    targetIds,
    tableShape,
    laserWalls,
    bombBallIds,
    titleEn: `Stage #${safe}${shapeTagEn}`,
    titleAr: `مرحلة #${safe}${shapeTagAr}`,
  };
}

export function loadPoolProgress(): PoolProgressData {
  try {
    const raw = safeLocalStorage.getItem(POOL_PROGRESS_KEY);
    if (!raw) return {highestUnlocked: 1, completed: {}};
    const parsed = JSON.parse(raw) as Partial<PoolProgressData>;
    return {
      highestUnlocked: Math.max(1, Math.min(MAX_TRICK_STAGE, Number(parsed.highestUnlocked) || 1)),
      completed: parsed.completed && typeof parsed.completed === 'object' ? parsed.completed : {},
    };
  } catch {
    return {highestUnlocked: 1, completed: {}};
  }
}

export function savePoolStageCompletion(
  stage: number,
  shotsTaken: number,
  parShots: number
): PoolProgressData {
  const prev = loadPoolProgress();
  const stars = shotsTaken <= parShots ? 3 : shotsTaken <= parShots + 2 ? 2 : 1;
  const existing = prev.completed[stage];
  const next: PoolProgressData = {
    highestUnlocked: Math.min(MAX_TRICK_STAGE, Math.max(prev.highestUnlocked, stage + 1)),
    completed: {
      ...prev.completed,
      [stage]: {
        stars: existing ? Math.max(existing.stars, stars) : stars,
        bestShots: existing ? Math.min(existing.bestShots, shotsTaken) : shotsTaken,
      },
    },
  };
  try {
    safeLocalStorage.setItem(POOL_PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}
