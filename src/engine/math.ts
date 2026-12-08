export type V3 = [number, number, number];
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
// Pulse berkecepatan tak-nol di ujung (blend linear+smoothstep): pose tidak
// berhenti total di tiap key (rasa patah-patah v2).
export const pulse = (u: number, a: number, b: number) => { const x = clamp((u - a) / (b - a)); return 0.32 * x + 0.68 * ease(x); };
export const mod = (a: number, b: number) => ((a % b) + b) % b;
// RNG deterministik per indeks (tanpa state) — frame sama = output sama.
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

export interface Cam {eye: V3; look: V3; fov: number; roll: number; w: number; h: number; focal: number; fwd: V3; right: V3; up: V3}
export function makeCam(eye: V3, look: V3, fov: number, roll = 0, w = 1080, h = 1920): Cam {
  const fwd = unit(sub(look, eye));
  let right = unit(cross(fwd, [0, 1, 0]));
  if (len(right) < 0.01) right = [1, 0, 0];
  let up = cross(right, fwd);
  if (roll) {
    const c = Math.cos(roll), s = Math.sin(roll);
    const r2 = add(mul(right, c), mul(up, s));
    const u2 = add(mul(up, c), mul(right, -s));
    right = r2; up = u2;
  }
  return {eye, look, fov, roll, w, h, focal: (h / 2) / Math.tan((fov * Math.PI) / 360), fwd, right, up};
}
// Proyeksi perspektif sejati: [xPx, yPx, depthM]. depth<=0.15 = di belakang kamera.
export function project(cam: Cam, p: V3): [number, number, number] {
  const d = sub(p, cam.eye);
  const z = dot(d, cam.fwd);
  if (z < 0.15) return [-9999, -9999, z];
  return [cam.w / 2 + (dot(d, cam.right) * cam.focal) / z, cam.h / 2 - (dot(d, cam.up) * cam.focal) / z, z];
}
export const pxPerM = (cam: Cam, depth: number) => cam.focal / Math.max(0.15, depth);
