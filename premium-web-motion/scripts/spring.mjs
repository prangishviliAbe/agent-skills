#!/usr/bin/env node
// Convert a spring into a CSS linear() easing plus the duration it needs to settle.
// Usage: node spring.mjs [--duration 0.35] [--bounce 0]
//        node spring.mjs --stiffness 300 --damping 30 [--mass 1]      (add --json for data)
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const USAGE = 'Usage: node spring.mjs [--duration seconds] [--bounce 0-0.9] | --stiffness n --damping n [--mass n]  [--json]';

// Perceptual form: duration is the response time, bounce 0 is critically damped.
export function fromBounce({ duration = 0.35, bounce = 0 } = {}) {
  return { mass: 1, stiffness: (2 * Math.PI / duration) ** 2, damping: 4 * Math.PI * (1 - bounce) / duration };
}

// Displacement from 0 to 1 at time t for a spring released from rest.
export function position({ stiffness, damping, mass = 1 }, t) {
  const w = Math.sqrt(stiffness / mass), z = damping / (2 * Math.sqrt(stiffness * mass));
  if (Math.abs(z - 1) < 1e-6) return 1 - Math.exp(-w * t) * (1 + w * t);
  if (z < 1) { const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + (z * w / d) * Math.sin(d * t)); }
  const r = w * Math.sqrt(z * z - 1), a = -z * w + r, b = -z * w - r;
  return 1 - (a * Math.exp(b * t) - b * Math.exp(a * t)) / (a - b);
}

export function toLinear(spring, { settle = 0.002, tolerance = 0.0025 } = {}) {
  const step = 1 / 1000, limit = 10;
  let end = 0;
  for (let t = 0; t <= limit; t += step) if (Math.abs(1 - position(spring, t)) > settle) end = t;
  if (end >= limit - step) throw new Error('This spring does not settle within 10 seconds; raise the damping');
  end = Math.max(end, step * 10);
  const points = Array.from({ length: 201 }, (_, i) => [i / 200, i === 200 ? 1 : position(spring, end * i / 200)]);
  const keep = new Set([0, 200]);
  const simplify = (from, to) => { // Douglas-Peucker on vertical error
    let worst = 0, at = -1;
    for (let i = from + 1; i < to; i += 1) {
      const expected = points[from][1] + (points[to][1] - points[from][1]) * (i - from) / (to - from), error = Math.abs(points[i][1] - expected);
      if (error > worst) { worst = error; at = i; }
    }
    if (worst > tolerance) { keep.add(at); simplify(from, at); simplify(at, to); }
  };
  simplify(0, 200);
  const round = (n, d) => String(Number(n.toFixed(d)));
  const stops = [...keep].sort((a, b) => a - b).map(i => i === 0 ? '0' : i === 200 ? '1' : `${round(points[i][1], 3)} ${round(points[i][0] * 100, 1)}%`);
  const ratio = spring.damping / (2 * Math.sqrt(spring.stiffness * (spring.mass ?? 1)));
  return { easing: `linear(${stops.join(', ')})`, duration: Math.round(end * 1000), dampingRatio: Number(ratio.toFixed(3)), overshoot: Number(Math.max(0, ...points.map(p => p[1] - 1)).toFixed(3)) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const argv = process.argv.slice(2), given = {};
    for (let i = 0; i < argv.length; i += 1) {
      if (argv[i] === '--json') { given.json = true; continue; }
      const key = argv[i].replace(/^--/, ''), value = Number(argv[i += 1]);
      if (!['duration', 'bounce', 'stiffness', 'damping', 'mass'].includes(key) || !Number.isFinite(value) || value < 0) throw new Error(`Bad option --${key}`);
      given[key] = value;
    }
    if ((given.stiffness === undefined) !== (given.damping === undefined)) throw new Error('--stiffness and --damping go together');
    if (given.duration === 0 || given.stiffness === 0 || given.mass === 0 || given.bounce > 0.9) throw new Error('Values must be above zero, and bounce at most 0.9');
    const spring = given.stiffness ? { stiffness: given.stiffness, damping: given.damping, mass: given.mass ?? 1 } : fromBounce(given);
    const result = toLinear(spring);
    if (given.json) console.log(JSON.stringify({ spring, ...result }, null, 2));
    else {
      console.log(`--spring: ${result.easing};\n--spring-duration: ${result.duration}ms;\n`);
      console.log(`/* damping ratio ${result.dampingRatio}, overshoot ${(result.overshoot * 100).toFixed(1)}%${result.overshoot > 0.02 ? '; too lively for menus, dialogs, and text' : ''} */`);
    }
  } catch (error) { console.error(`spring: ${error.message}\n${USAGE}`); process.exitCode = 2; }
}
