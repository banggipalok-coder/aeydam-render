import {V3, Cam, project, clamp, mix, sub, cross, unit, dot} from './math';

export type RGB = [number, number, number];
export interface Poly {pts: V3[]; c: RGB; e?: number; a?: number} // e=emissive 0..1, a=alpha
export const hex = (s: string): RGB => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
export const shade = (c: RGB, f: number): RGB => [clamp(c[0] * f, 0, 255), clamp(c[1] * f, 0, 255), clamp(c[2] * f, 0, 255)];
const css = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

// Builder mesh prosedural. Setiap frame membangun buffer BARU (anti ghost antar-frame).
export class Mesh {
  polys: Poly[] = [];
  quad(a: V3, b: V3, c: V3, d: V3, col: RGB, e = 0, alpha?: number) { this.polys.push({pts: [a, b, c, d], c: col, e, a: alpha}); return this; }
  tri(a: V3, b: V3, c: V3, col: RGB, e = 0) { this.polys.push({pts: [a, b, c], c: col, e}); return this; }
  // Box berpusat di (x,yBase,z), ukuran w,h,d. ry = rotasi Y radian.
  box(x: number, y: number, z: number, w: number, h: number, d: number, col: RGB, ry = 0, e = 0) {
    const hw = w / 2, hd = d / 2, cs = Math.cos(ry), sn = Math.sin(ry);
    const P = (lx: number, ly: number, lz: number): V3 => [x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs];
    const c = [P(-hw, 0, -hd), P(hw, 0, -hd), P(hw, 0, hd), P(-hw, 0, hd), P(-hw, h, -hd), P(hw, h, -hd), P(hw, h, hd), P(-hw, h, hd)];
    this.quad(c[3], c[2], c[6], c[7], col, e).quad(c[1], c[0], c[4], c[5], shade(col, 0.82), e)
      .quad(c[0], c[3], c[7], c[4], shade(col, 0.9), e).quad(c[2], c[1], c[5], c[6], shade(col, 0.95), e)
      .quad(c[7], c[6], c[5], c[4], shade(col, 1.08), e);
    return this;
  }
  cyl(x: number, y: number, z: number, r: number, h: number, col: RGB, seg = 10, e = 0, rTop?: number) {
    const rt = rTop ?? r;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const f = 0.78 + 0.3 * Math.max(0, Math.cos(a0 - 0.7));
      this.quad([x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r],
        [x + Math.cos(a1) * rt, y + h, z + Math.sin(a1) * rt], [x + Math.cos(a0) * rt, y + h, z + Math.sin(a0) * rt], shade(col, f), e);
      this.tri([x, y + h, z], [x + Math.cos(a0) * rt, y + h, z + Math.sin(a0) * rt], [x + Math.cos(a1) * rt, y + h, z + Math.sin(a1) * rt], shade(col, 1.1), e);
    }
    return this;
  }
  sphere(x: number, y: number, z: number, r: number, col: RGB, e = 0, sy = 1) {
    const lat = 7, lon = 10;
    for (let i = 0; i < lat; i++) {
      const p0 = (i / lat) * Math.PI, p1 = ((i + 1) / lat) * Math.PI;
      for (let j = 0; j < lon; j++) {
        const t0 = (j / lon) * Math.PI * 2, t1 = ((j + 1) / lon) * Math.PI * 2;
        const P = (p: number, t: number): V3 => [x + r * Math.sin(p) * Math.cos(t), y + r * sy * Math.cos(p), z + r * Math.sin(p) * Math.sin(t)];
        const f = 0.72 + 0.42 * Math.max(0, Math.sin(p0) * Math.cos(t0 - 0.7) * 0.6 + Math.cos(p0) * 0.55);
        this.quad(P(p0, t0), P(p0, t1), P(p1, t1), P(p1, t0), shade(col, f), e);
      }
    }
    return this;
  }
  cone(x: number, y: number, z: number, r: number, h: number, col: RGB, seg = 9, e = 0) { return this.cyl(x, y, z, r, h, col, seg, e, 0.01); }
  plane(x: number, y: number, z: number, w: number, d: number, col: RGB, e = 0) {
    return this.quad([x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2], col, e);
  }
  wall(x: number, y: number, z: number, w: number, h: number, col: RGB, e = 0) {
    return this.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], col, e);
  }
}

export interface Light {dir: V3; amb: number; fog: RGB; fogNear: number; fogFar: number}
export function renderMesh(ctx: CanvasRenderingContext2D, cam: Cam, polys: Poly[], light: Light) {
  // Clip Sutherland-Hodgman terhadap near-plane kamera (z>=0.22) SEBELUM
  // proyeksi: poly yang sebagian di belakang kamera tidak lagi menjadi
  // segitiga raksasa ke (-9999,-9999) yang menimpa scene (snap klinik/mirror
  // v2, d_mid sampai 23) dan tidak hilang utuh (pop bidang lantai).
  const NEAR = 0.22;
  const toCam = (pt: V3): V3 => { const d = sub(pt, cam.eye); return [dot(d, cam.right), dot(d, cam.up), dot(d, cam.fwd)]; };
  const clipNear = (pts: V3[]): V3[] => {
    let out = pts.map(toCam);
    const inp = out; out = [];
    for (let i = 0; i < inp.length; i++) {
      const cur = inp[i], prv = inp[(i + inp.length - 1) % inp.length];
      const curIn = cur[2] >= NEAR, prvIn = prv[2] >= NEAR;
      if (curIn !== prvIn) {
        const k = (NEAR - prv[2]) / (cur[2] - prv[2]);
        out.push([prv[0] + (cur[0] - prv[0]) * k, prv[1] + (cur[1] - prv[1]) * k, NEAR]);
      }
      if (curIn) out.push(cur);
    }
    return out;
  };
  const items = polys.map((p) => {
    const clipped = clipNear(p.pts);
    if (clipped.length < 3) return null;
    const scr = clipped.map((c) => [cam.w / 2 + (c[0] * cam.focal) / c[2], cam.h / 2 - (c[1] * cam.focal) / c[2], c[2]] as [number, number, number]);
    const depth = scr.reduce((s2, q) => s2 + q[2], 0) / scr.length;
    return {p, scr, depth};
  }).filter((it): it is NonNullable<typeof it> => it !== null);
  // Pass opaque dulu (centroid depth jauh->dekat), lalu alpha terakhir
  // terurut centroid: kubah kaca/light-pool tidak lagi bertukar urutan
  // dengan poly opaque dan menimpa foreground (occlusion flicker v2).
  const opaque = items.filter((it) => (it.p.a ?? 1) >= 0.999).sort((a, b) => b.depth - a.depth);
  const alpha = items.filter((it) => (it.p.a ?? 1) < 0.999).sort((a, b) => b.depth - a.depth);
  for (const {p, scr, depth} of [...opaque, ...alpha]) {
    const n = unit(cross(sub(p.pts[1], p.pts[0]), sub(p.pts[2], p.pts[0])));
    const lam = light.amb + (1 - light.amb) * Math.abs(dot(n, unit(light.dir)));
    let col = shade(p.c, mix(lam, 1.15, p.e ?? 0));
    const fogT = clamp((depth - light.fogNear) / Math.max(1, light.fogFar - light.fogNear)) * 0.75;
    col = [mix(col[0], light.fog[0], fogT), mix(col[1], light.fog[1], fogT), mix(col[2], light.fog[2], fogT)];
    ctx.beginPath();
    scr.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
    ctx.closePath();
    ctx.fillStyle = css(col, p.a ?? 1);
    ctx.fill();
    // Stroke warna sama menutup celah hairline antar-facet (crawl v2).
    ctx.strokeStyle = css(col, p.a ?? 1); ctx.lineWidth = 1; ctx.stroke();
  }
}
export function skyGradient(ctx: CanvasRenderingContext2D, w: number, h: number, stops: [number, string][]) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}
// Bayangan kontak elips di tanah pada anchor dunia.
export function contactShadow(ctx: CanvasRenderingContext2D, cam: Cam, p: V3, radiusM: number, alpha = 0.34) {
  const [x, y, d] = project(cam, p);
  if (d < 0.2) return;
  const rx = (cam.focal * radiusM) / d;
  const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
  g.addColorStop(0, `rgba(8,12,20,${alpha})`); g.addColorStop(1, 'rgba(8,12,20,0)');
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.3); ctx.translate(-x, -y);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
