import { Op } from '../core';
import { Point } from '../geometry';

function dist(a: Point, b: Point): number {
  return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2);
}

function lerp(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function evaluateCubicBezier(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return [
    uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0],
    uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1],
  ];
}

function sampleBezier(p0: Point, p1: Point, p2: Point, p3: Point, numSamples: number): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= numSamples; i++) {
    pts.push(evaluateCubicBezier(p0, p1, p2, p3, i / numSamples));
  }
  return pts;
}

function buildPolyline(ops: Op[], bezierSamples: number): { points: Point[]; cumDist: number[] } {
  const points: Point[] = [];
  const subpathStarts: number[] = [];
  let current: Point = [0, 0];
  for (const op of ops) {
    switch (op.op) {
      case 'move': {
        current = [op.data[0], op.data[1]];
        subpathStarts.push(points.length);
        points.push([...current] as Point);
        break;
      }
      case 'lineTo': {
        current = [op.data[0], op.data[1]];
        points.push([...current] as Point);
        break;
      }
      case 'bcurveTo': {
        const p0: Point = [current[0], current[1]];
        const p1: Point = [op.data[0], op.data[1]];
        const p2: Point = [op.data[2], op.data[3]];
        const p3: Point = [op.data[4], op.data[5]];
        const sampled = sampleBezier(p0, p1, p2, p3, bezierSamples);
        for (let i = 1; i < sampled.length; i++) {
          points.push(sampled[i]);
        }
        current = p3;
        break;
      }
    }
  }

  const cumDist: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    const prevDist = cumDist[i - 1];
    if (subpathStarts.includes(i)) {
      cumDist.push(prevDist);
    } else {
      cumDist.push(prevDist + dist(points[i - 1], points[i]));
    }
  }
  return { points, cumDist };
}

function extractPolylineSegment(
  points: Point[],
  cumDist: number[],
  segStart: number,
  segEnd: number,
): Point[] {
  if (points.length < 2) return [];
  const result: Point[] = [];
  let started = false;
  for (let i = 0; i < points.length - 1; i++) {
    const d0 = cumDist[i];
    const d1 = cumDist[i + 1];
    if (d1 <= segStart || d0 >= segEnd) continue;
    if (d0 === d1) continue;
    if (!started) {
      const t = (segStart - d0) / (d1 - d0);
      result.push(lerp(points[i], points[i + 1], Math.max(0, Math.min(1, t))));
      started = true;
    }
    if (d1 <= segEnd) {
      result.push(points[i + 1]);
    } else {
      const t = (segEnd - d0) / (d1 - d0);
      result.push(lerp(points[i], points[i + 1], Math.max(0, Math.min(1, t))));
      break;
    }
  }
  return result;
}

export interface DashStrokeResult {
  ops: Op[];
  dashCount: number;
  dashIndices: number[];
}

export function opsToDashedStroke(
  ops: Op[],
  dashArray: number[],
  dashOffset: number,
  bezierSamples: number = 20,
): DashStrokeResult {
  if (!dashArray || dashArray.length === 0 || ops.length === 0) {
    return { ops: [], dashCount: 0, dashIndices: [] };
  }

  const { points, cumDist } = buildPolyline(ops, bezierSamples);
  const totalLength = cumDist[cumDist.length - 1];
  if (totalLength <= 0) {
    return { ops: [], dashCount: 0, dashIndices: [] };
  }

  const patternLength = dashArray.reduce((a, b) => a + b, 0);
  if (patternLength <= 0) {
    return { ops: [], dashCount: 0, dashIndices: [] };
  }

  let remainingOffset = ((dashOffset % patternLength) + patternLength) % patternLength;

  const dashes: Point[][] = [];
  const patLen = dashArray.length;
  let pathPos = 0;

  for (let cycle = 0; pathPos < totalLength; cycle++) {
    for (let pi = 0; pi < patLen && pathPos < totalLength; pi++) {
      const segLen = dashArray[pi];
      const isDash = (pi % 2 === 0);

      let effectiveStart = pathPos;
      let effectiveLen = segLen;

      if (remainingOffset > 0) {
        if (remainingOffset >= segLen) {
          remainingOffset -= segLen;
          pathPos += segLen;
          continue;
        }
        effectiveLen = segLen - remainingOffset;
        remainingOffset = 0;
      }

      if (isDash) {
        const dashEnd = Math.min(totalLength, effectiveStart + effectiveLen);
        if (dashEnd > effectiveStart) {
          const seg = extractPolylineSegment(points, cumDist, effectiveStart, dashEnd);
          if (seg.length > 0) {
            dashes.push(seg);
          }
        }
      }

      pathPos += effectiveLen;
    }
  }

  const resultOps: Op[] = [];
  const dashIndices: number[] = [];
  for (const dash of dashes) {
    if (dash.length === 0) continue;
    dashIndices.push(resultOps.length);
    resultOps.push({ op: 'move', data: [dash[0][0], dash[0][1]] });
    for (let i = 1; i < dash.length; i++) {
      resultOps.push({ op: 'lineTo', data: [dash[i][0], dash[i][1]] });
    }
  }

  return { ops: resultOps, dashCount: dashes.length, dashIndices };
}
