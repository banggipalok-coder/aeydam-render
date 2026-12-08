// AEYDAM v3.3: frame-pure CPU triangle rasterizer for browser/Remotion.
//
// The geometry contract is unchanged (16 floats per triangle, material codes
// 1=emissive, -1=glass, -2=paint, -3=road/floor, -4=metal, 0=diffuse), but
// shading is now per-pixel: the raster pass stores albedo, a packed world
// normal, reciprocal depth, material and emission intensity, then a single
// lighting pass evaluates sun/hemisphere/bounce, soft PCF shadows, screen-
// space contact AO, material specular/Fresnel response, wet-road planar
// reflection, layered morning fog and interior window-beam scatter.  A
// separate frame-pure post pass adds restrained bloom/halation, edge AA,
// very subtle chromatic aberration and optional camera motion blur.  All
// scratch buffers live on the raster object and are reused between frames.
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const c01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = t => { t = clamp(t); return t * t * t * (10 + t * (-15 + 6 * t)); };
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const sub = (a, b) => a.map((x, i) => x - b[i]);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = a => { const n = Math.hypot(...a); return a.map(x => x / Math.max(n, 1e-9)); };
export function cameraBasis(eye, target, w, h, fov = 48) {
  const f = unit(sub(target, eye)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f);
  return { eye, f, r, u, focal: h / 2 / Math.tan(fov * Math.PI / 360), w, h };
}
export function project(c, p) {
  const v = sub(p, c.eye), z = dot(v, c.f);
  return [c.w / 2 + c.focal * dot(v, c.r) / z, c.h / 2 - c.focal * dot(v, c.u) / z, z];
}

const SUN = unit([-0.57, 0.72, 0.49]); // morning sun direction (toward the sun)
const NEAR = 0.13;
const pack = (r, g, b) => (0xff000000 | ((b < 0 ? 0 : b > 255 ? 255 : b | 0) << 16) | ((g < 0 ? 0 : g > 255 ? 255 : g | 0) << 8) | (r < 0 ? 0 : r > 255 ? 255 : r | 0)) >>> 0;
const ss = (a, b, x) => { let t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
const packNormal = (nx, ny, nz) =>
  (clamp(Math.round(nx * 127) + 128, 0, 255) |
   (clamp(Math.round(ny * 127) + 128, 0, 255) << 8) |
   (clamp(Math.round(nz * 127) + 128, 0, 255) << 16)) | 0;

// Deterministic integer hash / value noise in world space (no crawling).
function hash2(x, y) {
  let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function valueNoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const h00 = hash2(xi, yi), h10 = hash2(xi + 1, yi);
  const h01 = hash2(xi, yi + 1), h11 = hash2(xi + 1, yi + 1);
  const top = h00 + (h10 - h00) * u, bot = h01 + (h11 - h01) * u;
  return top + (bot - top) * v;
}

function clipNear(poly) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], av = a[2] >= NEAR, bv = b[2] >= NEAR;
    if (av) out.push(a);
    if (av !== bv) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push([mix(a[0], b[0], t), mix(a[1], b[1], t), NEAR]); }
  }
  return out;
}
function clipAboveY(poly, minY) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], av = a[1] >= minY, bv = b[1] >= minY;
    if (av) out.push(a);
    if (av !== bv) { const t = (minY - a[1]) / (b[1] - a[1]); out.push([mix(a[0], b[0], t), minY, mix(a[2], b[2], t)]); }
  }
  return out;
}

// Per-mesh triangle data that never changes between frames (centroid,
// bounding radius, raw normal, albedo, y-extent, packed colour/normals,
// material, ground flag for both normal orientations).  Cached in a
// WeakMap keyed by the mesh array: frame-pure and deterministic, computed
// once per mesh instead of for all ~112k neighbourhood triangles per frame.
const meshCache = new WeakMap();
function meshData(mesh) {
  let d = meshCache.get(mesh);
  if (d) return d;
  const n = mesh.length / 16;
  const f = new Float32Array(n * 12); // mx,my,mz,radius,nx,ny,nz,minY,maxY,alr,alg,alb
  const u = new Uint32Array(n * 3);   // packed colour, packed normal, packed flipped normal
  const b = new Int8Array(n * 2);     // material, ground flags (bit0 no-flip, bit1 flip)
  for (let t = 0, i = 0; t < n; t++, i += 16) {
    const ax = mesh[i], ay = mesh[i + 1], az = mesh[i + 2];
    const bx = mesh[i + 3], by = mesh[i + 4], bz = mesh[i + 5];
    const cx = mesh[i + 6], cy = mesh[i + 7], cz = mesh[i + 8];
    const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3, mz = (az + bz + cz) / 3;
    const o = t * 12;
    f[o] = mx; f[o + 1] = my; f[o + 2] = mz;
    f[o + 3] = Math.sqrt(Math.max(
      (ax - mx) ** 2 + (ay - my) ** 2 + (az - mz) ** 2,
      (bx - mx) ** 2 + (by - my) ** 2 + (bz - mz) ** 2,
      (cx - mx) ** 2 + (cy - my) ** 2 + (cz - mz) ** 2));
    const nx = mesh[i + 12], ny = mesh[i + 13], nz = mesh[i + 14];
    f[o + 4] = nx; f[o + 5] = ny; f[o + 6] = nz;
    f[o + 7] = Math.min(ay, by, cy); f[o + 8] = Math.max(ay, by, cy);
    f[o + 9] = mesh[i + 9]; f[o + 10] = mesh[i + 10]; f[o + 11] = mesh[i + 11];
    u[t * 3] = pack(mesh[i + 9] * 255, mesh[i + 10] * 255, mesh[i + 11] * 255);
    u[t * 3 + 1] = packNormal(nx, ny, nz);
    u[t * 3 + 2] = packNormal(-nx, -ny, -nz);
    b[t * 2] = mesh[i + 15] | 0;
    b[t * 2 + 1] = (ny > 0.68 && my < 0.18 ? 1 : 0) | (-ny > 0.68 && my < 0.18 ? 2 : 0);
  }
  d = { f, u, b, n };
  meshCache.set(mesh, d);
  return d;
}

export function createRaster(w, h, options = {}) {
  const n = w * h;
  return {
    w, h,
    pixels: new Uint32Array(n),          // albedo during raster, final colour after shading
    depth: new Float32Array(n),          // reciprocal depth (0 = sky/background)
    emission: new Uint8Array(n),         // emissive intensity 0..255 (bloom mask)
    surface: new Uint8Array(n),          // 1 = walkable ground plane
    material: new Int8Array(n),
    normal: new Int32Array(n),           // packed world normal
    scratch: options.scratch === false ? null : new Uint32Array(n),
    reflection: null, bloomA: null, bloomB: null, bloomW: 0, bloomH: 0,
  };
}
function ensureScratch(g) {
  if (!g.scratch || g.scratch.length !== g.w * g.h) g.scratch = new Uint32Array(g.w * g.h);
  return g.scratch;
}

function triangle(g, ax, ay, az, bx, by, bz, cx, cy, cz, col, emit, ground, mat, normalPacked, lite = false) {
  const { w, h, pixels, depth, emission, surface, material, normal } = g;
  const minx = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5));
  const maxx = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
  const miny = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5));
  const maxy = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
  if (maxx < minx || maxy < miny) return;
  const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
  if (Math.abs(den) < 1e-7) return;
  const dx = (by - cy) / den, dy = (cx - bx) / den;
  const ex = (cy - ay) / den, ey = (ax - cx) / den;
  const iaz = 1 / az, ibz = 1 / bz, icz = 1 / cz, dzx = dx * (iaz - icz) + ex * (ibz - icz);
  const gx = dx + ex;
  // Scanline spans: bbox iteration tested ~90x the covered pixels on the
  // big ground/facade triangles (187M bbox px vs 6.4M writes, frame 1930).
  // Solve the three barycentric inequalities for the row's x-interval,
  // widen by 1px, and keep the identical per-pixel test inside the span,
  // so coverage is unchanged while outside-span pixels are never visited.
  for (let y = miny; y <= maxy; y++) {
    const aa0 = dx * (minx + 0.5 - cx) + dy * (y + 0.5 - cy);
    const bb0 = ex * (minx + 0.5 - cx) + ey * (y + 0.5 - cy);
    let lo = minx, hi = maxx;
    if (dx > 0) { const t = minx + (-1e-6 - aa0) / dx; if (t > lo) lo = t; }
    else if (dx < 0) { const t = minx + (-1e-6 - aa0) / dx; if (t < hi) hi = t; }
    else if (aa0 < -1e-6) continue;
    if (ex > 0) { const t = minx + (-1e-6 - bb0) / ex; if (t > lo) lo = t; }
    else if (ex < 0) { const t = minx + (-1e-6 - bb0) / ex; if (t < hi) hi = t; }
    else if (bb0 < -1e-6) continue;
    const gg0 = aa0 + bb0;
    if (gx > 0) { const t = minx + (1.000001 - gg0) / gx; if (t < hi) hi = t; }
    else if (gx < 0) { const t = minx + (1.000001 - gg0) / gx; if (t > lo) lo = t; }
    else if (gg0 > 1.000001) continue;
    let x0 = Math.ceil(lo) - 1; if (x0 < minx) x0 = minx;
    let x1 = Math.floor(hi) + 1; if (x1 > maxx) x1 = maxx;
    if (x1 < x0) continue;
    const off = x0 - minx;
    let aa = aa0 + dx * off, bb = bb0 + ex * off;
    let zz = aa * (iaz - icz) + bb * (ibz - icz) + icz;
    let i = y * w + x0;
    for (let x = x0; x <= x1; x++, i++, aa += dx, bb += ex, zz += dzx) {
      if (aa >= -1e-6 && bb >= -1e-6 && aa + bb <= 1.000001 && zz > depth[i]) {
        depth[i] = zz; pixels[i] = col; emission[i] = emit;
        if (!lite) { surface[i] = ground; material[i] = mat; normal[i] = normalPacked; }
      }
    }
  }
}

// Conservative bounding-sphere frustum test in camera space.
function sphereVisible(cx, cy, cz, radius, tanH, tanV) {
  if (cz + radius < NEAR) return false;
  if (cz > NEAR) {
    if (cx + radius < -cz * tanH || cx - radius > cz * tanH) return false;
    if (cy + radius < -cz * tanV || cy - radius > cz * tanV) return false;
  }
  return true;
}

// Soft PCF sample of the static directional shadow atlas.  Returns occlusion
// 0..1; only the direct sun term (and a little sky ambient) is attenuated by
// it, so shadowed areas keep their hemisphere/bounce light instead of going
// flat black.
const PCF = [[0, 0], [-0.94, 0.34], [0.94, -0.34], [-0.34, -0.94], [0.34, 0.94],
             [-0.71, -0.71], [0.71, 0.71], [-0.71, 0.71], [0.71, -0.71]];
// Bilinear-filtered occlusion at one atlas position.  Point-sampled taps
// printed the atlas texel grid onto the road as diamond checker clusters
// at grazing angles (QC frames 115/1930); filtering each tap removes the
// grid while keeping real dappled shadow shapes.
// Interior tap: caller guarantees 0 <= x,y < size-1, so no clamp branches.
function shadowTapIn(sd, size, x, y, zz) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const r0 = y0 * size + x0, r1 = r0 + size;
  let v = (sd[r0] - zz) * 1.30; const o00 = v < 0 ? 0 : v > 1 ? 1 : v;
  v = (sd[r0 + 1] - zz) * 1.30; const o10 = v < 0 ? 0 : v > 1 ? 1 : v;
  v = (sd[r1] - zz) * 1.30; const o01 = v < 0 ? 0 : v > 1 ? 1 : v;
  v = (sd[r1 + 1] - zz) * 1.30; const o11 = v < 0 ? 0 : v > 1 ? 1 : v;
  const top = o00 + (o10 - o00) * fx, bot = o01 + (o11 - o01) * fx;
  return top + (bot - top) * fy;
}
function shadowTap(sd, size, x, y, zz) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const xa = x0 < 0 ? 0 : x0 > size - 1 ? size - 1 : x0;
  const xb = x0 + 1 < 0 ? 0 : x0 + 1 > size - 1 ? size - 1 : x0 + 1;
  const ya = y0 < 0 ? 0 : y0 > size - 1 ? size - 1 : y0;
  const yb = y0 + 1 < 0 ? 0 : y0 + 1 > size - 1 ? size - 1 : y0 + 1;
  const o00 = c01((sd[ya * size + xa] - zz) * 1.30), o10 = c01((sd[ya * size + xb] - zz) * 1.30);
  const o01 = c01((sd[yb * size + xa] - zz) * 1.30), o11 = c01((sd[yb * size + xb] - zz) * 1.30);
  return mix(mix(o00, o10, fx), mix(o01, o11, fx), fy);
}
export function shadowOcclusion(shadow, px, py, pz, radiusTexels = 2.6) {
  if (!shadow || !shadow.data || !shadow.meta) return 0;
  const { r, u, sun, lo, scale, size } = shadow.meta, sd = shadow.data;
  const cx = (px * r[0] + py * r[1] + pz * r[2] - lo[0]) * scale[0];
  const cy = (px * u[0] + py * u[1] + pz * u[2] - lo[1]) * scale[1];
  if (cx < 2 || cy < 2 || cx > size - 3 || cy > size - 3) return 0;
  const zz = px * sun[0] + py * sun[1] + pz * sun[2] + 0.36;
  let occ = 0;
  for (let k = 0; k < PCF.length; k++) {
    occ += shadowTap(sd, size, cx + PCF[k][0] * radiusTexels, cy + PCF[k][1] * radiusTexels, zz);
  }
  return occ / PCF.length;
}

// Ray segment intersected with a sheared rectangular beam volume.  Two
// concentric apertures model soft penumbra; Beer-Lambert transmittance depends
// on path length, with the opaque visible surface as the ray endpoint.  A
// gentle deterministic density variation keeps the shaft from looking like a
// uniform fog slab.
export function beamScatter(a, b, wx, wz, half) {
  return beamScatterS(a[0], a[1], a[2], b[0], b[1], b[2], wx, wz, half);
}
function beamScatterS(ax, ay, az, bx, by, bz, wx, wz, half) {
  const t0 = az - wz, t1 = bz - wz;
  const x0 = ax - 0.43 * t0 - wx, x1 = bx - 0.43 * t1 - wx;
  const y0 = ay + 0.50 * t0, y1 = by + 0.50 * t1;
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  let tau = 0;
  for (let k = 0; k < 2; k++) {
    const pad = k ? 0.22 : 0;
    let lo = 0, hi = 1, d, p, q;
    d = t1 - t0;
    if (Math.abs(d) < 1e-8) { if (t0 < 0 || t0 > 5.8) hi = -1; }
    else { p = (0 - t0) / d; q = (5.8 - t0) / d; lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q)); }
    if (hi > lo) {
      d = x1 - x0;
      if (Math.abs(d) < 1e-8) { if (x0 < -half - pad || x0 > half + pad) hi = -1; }
      else { p = (-half - pad - x0) / d; q = (half + pad - x0) / d; lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q)); }
    }
    if (hi > lo) {
      d = y1 - y0;
      if (Math.abs(d) < 1e-8) { if (y0 < 1.24 - pad || y0 > 2.40 + pad) hi = -1; }
      else { p = (1.24 - pad - y0) / d; q = (2.40 + pad - y0) / d; lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q)); }
    }
    if (hi > lo) tau += (hi - lo) * (k ? 0.024 : 0.082);
  }
  if (tau <= 0) return 0;
  const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const mx = (ax + bx) * 0.5, my = (ay + by) * 0.5, mz = (az + bz) * 0.5;
  const density = 0.93 + 0.11 * Math.sin(mx * 3.1 + my * 4.3 + mz * 2.2);
  return Math.min(0.32, 1 - Math.exp(-tau * length * density));
}

// Environment (sky/ground) reflection colour for a reflected ray.
function envColour(rx, ry, rz, out) {
  const sky = c01(0.5 + ry * 0.85);
  const sunBase = c01((rx * SUN[0] + ry * SUN[1] + rz * SUN[2]) * 0.5 + 0.5);
  const sunAmt = sunBase * sunBase * sunBase;
  // Horizon: warm near the sun azimuth, cool blue-grey away from it; zenith blue.
  const hr = mix(0.66, 0.92, sunAmt), hg = mix(0.74, 0.82, sunAmt), hb = mix(0.80, 0.66, sunAmt);
  out[0] = mix(mix(0.42, hr, 0.72), 0.36, sky * sky);
  out[1] = mix(mix(0.40, hg, 0.72), 0.55, sky * sky);
  out[2] = mix(mix(0.36, hb, 0.72), 0.78, sky * sky);
  return out;
}

// Rough planar reflection: the real scene mirrored across y=0, rendered from
// the same camera at half resolution into a reused buffer (raised from
// one-third: streaks on wet asphalt must stay fine, not blocky).  Triangles
// crossing the water plane are clipped instead of dropped, so car bodies,
// tree trunks and posts reflect down to the road surface.  Reflected
// triangles get a simple sun/hemisphere/emissive shade so headlights and lit
// windows streak brighter than diffuse facades.
// Scalar Sutherland-Hodgman clips into reused scratch buffers (stride-3
// Float64Array, max 6 verts).  The reflection pass previously allocated
// several arrays + closures per reflected triangle per frame.
const polyA = new Float64Array(18), polyB = new Float64Array(18);
function clipPlane(src, n, dst, axis, minV) {
  let m = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, io = i * 3, jo = j * 3;
    const av = src[io + axis] >= minV, bv = src[jo + axis] >= minV;
    if (av) { dst[m * 3] = src[io]; dst[m * 3 + 1] = src[io + 1]; dst[m * 3 + 2] = src[io + 2]; m++; }
    if (av !== bv) {
      const t = (minV - src[io + axis]) / (src[jo + axis] - src[io + axis]);
      dst[m * 3] = src[io] + (src[jo] - src[io]) * t;
      dst[m * 3 + 1] = src[io + 1] + (src[jo + 1] - src[io + 1]) * t;
      dst[m * 3 + 2] = src[io + 2] + (src[jo + 2] - src[io + 2]) * t;
      m++;
    }
  }
  return m;
}

function planarReflection(mesh, c, reuse, roadBox) {
  const w = Math.max(32, Math.round(c.w / 2)), h = Math.max(32, Math.round(c.h / 2));
  const g = (reuse && reuse.w === w && reuse.h === h) ? reuse : createRaster(w, h, { scratch: false });
  g.depth.fill(0); g.emission.fill(0);
  const focal = c.focal * h / c.h, tanH = (w / 2) / focal, tanV = (h / 2) / focal;
  const { eye, f, r, u } = c, env = [0, 0, 0];
  const md = meshData(mesh), mf = md.f, mb = md.b;
  // Reflection is only sampled at wet-road pixels (taps reach ~3px across
  // and ~24px vertically in reflection space), so reflected triangles whose
  // screen bbox misses the road bbox (expanded past the tap reach) can be
  // skipped exactly.
  const bx0 = roadBox ? roadBox[0] * w / c.w - 6 : -1e9;
  const bx1 = roadBox ? roadBox[1] * w / c.w + 6 : 1e9;
  const by0 = roadBox ? roadBox[2] * h / c.h - 28 : -1e9;
  const by1 = roadBox ? roadBox[3] * h / c.h + 28 : 1e9;
  for (let t = 0, i = 0; t < md.n; t++, i += 16) {
    const mat = mb[t * 2];
    if (mat === -3) continue; // road/floor never reflects itself
    const o = t * 12;
    if (mf[o + 8] < 0.015) continue;
    const mx = mf[o], my = mf[o + 1], mz = mf[o + 2];
    if (my < 0.16 && mf[o + 5] > 0.8) continue; // ground-like cap
    // Frustum-cull the mirrored bounding sphere before clipping/projecting.
    const vx = mx - eye[0], vy = -my - eye[1], vz = mz - eye[2];
    const ccx = vx * r[0] + vy * r[1] + vz * r[2];
    const ccy = vx * u[0] + vy * u[1] + vz * u[2];
    const ccz = vx * f[0] + vy * f[1] + vz * f[2];
    if (!sphereVisible(ccx, ccy, ccz, mf[o + 3], tanH, tanV)) continue;
    polyA[0] = mesh[i]; polyA[1] = mesh[i + 1]; polyA[2] = mesh[i + 2];
    polyA[3] = mesh[i + 3]; polyA[4] = mesh[i + 4]; polyA[5] = mesh[i + 5];
    polyA[6] = mesh[i + 6]; polyA[7] = mesh[i + 7]; polyA[8] = mesh[i + 8];
    let n = 3;
    if (mf[o + 7] < 0.015) {
      n = clipPlane(polyA, 3, polyB, 1, 0.015);
      if (n < 3) continue;
      polyA.set(polyB.subarray(0, n * 3));
    }
    // World -> mirrored camera space.
    for (let k = 0; k < n; k++) {
      const qx = polyA[k * 3] - eye[0], qy = -polyA[k * 3 + 1] - eye[1], qz = polyA[k * 3 + 2] - eye[2];
      polyB[k * 3] = qx * r[0] + qy * r[1] + qz * r[2];
      polyB[k * 3 + 1] = qx * u[0] + qy * u[1] + qz * u[2];
      polyB[k * 3 + 2] = qx * f[0] + qy * f[1] + qz * f[2];
    }
    n = clipPlane(polyB, n, polyA, 2, NEAR);
    if (n < 3) continue;
    let sx0 = 1e9, sx1 = -1e9, sy0 = 1e9, sy1 = -1e9;
    for (let k = 0; k < n; k++) {
      const sx = w / 2 + focal * polyA[k * 3] / polyA[k * 3 + 2];
      const sy = h / 2 - focal * polyA[k * 3 + 1] / polyA[k * 3 + 2];
      polyB[k * 3] = sx; polyB[k * 3 + 1] = sy; polyB[k * 3 + 2] = polyA[k * 3 + 2];
      if (sx < sx0) sx0 = sx; if (sx > sx1) sx1 = sx;
      if (sy < sy0) sy0 = sy; if (sy > sy1) sy1 = sy;
    }
    if (sx1 < bx0 || sx0 > bx1 || sy1 < by0 || sy0 > by1) continue;
    let nx = mf[o + 4], ny = -mf[o + 5], nz = mf[o + 6];
    if (nx * (eye[0] - mx) + ny * (eye[1] + my) + nz * (eye[2] - mz) < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const alr = mf[o + 9], alg = mf[o + 10], alb = mf[o + 11];
    const ndl = Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]);
    const hemi = 0.30 + 0.15 * Math.max(0, ny);
    let rr = alr * (hemi + 0.72 * ndl) * 1.05;
    let gg = alg * (hemi + 0.72 * ndl);
    let bb = alb * (hemi + 0.72 * ndl) * 0.96;
    if (mat === -1 || mat === -2 || mat === -4) {
      envColour(nx, ny, nz, env);
      const amt = mat === -1 ? 0.42 : mat === -2 ? 0.22 : 0.34;
      rr = mix(rr, env[0], amt); gg = mix(gg, env[1], amt); bb = mix(bb, env[2], amt);
    }
    let emit = 0;
    if (mat > 0) { rr = Math.min(1.15, alr * 1.5 + 0.12); gg = Math.min(1.1, alg * 1.5 + 0.10); bb = Math.min(1.05, alb * 1.5 + 0.06); emit = 220; }
    const dist = Math.sqrt(vx * vx + vy * vy + vz * vz);
    const fog = Math.min(0.45, 1 - Math.exp(-dist * 0.006));
    rr = mix(rr * 0.88, 0.62, fog); gg = mix(gg * 0.88, 0.72, fog); bb = mix(bb * 0.88, 0.78, fog);
    const col = pack(rr * 255, gg * 255, bb * 255);
    for (let j = 1; j < n - 1; j++) {
      triangle(g, polyB[0], polyB[1], polyB[2],
        polyB[j * 3], polyB[j * 3 + 1], polyB[j * 3 + 2],
        polyB[j * 3 + 3], polyB[j * 3 + 4], polyB[j * 3 + 5], col, emit, 0, mat, 0, true);
    }
  }
  return g;
}

// Sky/background shading, extracted from the lighting loop so the loop
// function stays small enough for the JIT to optimize well (renderWorld
// was ~45KB of bytecode with repeated deopts).  Math unchanged; out =
// [R, G, B, emission] with emission -1 = leave unchanged.
const skyOut = new Float64Array(4);
function shadeSky(dx, dy, dz, outdoor, out) {
  out[3] = -1;
if (outdoor) {
  const e = c01((dy + 0.035) * 2.1);
  const sunDot = dx * SUN[0] + dy * SUN[1] + dz * SUN[2];
  const sunBase = c01(sunDot * 0.5 + 0.5);
  const sunAmt = sunBase * sunBase * sunBase;
  // Layered, low-contrast morning cloud bands (direction-space, stable).
  const az = dx * 2.6 + dz * 1.35;
  let cloud = Math.sin(az * 5.1 + dy * 14.0) * 0.58 + Math.sin(az * 11.7 - dy * 23.0 + 1.7) * 0.42;
  cloud = ss(0.18, 0.85, cloud) * c01((dy + 0.02) * 7) * (1 - c01(dy * 1.6)) * 0.20;
  const horizonWarm = c01(1 - Math.abs(dy) * 6.5) * (0.35 + 0.65 * sunAmt);
  // Deeper zenith + warmer horizon band: pale buildings need a
  // darker, more saturated sky behind them to separate (QC r3
  // frame 1560 blocks dissolved into flat sky/foreground).
  let R = mix(181, 51, e) + cloud * 48 + horizonWarm * 38;
  let G = mix(204, 107, e) + cloud * 43 + horizonWarm * 20;
  let B = mix(225, 165, e) + cloud * 34 - horizonWarm * 14;
  const sd2 = c01(sunDot); const sd4 = sd2 * sd2; const glow = sd4 * sd4 * sd4 * sd4 * sd2 * 46 + ss(0.984, 1.0, sunDot) * 90;
  R += glow; G += glow * 0.82; B += glow * 0.52;
  out[0] = R; out[1] = G; out[2] = B;
  out[3] = c01((sunDot - 0.962) / 0.038) * 175;
} else {
  // Morning street beyond the cabin, in direction space so it stays
  // stable while the camera pushes in: deeper sky, warm horizon,
  // a fogged building skyline with sparse windows, muted road
  // below.  Never the flat grey void of QC frame 2050.
  const e = c01((dy + 0.04) * 2.4);
  // QC r3: sky/foreground around the cabin was flat pale grey.
  // Deeper zenith, warm horizon, sun glow toward frame-left and
  // layered cloud bands give the cliffhanger shot a real morning.
  let R = mix(198, 62, e), G = mix(206, 112, e), B = mix(204, 168, e);
  const horizonWarm = c01(1 - Math.abs(dy + 0.01) * 7.5);
  R += horizonWarm * 48; G += horizonWarm * 24; B -= horizonWarm * 26;
  const sunDot = dx * SUN[0] + dy * SUN[1] + dz * SUN[2];
  const sg = c01(sunDot); const sg4 = sg * sg * sg * sg;
  const glow = sg4 * sg4 * 52 + ss(0.985, 1.0, sunDot) * 80;
  R += glow; G += glow * 0.82; B += glow * 0.5;
  const azc = dx * 2.6 + dz * 1.35;
  let cloud = Math.sin(azc * 5.1 + dy * 14.0) * 0.58 + Math.sin(azc * 11.7 - dy * 23.0 + 1.7) * 0.42;
  cloud = ss(0.18, 0.85, cloud) * c01((dy + 0.02) * 7) * (1 - c01(dy * 1.6)) * 0.22;
  R += cloud * 36; G += cloud * 32; B += cloud * 26;
  // Skyline: pseudo-azimuth u, low building tops from smooth noise
  // so blocks vary in height without screen-space swimming.  Kept
  // heavily fogged and low-contrast — a first pass with a window
  // hash grid read as a pixel mosaic, which is worse than plain.
  const u = dx / (Math.abs(dz) + 0.38);
  const top = 0.008 + 0.055 * valueNoise(u * 1.35 + 14.0, 0.5)
            + 0.024 * valueNoise(u * 3.4 - 6.0, 4.5);
  const building = ss(top + 0.016, top - 0.016, dy) * ss(-0.10, -0.045, dy);
  if (building > 0) {
    const shade = 0.88 + 0.20 * valueNoise(u * 1.8 + 30.0, 8.5);
    let bR = 128 * shade, bG = 146 * shade, bB = 162 * shade;
    // A few soft lit windows: smooth noise threshold, no grid cells.
    const lit = ss(0.84, 0.97, valueNoise(u * 27.0 + 3.0, dy * 72.0 - 2.0))
              * ss(top - 0.008, top - 0.035, dy);
    bR += lit * 15; bG += lit * 10; bB += lit * 2;
    R = mix(R, bR, building * 0.72); G = mix(G, bG, building * 0.72); B = mix(B, bB, building * 0.72);
  }
  const road = ss(-0.055, -0.16, dy);
  // Wet sheen streaks running toward the viewer + warm horizon
  // reflection band: foreground street is modelled, not a wash.
  const sheen = 0.5 + 0.5 * Math.sin(u * 22.0 + Math.sin(dy * 18.0) * 1.6);
  const sheen2 = valueNoise(u * 7.0 + 3.0, dy * 2.2 - 1.0);
  const roadGlow = ss(-0.05, -0.10, dy) * (1 - ss(-0.16, -0.34, dy));
  R = mix(R, 66 + sheen * 16 + sheen2 * 20 + roadGlow * 34, road);
  G = mix(G, 80 + sheen * 17 + sheen2 * 20 + roadGlow * 24, road);
  B = mix(B, 86 + sheen * 16 + sheen2 * 18 + roadGlow * 8, road);
  out[0] = R; out[1] = G; out[2] = B;
  }
}

const roadOut = new Float64Array(7), texOut = new Float64Array(6);
const emitOutArr = new Float64Array(4), glassOut = new Float64Array(5);
const specOut = new Float64Array(3), irrOut = new Float64Array(3);
const occOut = new Float64Array(3), fogOut = new Float64Array(4);
// Lighting sub-shaders extracted from renderWorld's per-pixel loop (same
// math, smaller functions for the JIT; see shadeSky note).
function roadWet(px, pz, rayX, rayZ, ndv, z, out) {
  let f0, roughness, diffuse, specStrength, puddle, damp, roadTex, streakSheen;
// Wet morning asphalt (QC r3 frames 115/1560/1930): foreground was
// a flat grey wash with dotted texture and shard puddles.  Now:
// domain-warped puddles with wide, soft shorelines and a dark damp
// ring; anisotropic sheen streaks elongated along the VIEW
// direction projected on the ground (reflections stretch toward
// the camera, never across it); all fine grain is gated by view
// grazing + distance so nothing prints as dots at grazing angles;
// richer, darker wet albedo so markings/kerb pop against it.
const warpX = valueNoise(px * 0.31 + 4.2, pz * 0.31 - 9.1) - 0.5;
const warpZ = valueNoise(px * 0.31 - 7.7, pz * 0.31 + 3.3) - 0.5;
const qx = px + warpX * 2.6, qz = pz + warpZ * 2.6;
const nBase = valueNoise(qx * 0.46 + 13.7, qz * 0.46 - 7.3);
const nMid = valueNoise(qx * 1.35 - 3.1, qz * 1.35 + 8.4);
const nEdge = valueNoise(px * 2.1 + 21.0, pz * 2.1 - 14.0);
const dampStreak = valueNoise(px * 0.16 - 5.0, pz * 1.25 + 2.0);
// Wheel-track damp bands along the street (road z 8..13.1):
// the foreground lane carries darker, wetter tracks instead of
// one uniform wash (QC r4 frame 1560 bottom half).
const track = (pz > 7.4 && pz < 13.6)
  ? Math.min(1, Math.exp(-((pz - 9.6) ** 2) / 0.22) + Math.exp(-((pz - 11.9) ** 2) / 0.22))
  : 0;
const field = nBase * 0.62 + nMid * 0.26 + dampStreak * 0.12
  + track * 0.075 * (0.6 + 0.4 * nMid);
// Wide smoothstep = soft shoreline, small edge breakup amplitude:
// pools feather into damp asphalt instead of polygon shards.
puddle = ss(0.565, 0.88, field + (nEdge - 0.5) * 0.085);
damp = ss(0.40, 0.74, field) * (1 - puddle);
// View-aligned streak coordinates: u runs toward the camera
// (low frequency = long streaks), v across it (finer breakup).
const gLen = Math.max(0.001, Math.sqrt(rayX * rayX + rayZ * rayZ));
const gvX = rayX / gLen, gvZ = rayZ / gLen;
const uAlong = px * gvX + pz * gvZ, uAcross = -px * gvZ + pz * gvX;
streakSheen = valueNoise(uAlong * 0.26 + 8.0, uAcross * 3.4 - 4.0) * 0.55
            + valueNoise(uAlong * 0.70 - 3.0, uAcross * 8.5 + 11.0) * 0.45;
const roughVar = valueNoise(px * 0.9 + 31.0, pz * 0.9 - 17.0);
roughness = mix(mix(0.84, 0.64, roughVar), 0.20, puddle);
roughness = mix(roughness, 0.42, damp * 0.6);
roughness *= 1 - 0.22 * ss(0.55, 0.9, streakSheen) * (0.35 + 0.65 * damp);
diffuse = 1 - 0.48 * puddle - 0.20 * damp;
specStrength = 0.15 + 0.38 * damp + 0.60 * puddle;
f0 = 0.05;
// Albedo: large repair patchiness + wheel-track darkening along
// the street + grazing-gated grain.  Base is darker/richer than
// r2 so the foreground reads as wet asphalt, not pale concrete.
const patch = valueNoise(px * 0.20 + 9.0, pz * 0.20 - 4.0);
const grainFade = c01(ndv * 2.6) * c01(1 - z / 15);
const grain = valueNoise(px * 8.0 - 12.0, pz * 8.0 + 6.0);
roadTex = 0.74 + 0.20 * patch + 0.07 * (nMid - 0.5)
  + grainFade * 0.040 * (grain - 0.5)
  + grainFade * 0.05 * (nEdge - 0.5)
  + 0.17 * (streakSheen - 0.5) * (0.35 + 0.65 * damp)
  - 0.07 * ss(0.55, 0.9, streakSheen) * damp
  - 0.10 * track * (0.5 + 0.5 * patch);
  out[0]=roughness; out[1]=diffuse; out[2]=specStrength; out[3]=puddle; out[4]=damp; out[5]=roadTex; out[6]=streakSheen;
}

function surfaceTex(mat, outdoor, carEnv, carExt, surf, nx, ny, nz, alR, alG, alB, px, py, pz, z, ndv, rayX, rayZ, roadTex, damp, streakSheen, roughness, specStrength, out) {
// World-space micro variation (distance-faded so it never shimmers).
let tex = 1, tintR = 1, tintG = 1, tintB = 1;
if (mat === -5) {
  // Snow has blue subsurface tint, granular compacted patches, and restrained sparkle.
  const fine = valueNoise(px * 42 + py * 21, pz * 42 - py * 17);
  const coarse = valueNoise(px * 1.7 + py * 3.2, pz * 1.7 - py * 2.4);
  const near = c01(1-z/12);
  tex = 0.91 + 0.10*coarse + (fine-.5)*.075*near;
  tintR=.91; tintG=1.0; tintB=1.12;
  roughness=.68;specStrength=.18+.22*ss(.84,.97,fine)*near;
} else if (mat === -3 && outdoor) {
  tex = roadTex;
  // Warm sun kiss on wet asphalt, cool in damp shade: foreground
  // stops being one neutral grey (QC r3 frame 1560 bottom half).
  tintR = 0.97 + 0.05 * (1 - damp) + 0.03 * (streakSheen - 0.5);
  tintG = 0.99;
  tintB = 1.0 + 0.04 * damp - 0.02 * (streakSheen - 0.5);
} else if (outdoor && surf && ny > 0.68 && alR > 0.60 && alG > 0.56) {
  // Painted markings + pale kerb/sidewalk caps: warm morning white
  // with soft wear, so marka/kerb read crisply against wet asphalt
  // without glowing.  Sidewalk slabs get expansion joints + warm
  // concrete tint; markings stay smooth paint with a faint sheen.
  const isSlab = py > 0.055 && py < 0.22;
  tintR = 1.045; tintG = 1.005; tintB = 0.945;
  const wear = valueNoise(px * 2.4 + 6.0, pz * 2.4 - 8.0);
  tex = 0.925 + 0.06 * wear;
  if (isSlab) {
    const jx = Math.abs(((px / 1.8) % 1 + 1) % 1 - 0.02);
    const jz = Math.abs(((pz / 1.8) % 1 + 1) % 1 - 0.02);
    tex *= 1 - 0.16 * Math.max(ss(0.035, 0.0, jx), ss(0.035, 0.0, jz)) * c01(1 - z / 26);
    tex *= 0.94 + 0.09 * valueNoise(px * 0.5 - 14.0, pz * 0.5 + 9.0);
    roughness = 0.72; specStrength = 0.10;
  } else {
    roughness = 0.48; specStrength = 0.20;
  }
} else if (alG > alR * 1.12 && alG > alB * 1.08 && outdoor) {
  tex = 0.94 + 0.10 * Math.sin(px * 3.1 + py * 2.2) * Math.sin(pz * 2.7 - py * 1.6); // foliage clumping
} else if (mat === 0 && outdoor && z > 5 && Math.abs(ny) < 0.45 && py > 0.7) {
  // Facade treatment (QC r3 frames 115/1560: background wash abu).
  // The low-frequency tint field is QUANTISED into steps so adjacent
  // blocks land on distinct morning hues (warm sand / cool grey /
  // sage / pale brick) instead of one continuous pale gradient;
  // floor-slab shadow lines, panel seams, ground AO and a sun-side
  // top rim give each block modelled depth.  All trim is distance-
  // faded so it never moires, and lit windows stay sparse (glass
  // branch below).
  const bField = valueNoise(px * 0.075 + 40.0, pz * 0.075 - 25.0);
  const bStep = Math.floor(bField * 5) / 4 - 0.5; // -0.5..0.5 in steps
  const bSoft = mix(bStep, bField - 0.5, 0.22);
  tintR = 1 + bSoft * 0.17; tintG = 1 + bSoft * 0.045; tintB = 1 - bSoft * 0.19;
  // Saturation lift for washed-out facade albedo.
  const albLum = alR * 0.30 + alG * 0.55 + alB * 0.15;
  tintR *= 1 + (alR - albLum) * 0.55;
  tintG *= 1 + (alG - albLum) * 0.55;
  tintB *= 1 + (alB - albLum) * 0.55;
  const trimFade = ss(5, 11, z) * (1 - ss(45, 75, z));
  const floorLine = Math.abs(((py / 2.9) % 1 + 1) % 1 - 0.04);
  const slab = 1 - 0.14 * trimFade * ss(0.075, 0.0, floorLine);
  const tangent = px * nz - pz * nx;
  const seamLine = Math.abs(((tangent / 3.6) % 1 + 1) % 1 - 0.03);
  const seam = 1 - 0.075 * trimFade * ss(0.045, 0.0, seamLine);
  const groundAO = 0.86 + 0.14 * ss(0.2, 3.6, py);
  const plaster = 0.978 + 0.042 * valueNoise(px * 1.7 + py * 0.6, pz * 1.7 - py * 0.4);
  tex = slab * seam * groundAO * plaster;
} else if (mat === 0 && outdoor && ny > 0.68 && z > 6) {
  // Distant roofs: patchy weathering so big planes are not one value.
  tex = 0.94 + 0.09 * valueNoise(px * 0.55 - 18.0, pz * 0.55 + 11.0);
} else if (carEnv && surf && py < 0.06) {
  // Street around the car (QC r3 frame 2050 foreground flat dark):
  // now exterior-lit; damp patchiness, view-streak sheen, soft
  // contact shadow under the body, warm morning tint.
  const patch = valueNoise(px * 0.30 + 7.0, pz * 0.30 - 3.0);
  const grain = valueNoise(px * 7.0 - 9.0, pz * 7.0 + 5.0);
  const gLen2 = Math.max(0.001, Math.sqrt(rayX * rayX + rayZ * rayZ));
  const streak = valueNoise((px * rayX + pz * rayZ) / gLen2 * 0.35 + 5.0,
                            (-px * rayZ + pz * rayX) / gLen2 * 2.8 - 2.0);
  tex = 0.92 + 0.20 * patch + c01(ndv * 2.6) * c01(1 - z / 14) * 0.04 * (grain - 0.5);
  tintR = 1.03; tintG = 1.0; tintB = 0.97;
  if (py < 0.035) {
    const fx = Math.max(Math.abs(px) - 0.95, 0), fz = Math.max(Math.abs(pz) - 2.05, 0);
    tex *= 1 - 0.42 * Math.exp(-(fx * fx + fz * fz) * 1.35);
  }
  roughness = 0.46 - 0.16 * ss(0.55, 0.9, streak); specStrength = 0.26 + 0.22 * ss(0.55, 0.9, streak);
} else if (carEnv && !carExt && mat <= 0) {
  // Cabin material palette (QC r3: abu/dark flat, seat/dash/steering
  // must pop).  Zone-based warm recolour of the grey-blue albedo:
  // taupe seat fabric with weave + bolster shading, deep warm dash
  // with a bronze trim band, warm door cards, cream headliner,
  // dark warm carpet/console, leather steering with warm rim.
  const lum = alR * 0.30 + alG * 0.55 + alB * 0.15;
  const grain = valueNoise(px * 6.0 + py * 4.0, pz * 6.0 - py * 3.0);
  tex = 0.97 + 0.05 * grain;
  if (py > 1.30) {
    // Headliner / roof lining: warm cream, never black slab.
    tintR = 1.34; tintG = 1.24; tintB = 1.06;
    tex *= 0.96 + 0.05 * valueNoise(px * 3.0, pz * 3.0);
  } else if (px > -0.68 && px < -0.23 && py > 0.48 && py < 0.98 && pz > -0.06 && pz < 0.42 &&
             alR > alG + 0.04 && lum < 0.55) {
    // Leather bag on the passenger seat (albedo 0.49/0.42/0.32 +
    // 0.31/0.25/0.20, verified in car.bin): the warm cabin tint +
    // daylight patch pushed it to saturated orange (QC r4 frame
    // 2050).  Counter-tint desaturates toward muted cognac; grey
    // seat fabric (alR < alG) and cream stitching (lum > 0.55) are
    // excluded by the zone test, so only the bag (and the small
    // seatbelt webbing inside the same box) is toned.
    tintR = 0.92; tintG = 1.0; tintB = 1.06;
    tex *= 1.0 + 0.05 * grain;
    roughness = 0.62; specStrength = 0.12;
  } else if (pz > -0.20 && py > 0.40 && py < 1.28 && Math.abs(px) > 0.16 && Math.abs(px) < 0.94 && lum > 0.26 &&
             Math.max(alR, alG, alB) - Math.min(alR, alG, alB) < 0.20) {
    if (alR > alG + 0.025 && alG > alB + 0.035 && lum > 0.55) {
      // Cream stitching/piping (albedo 0.71/0.67/0.58): seat tint
      // multiplied its warm ratio until the dashes popped orange.
      // Near-neutral counter-tint + slight darkening keeps the
      // stitch rows readable as thread, not neon (QC r4).
      tintR = 0.94; tintG = 0.98; tintB = 1.02;
      tex *= 0.98 + 0.03 * grain;
      roughness = 0.80; specStrength = 0.04;
    } else {
      // Seat fabric: warm taupe, fine weave, darker bolster edges.
      tintR = 1.17; tintG = 1.01; tintB = 0.84;
      const weave = Math.sin((px + pz) * 160.0) * Math.sin(py * 160.0);
      tex *= 0.945 + 0.014 * weave * c01(1 - z / 6) + 0.04 * (grain - 0.5);
      const bolster = ss(0.62, 0.90, Math.abs(px));
      tex *= 1 - 0.13 * bolster;
      roughness = 0.88; specStrength = 0.045;
    }
  } else if (pz < -0.30 && py > 0.34 && Math.abs(px) < 0.98) {
    // Dashboard: deep warm charcoal; top catches daylight, bronze
    // trim band across the face, soft-touch grain.  QC r4 frame
    // 2050: the right dash end (px 0.79..0.90, side face nx ~ -1)
    // was one dark slab — the trim band only fired on nz > 0.45
    // faces and the side face caught no light patch.  Trim/inlay
    // now wraps the side face and the slab is modelled, not flat.
    tintR = 1.18; tintG = 1.02; tintB = 0.84;
    if (ny > 0.55) { tintR *= 1.14; tintG *= 1.10; tintB *= 1.04; }
    if (Math.abs(nx) > 0.45) { tintR *= 1.28; tintG *= 1.22; tintB *= 1.12; }
    // Stitched leather inlay panel on the dash end.
    if (px > 0.70 && nx < -0.45 && py > 0.54 && py < 0.68 && pz > -0.86 && pz < -0.54) {
      tintR = 1.58; tintG = 1.34; tintB = 1.06;
      roughness = 0.66; specStrength = 0.14;
      const edgeD = Math.min(py - 0.54, 0.68 - py, pz + 0.86, -0.54 - pz);
      tex *= 1 - 0.38 * ss(0.018, 0.0, edgeD); // panel seam shadow
      // Toned stitch rows just inside the top/bottom seams.
      if ((Math.abs(py - 0.558) < 0.008 || Math.abs(py - 0.662) < 0.008) &&
          ((pz * 16) % 1 + 1) % 1 < 0.55) {
        tintR *= 1.10; tintG *= 1.08; tintB *= 1.04; tex *= 1.16;
      }
    }
    // Bronze trim band wraps face + dash end (toned from 1.85 so
    // it reads as satin metal, not another orange pop).
    if (py > 0.695 && py < 0.775 && (nz > 0.45 || (nx < -0.45 && px > 0.70))) {
      tintR = 1.62; tintG = 1.30; tintB = 0.96;
      roughness = 0.34; specStrength = 0.42;
    }
    // Satin pinstripe below the inlay, face + end.
    if (py > 0.505 && py < 0.530 && (nz > 0.45 || (nx < -0.45 && px > 0.70))) {
      tintR = 1.48; tintG = 1.32; tintB = 1.08;
      roughness = 0.40; specStrength = 0.30;
    }
    // Glovebox door seam + handle slot on the cabin face.
    if (nz > 0.45 && px > 0.16 && px < 0.88 && py > 0.38 && py < 0.68) {
      const seamD = Math.min(px - 0.16, 0.88 - px, py - 0.38, 0.68 - py);
      tex *= 1 - 0.40 * ss(0.012, 0.0, seamD);
      if (py > 0.635 && py < 0.660 && px > 0.42 && px < 0.62) tex *= 0.55;
    }
    // Vent slats high on the dash end/face.
    if (py > 0.80 && py < 0.90 && px > 0.52 && (nz > 0.30 || nx < -0.45)) {
      const slat = ((py * 38) % 1 + 1) % 1;
      tex *= slat < 0.45 ? 0.60 : 1.14;
      tintR *= 0.96; tintG *= 1.0; tintB *= 1.05;
      roughness = 0.50; specStrength = 0.20;
    }
    tex *= 0.975 + 0.045 * grain;
  } else if (Math.abs(px) > 0.76 && py > 0.32 && py < 1.02 && pz > -0.95 && pz < 1.30) {
    // Door cards: warm dark with a lighter armrest band.
    tintR = 1.20; tintG = 1.03; tintB = 0.85;
    if (py > 0.60 && py < 0.73) { tintR *= 1.22; tintG *= 1.16; tintB *= 1.08; }
    tex *= 0.97 + 0.05 * grain;
  } else if (py < 0.44) {
    // Carpet / footwell / console base: dark warm, deep in shade.
    tintR = 1.14; tintG = 1.0; tintB = 0.86;
    tex *= 0.94 + 0.08 * grain;
    roughness = 0.92; specStrength = 0.03;
  } else {
    tintR = 1.12; tintG = 1.01; tintB = 0.90;
  }
  // Steering wheel leather + hub: warm dark rim that catches the
  // side patch; slight sheen so the ring reads against the dash.
  const wheelD = Math.sqrt((px - 0.44) * (px - 0.44) + (py - 0.84) * (py - 0.84));
  if (pz > -0.62 && pz < -0.30 && wheelD > 0.10 && wheelD < 0.30) {
    tintR = 1.22; tintG = 1.05; tintB = 0.88;
    roughness = 0.52; specStrength = 0.30;
  }
  if (mat === -4) { tintR *= 1.10; tintG *= 1.03; tintB *= 0.92; } // warm chrome
} else if (mat === 0) {
  tex = 0.99 + 0.018 * valueNoise(px * 0.8 + py * 0.5, pz * 0.8 - py * 0.3);
}
  out[0]=tex; out[1]=tintR; out[2]=tintG; out[3]=tintB; out[4]=roughness; out[5]=specStrength;
}

function shadeEmissive(outdoor, carEnv, carExt, livingEnv, bedroomEnv, px, py, pz, nz, alR, alG, alB, R, G, B, out) {
  let emitOut = 0;
// Emissive surfaces keep their hue, gain a hot core, and register an
// intensity for the bloom pass.  Headlights are the strongest source.
// Display screens (TV/alarm/cluster) are deliberately restrained so
// they never blow out to a blank cyan/white slab.
let intensity = 165;
if (outdoor) intensity = (px > 12.7 && px < 14.3 && py > 0.32 && py < 0.98 && pz > 7.1 && pz < 10.2) ? 255 : 148;
else if (carEnv) intensity = carExt ? 210 : 84;
else if (livingEnv) intensity = 116;
else intensity = 130;
emitOut = intensity;
const boost = livingEnv ? 1.08 : bedroomEnv ? 1.13 : carEnv && !carExt ? 0.92 : 1.16 + (intensity / 255) * 0.58;
const core = carEnv && !carExt ? 0.012 : (intensity / 255) * 0.13;
R = alR * boost + core * (alR > 0.65 ? 1 : 0.42);
G = alG * boost + core * 0.88;
B = alB * boost + core * (alB > 0.65 ? 0.92 : 0.48);
if (carEnv && !carExt) {
  // QC r3: the cluster was one blown white/cyan box behind the
  // steering wheel.  The emissive housing is now dark trim; only
  // the cabin-facing dial face and radio screen glow, drawn
  // procedurally in world space (two dials, ticks, needles at
  // rest, digital window, warning dots) and capped well below
  // blow-out so it stays readable as the cliffhanger detail.
  const face = nz > 0.62 && pz > -0.80;
  if (face && px > 0.14 && px < 0.62 && py > 0.63 && py < 1.00) {
    // Instrument cluster face.
    R = 0.055; G = 0.085; B = 0.125;
    const dial = (cx, cy, rad, needleAng) => {
      const dx = px - cx, dy = py - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > rad * 1.14) return;
      const ang = Math.atan2(dy, dx); // -PI..PI, 0 = +x
      // Dial sweep: 240 degrees, gap at bottom.
      const sweep = ((ang - Math.PI * 0.75) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const inSweep = sweep < Math.PI * 1.34;
      if (dist < rad * 0.96) { R = 0.075; G = 0.115; B = 0.165; }
      if (inSweep && dist > rad * 0.80 && dist < rad * 0.97) {
        const tickPos = sweep / (Math.PI * 1.34) * 12;
        const tickFrac = Math.abs(tickPos - Math.round(tickPos));
        const major = Math.round(tickPos) % 3 === 0;
        if (tickFrac < (major ? 0.10 : 0.06) && dist > rad * (major ? 0.80 : 0.87)) {
          R = 0.82; G = 0.86; B = 0.84;
        } else if (sweep > Math.PI * 1.16 && dist > rad * 0.90) {
          R = 0.78; G = 0.30; B = 0.20; // redline arc
        }
      }
      if (dist > rad * 0.97 && dist < rad * 1.10) { R = 0.55; G = 0.62; B = 0.66; } // bezel ring
      // Needle at rest + hub.
      let dAng = Math.abs(((ang - needleAng) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
      if (dAng < 0.045 && dist > rad * 0.14 && dist < rad * 0.82) { R = 0.92; G = 0.42; B = 0.18; }
      if (dist < rad * 0.15) { R = 0.70; G = 0.74; B = 0.76; }
    };
    dial(0.295, 0.855, 0.108, Math.PI * 0.78);
    dial(0.485, 0.855, 0.088, Math.PI * 0.78);
    // Digital odometer window + warning dots row.
    if (px > 0.315 && px < 0.465 && py > 0.665 && py < 0.715) {
      const seg = valueNoise(px * 220.0, 4.0);
      const on = py > 0.678 && py < 0.702 && seg > 0.38;
      R = on ? 0.55 : 0.10; G = on ? 0.78 : 0.20; B = on ? 0.72 : 0.24;
    }
    if (py > 0.725 && py < 0.752 && px > 0.20 && px < 0.58) {
      const cell = Math.floor((px - 0.20) / 0.047);
      const dx = px - (0.20 + (cell + 0.5) * 0.047), dy = py - 0.738;
      if (dx * dx + dy * dy < 0.00016) {
        if (cell === 1 || cell === 5) { R = 0.85; G = 0.55; B = 0.16; }
        else if (cell === 3) { R = 0.80; G = 0.24; B = 0.18; }
        else { R = 0.16; G = 0.30; B = 0.34; }
      }
    }
    emitOut = 72;
  } else if (face && px >= -0.20 && px <= 0.14 && py > 0.50 && py < 0.90) {
    // Radio / centre screen: dim teal UI, station bars, text lines.
    const u = (px + 0.20) / 0.34, v = (0.90 - py) / 0.40;
    R = mix(0.10, 0.16, u); G = mix(0.24, 0.34, u); B = mix(0.28, 0.36, u);
    if (v > 0.16 && v < 0.30 && u > 0.10 && u < 0.90) {
      const dash = valueNoise(u * 60.0, 7.0);
      if (dash > 0.45) { R = 0.62; G = 0.82; B = 0.80; }
    }
    if (v > 0.44 && v < 0.78 && u > 0.10 && u < 0.90) {
      const bar = Math.floor((u - 0.10) / 0.10);
      const level = 0.25 + 0.65 * hash2(bar, 31);
      if (v > 0.78 - level * 0.34) { R = 0.30; G = 0.72; B = 0.66; }
    }
    if (v > 0.86 && v < 0.90) { R = 0.85; G = 0.66; B = 0.30; }
    emitOut = 64;
  } else {
    // Housing sides/top: dark warm trim with a whisper of glow.
    R = alR * 0.30 + 0.015; G = alG * 0.34 + 0.02; B = alB * 0.38 + 0.025;
    emitOut = 26;
  }
}
if (livingEnv && pz > -2.76 && px > -0.34 && px < 1.24 && py > 0.79 && py < 1.65) {
  // TV front face (x -0.33..1.23, y 0.80..1.64, z -2.731): a real
  // morning-news picture in the raster itself — studio gradient,
  // backdrop panels, presenter silhouette, lower-third + ticker
  // bands, scanlines.  The canvas sceneFX draws the readable ticker
  // text over this; if that layer is ever masked out at an occluder
  // edge, the screen still never reads as blank cyan.
  const u = (px + 0.33) / 1.56, v = (1.64 - py) / 0.84;
  let sr = mix(0.20, 0.38, u) + 0.10 * (1 - v);
  let sg = mix(0.36, 0.52, u) + 0.08 * (1 - v);
  let sb = mix(0.44, 0.56, u) + 0.06 * (1 - v);
  if (u > 0.08 && u < 0.40 && v > 0.10 && v < 0.62) { sr = 0.62; sg = 0.74; sb = 0.75; }
  if (u > 0.47 && u < 0.92 && v > 0.14 && v < 0.62) {
    const bar = Math.floor((u - 0.47) / 0.13);
    const shade = 0.34 + bar * 0.07;
    sr = shade * 0.82; sg = shade * 1.06; sb = shade * 1.12;
  }
  const headD = (u - 0.24) ** 2 / 0.0036 + (v - 0.34) ** 2 / 0.012;
  const bodyD = (u - 0.24) ** 2 / 0.010 + (v - 0.62) ** 2 / 0.030;
  if (headD < 1 || (bodyD < 1 && v > 0.44)) { sr = 0.13; sg = 0.20; sb = 0.26; }
  if (v > 0.72) { sr = 0.11; sg = 0.19; sb = 0.25; }
  if (v > 0.875 && v < 0.90) { sr = 0.82; sg = 0.66; sb = 0.32; }
  if (v > 0.90) { // ticker band: pale glyph-like dashes on dark
    const dash = valueNoise(u * 90, 3.7);
    const glyph = v > 0.925 && v < 0.965 && dash > 0.42 ? 0.55 : 0;
    sr = 0.10 + glyph; sg = 0.16 + glyph * 0.92; sb = 0.20 + glyph * 0.70;
  }
  const scan = 0.96 + 0.04 * Math.sin(py * 160);
  R = sr * scan; G = sg * scan; B = sb * scan;
}
  out[0]=R; out[1]=G; out[2]=B; out[3]=emitOut;
}

function shadeGlass(mat, outdoor, carEnv, f0, fresnel5, ndv, nx, ny, nz, vx, vy, vz, px, py, pz, alR, alG, alB, envAmt, damp, puddle, streakSheen, R, G, B, out) {
  const envC = [0, 0, 0];
  const qNdv = 1 - ndv;
  let emitMax = -1;
const fresnel = f0 + (1 - f0) * fresnel5;
const rvx = 2 * ndv * nx - vx, rvy = 2 * ndv * ny - vy, rvz = 2 * ndv * nz - vz;
if (mat !== 0 || envAmt > 0.045) envColour(rvx, rvy, rvz, envC);
if (mat === -1) {
  if (!outdoor && !carEnv) {
    // Interior window: bright morning sky panel with a warm lower band.
    const grad = c01((py - 1.15) / 1.35);
    const amt = 0.78;
    R = mix(R, mix(0.98, 0.62, grad), amt);
    G = mix(G, mix(0.90, 0.76, grad), amt);
    B = mix(B, mix(0.74, 0.88, grad), amt);
    emitMax = 96;
  } else {
    envAmt = 0.43 + 0.47 * fresnel;
    if (outdoor) {
      // Window contrast (QC r3: panes dissolved into facade wash):
      // darker glass base, per-pane sky-reflection variation so a
      // window grid reads as individual panes catching morning sky
      // at slightly different angles, deep blue-grey in shade.
      const paneVar = hash2(Math.floor((px + pz) * 0.9) + Math.round(alR * 40),
                            Math.floor(py * 1.4) * 13 + Math.round(alB * 40));
      envAmt = 0.16 + 0.34 * fresnel + paneVar * 0.12;
      R *= 0.52; G *= 0.60; B *= 0.72;
      // A small minority of panes glow from inside — the city is
      // empty, so lit windows must stay sparse (QC: jangan ramai).
      const pane = hash2(Math.round(alR * 255) * 3 + Math.round(alG * 255),
                         Math.round(alB * 255) * 5 + Math.floor((px + pz) * 0.45) + Math.floor(py * 0.72) * 17);
      const lit = ss(0.885, 0.99, pane);
      if (lit > 0) {
        const warm = hash2(Math.floor(px * 2.1) + 7, Math.floor(py * 1.7) - 3) > 0.30;
        const glow = lit * 0.21 * (0.55 + 0.45 * ndv);
        R += glow * (warm ? 1 : 0.72); G += glow * (warm ? 0.70 : 0.88); B += glow * (warm ? 0.36 : 1);
        emitMax = Math.round(lit * 50);
      }
    } else if (carEnv) {
      // Cabin glass: morning sky gradient by height, soft diagonal
      // reflection streak, warm horizon low on the pane.  Bright
      // enough to read as daylight glass, capped below blow-out.
      // QC r4 frame 2050: the big flat grey pane behind the seats
      // is the FAR SIDE window (mat -1, px -0.92, py ~1.1), not
      // the windshield backing — so the fogged skyline is painted
      // here too, columns stepping along the pane axis (pz on the
      // side glass, px on the windshield strip), tops inside the
      // visible py band, then env reflection is lowered so the
      // painting survives as a subtle reflection, not a poster.
      const paneU = Math.abs(px) > 0.85 ? pz : px;
      const grad = c01((py - 0.98) / 0.24);
      let pR = mix(0.86, 0.38, grad), pG = mix(0.79, 0.56, grad), pB = mix(0.63, 0.75, grad);
      const col = Math.floor((paneU + 1.0) / 0.30);
      const colFrac = ((paneU + 1.0) / 0.30) % 1;
      const colEdge = ss(0.0, 0.10, colFrac) * ss(1.0, 0.90, colFrac);
      const top = 1.05 + 0.14 * hash2(col, 7);
      const bld = ss(top + 0.022, top - 0.022, py) * ss(0.94, 1.0, py);
      if (bld > 0) {
        const shade = 0.84 + 0.30 * hash2(col, 19);
        const amt = bld * (0.58 + 0.28 * colEdge);
        pR = mix(pR, 0.42 * shade, amt);
        pG = mix(pG, 0.52 * shade, amt);
        pB = mix(pB, 0.61 * shade, amt);
        const roof = ss(top - 0.035, top - 0.010, py) * bld;
        pR = mix(pR, 0.63, roof * 0.42); pG = mix(pG, 0.49, roof * 0.42); pB = mix(pB, 0.37, roof * 0.42);
        const lit = ss(0.88, 0.98, valueNoise(paneU * 30.0 + 3.0, py * 64.0 - 2.0)) * bld;
        pR += lit * 0.12; pG += lit * 0.09; pB += lit * 0.03;
        const canopy = ss(0.55, 0.85, valueNoise(paneU * 5.0 + 9.0, 2.0)) * ss(1.10, 1.02, py) * bld;
        pR = mix(pR, 0.31, canopy * 0.38); pG = mix(pG, 0.43, canopy * 0.38); pB = mix(pB, 0.35, canopy * 0.38);
      }
      R = mix(R, pR, 0.62); G = mix(G, pG, 0.62); B = mix(B, pB, 0.62);
      const streak = ss(0.55, 0.95, Math.sin((px * 1.9 + pz * 2.6 + py * 1.2) * 2.4) * 0.5 + 0.5) * 0.13;
      R += streak; G += streak * 0.96; B += streak * 0.90;
      if (py < 1.0 && pz < -0.45) {
        const dashGlow = 0.13 * c01(1 - py);
        R += dashGlow * 0.45; G += dashGlow * 0.9; B += dashGlow;
      }
      envAmt = 0.30 + 0.32 * fresnel;
    }
    R = mix(R, envC[0] * 1.02, envAmt);
    G = mix(G, envC[1] * 1.03, envAmt);
    B = mix(B, envC[2], envAmt);
  }
} else if (mat === -2) {
  envAmt = 0.22 + 0.44 * fresnel;
  R = mix(R, envC[0], envAmt) + 0.05; G = mix(G, envC[1], envAmt) + 0.035; B = mix(B, envC[2], envAmt) + 0.02;
} else if (mat === -4) {
  envAmt = 0.30 + 0.48 * fresnel;
  const m = Math.max(alR, alG, alB, 0.001);
  R = mix(R, envC[0] * (0.35 + 0.85 * alR / m), envAmt);
  G = mix(G, envC[1] * (0.35 + 0.85 * alG / m), envAmt);
  B = mix(B, envC[2] * (0.35 + 0.85 * alB / m), envAmt);
} else if (mat === -3) {
  // Sky sheen only: capped low so a puddle never becomes a pale
  // ellipse; the readable reflection comes from the planar pass.
  envAmt = outdoor
    ? (0.05 + 0.11 * damp + 0.21 * puddle) * (0.30 + 0.70 * qNdv * qNdv * qNdv)
      * (0.45 + 1.05 * streakSheen)
    : 0.05 + 0.20 * fresnel;
  envAmt = envAmt < 0 ? 0 : envAmt > 0.24 ? 0.24 : envAmt;
  R = mix(R, envC[0], envAmt); G = mix(G, envC[1], envAmt); B = mix(B, envC[2], envAmt);
} else if (envAmt > 0.045) {
  R = mix(R, envC[0], envAmt); G = mix(G, envC[1], envAmt); B = mix(B, envC[2], envAmt);
}
  out[0]=R; out[1]=G; out[2]=B; out[3]=envAmt; out[4]=emitMax;
}

function shadeSpec(mat, outdoor, px, pz, py, ndv, z, nx, ny, nz, vx, vy, vz, roughness, specStrength, shadowOcc, streakSheen, damp, puddle, reflection, surf, x, y, w, h, R, G, B, out) {
  const qNdv = 1 - ndv;
// Sun specular.  Micro-normal perturbation only affects the highlight:
// orange-peel on paint, aggregate sparkle on wet asphalt.
let snx = nx, sny = ny, snz = nz;
if (mat === -3 && outdoor) {
  // Aggregate perturbation, grazing-gated: at grazing view angles
  // isotropic world noise compresses into dotted rows (QC r3), so
  // amplitude fades with ndv and the remaining breakup comes from
  // the view-aligned streak field instead.
  const amp = 0.10 * c01(ndv * 2.8) * c01(1 - z / 18);
  if (amp > 0.004) {
    snx += (valueNoise(px * 6.5 + 15.0, pz * 6.5 - 8.0) - 0.5) * amp;
    snz += (valueNoise(px * 6.5 - 4.0, pz * 6.5 + 19.0) - 0.5) * amp;
  }
}
const hx = vx + SUN[0], hy = vy + SUN[1], hz = vz + SUN[2];
const hLen = Math.max(0.001, Math.sqrt(hx * hx + hy * hy + hz * hz));
const ndh = c01((snx * hx + sny * hy + snz * hz) / hLen);
const exponent = roughness < 0.16 ? 170 : roughness < 0.36 ? 88 : roughness < 0.62 ? 38 : 18;
const specGate = roughness < 0.16 ? 0.72 : roughness < 0.36 ? 0.80 : roughness < 0.62 ? 0.84 : 0.93;
let spec = ndh > specGate ? Math.pow(ndh, exponent) * specStrength * (outdoor ? (1 - 0.85 * shadowOcc) : 0.55) : 0;
// Wet sheen glitter rides the view-aligned streak field: elongated
// sparkle toward the camera on damp/puddle asphalt.
if (mat === -3 && outdoor && spec > 0) spec *= 0.65 + 0.85 * streakSheen;
if (mat === -2 && ndh > 0.90) spec += Math.pow(ndh, 230) * 0.42 * (outdoor ? (1 - 0.85 * shadowOcc) : 0.55); // clearcoat
R += spec * 1.10; G += spec * 0.98; B += spec * 0.78;

// Wet-road planar reflection: vertically smeared taps (roughness blur
// along the reflection direction), strength from puddle mask and
// grazing Fresnel.  Dry asphalt stays almost matte.
if (reflection && mat === -3 && surf && Math.abs(py) < 0.06) {
  const rw = reflection.w, rh = reflection.h;
  const rx0 = x * rw / w, ry0 = y * rh / h;
  const smear = 1 + roughness * 4.4;
  // QC r3: nearest-tap sampling + sign-flip jitter printed shard
  // patches in puddles (frame 115).  Now every tap is bilinear and
  // the horizontal breakup is a continuous sub-texel offset from
  // view-aligned streak noise, so reflections stretch toward the
  // camera as fine vertical streaks with no block edges.
  const jitter = (streakSheen - 0.5) * 3.4;
  let ar = 0, ag = 0, ab = 0, ae = 0, wsum = 0;
  const rDepth = reflection.depth, rPix = reflection.pixels, rEmit = reflection.emission;
  for (let k = 0; k < REFL_TAPS.length; k += 4) {
    let fx = rx0 + REFL_TAPS[k] + jitter * REFL_TAPS[k + 3];
    fx = fx < 0 ? 0 : fx > rw - 1.001 ? rw - 1.001 : fx;
    let fy = ry0 + REFL_TAPS[k + 1] * smear;
    fy = fy < 0 ? 0 : fy > rh - 1.001 ? rh - 1.001 : fy;
    const ix = Math.floor(fx), iy = Math.floor(fy), axf = fx - ix, ayf = fy - iy;
    const j0 = iy * rw + ix;
    let tr = 0, tg = 0, tb = 0, te = 0, tw = 0;
    if (rDepth[j0]) { const wt = (1 - axf) * (1 - ayf), cc = rPix[j0];
      tr += (cc & 255) * wt; tg += ((cc >>> 8) & 255) * wt; tb += ((cc >>> 16) & 255) * wt; te += rEmit[j0] * wt; tw += wt; }
    if (rDepth[j0 + 1]) { const wt = axf * (1 - ayf), cc = rPix[j0 + 1];
      tr += (cc & 255) * wt; tg += ((cc >>> 8) & 255) * wt; tb += ((cc >>> 16) & 255) * wt; te += rEmit[j0 + 1] * wt; tw += wt; }
    if (rDepth[j0 + rw]) { const wt = (1 - axf) * ayf, cc = rPix[j0 + rw];
      tr += (cc & 255) * wt; tg += ((cc >>> 8) & 255) * wt; tb += ((cc >>> 16) & 255) * wt; te += rEmit[j0 + rw] * wt; tw += wt; }
    if (rDepth[j0 + rw + 1]) { const wt = axf * ayf, cc = rPix[j0 + rw + 1];
      tr += (cc & 255) * wt; tg += ((cc >>> 8) & 255) * wt; tb += ((cc >>> 16) & 255) * wt; te += rEmit[j0 + rw + 1] * wt; tw += wt; }
    if (tw <= 0.001) continue;
    const wt = REFL_TAPS[k + 2] / tw;
    ar += tr * wt; ag += tg * wt; ab += tb * wt; ae += te * wt; wsum += REFL_TAPS[k + 2];
  }
  if (wsum > 0) {
    const grazing = qNdv * qNdv * qNdv;
    // Streak reflection: present on damp asphalt, stronger in
    // puddles, modulated by the view-aligned sheen field, always
    // below mirror strength and darkened/desaturated like real
    // wet-asphalt reflection (never a murky pale wash).
    // QC r4 frame 1560: house/lamp reflections drowned in the
    // foreground wash.  Stronger damp/puddle response and much
    // higher streak contrast, less desaturation — but the 0.42
    // cap + vertical smear keep it wet asphalt, never a mirror.
    let strength = (0.035 + 0.17 * damp + 0.38 * puddle) * (0.34 + 0.84 * grazing)
      * (0.52 + 0.95 * streakSheen);
    strength = strength > 0.42 ? 0.42 : strength;
    let rr = ar / wsum / 255, rg = ag / wsum / 255, rb = ab / wsum / 255;
    const rl = rr * 0.30 + rg * 0.55 + rb * 0.15;
    rr = mix(rr, rl, 0.18) * 0.92; rg = mix(rg, rl, 0.18) * 0.95; rb = mix(rb, rl, 0.18) * 1.0;
    R = mix(R, rr, strength);
    G = mix(G, rg, strength);
    B = mix(B, rb, strength);
    const streak = (ae / wsum / 255) * (0.08 + 0.30 * puddle) * (0.4 + 0.6 * grazing)
      * (0.7 + 0.6 * streakSheen);
    R += streak; G += streak * 0.80; B += streak * 0.46;
  }
}
  out[0]=R; out[1]=G; out[2]=B;
}

function shadeIrradiance(outdoor, carEnv, carExt, mat, nx, ny, nz, ao, shadowOcc, contact, wrap, ndlRaw, px, py, pz, winX, winZ, winHalf, out) {
  let irR, irG, irB;
if (outdoor) {
  // QC r3: stronger key / quieter fill so sun-facing and shade facades,
  // kerb faces and tree canopies separate instead of one pale wash.
  const skyAmb = (0.235 + 0.16 * Math.max(0, ny) - 0.05 * Math.max(0, -ny)) * (1 - 0.30 * ao) * (1 - 0.16 * shadowOcc) * (1 - 0.46 * contact);
  const bounce = (0.06 + 0.145 * Math.max(0, -ny) + 0.045 * (1 - Math.abs(ny))) * (1 - 0.34 * ao) * (1 - 0.40 * contact);
  const sun = 0.94 * wrap * (1 - 0.90 * shadowOcc) * (1 - 0.84 * contact);
  irR = skyAmb * 0.87 + bounce * 0.99 + sun * 1.13;
  irG = skyAmb * 0.99 + bounce * 1.02 + sun * 1.04;
  irB = skyAmb * 1.20 + bounce * 1.13 + sun * 0.90;
  // Running car's headlight cones: warm spill on road, kerb and walls
  // ahead of the lamps, with distance and cone falloff (dawn, not night).
  if (false) {
    const dx = px - 13.46;
    for (let lamp = 0; lamp < 2; lamp++) {
      const lz = 8.65 + (lamp ? -0.59 : 0.59);
      const dz = pz - lz, dy = py - 0.65;
      const cone = c01(1 - Math.sqrt(dz * dz + dy * dy * 1.8225) / (0.42 + dx * 0.30));
      if (cone <= 0) continue;
      const facing = c01(0.35 + 0.65 * Math.max(0, -nx * 0.92 + ny * 0.28));
      const att = cone * cone * facing * 0.55 / (1 + dx * dx * 0.16);
      irR += att; irG += att * 0.78; irB += att * 0.42;
    }
  }
} else if (carEnv && carExt) {
  // Exterior in car env: full morning sun/sky/bounce (street, trees,
  // houses, body panels outside the cabin volume).
  const skyAmb = (0.25 + 0.16 * Math.max(0, ny) - 0.05 * Math.max(0, -ny)) * (1 - 0.28 * ao);
  const bounce = (0.06 + 0.14 * Math.max(0, -ny) + 0.045 * (1 - Math.abs(ny))) * (1 - 0.32 * ao);
  const sun = 0.94 * c01((ndlRaw + 0.085) / 1.085);
  irR = skyAmb * 0.86 + bounce * 1.08 + sun * 1.14;
  irG = skyAmb * 0.95 + bounce * 0.94 + sun * 1.03;
  irB = skyAmb * 1.08 + bounce * 0.74 + sun * 0.84;
} else if (carEnv) {
  // Cabin depth (QC r3 frame 2050: abu/dark flat).  Lower ambient for
  // contrast, a real daylight PATCH cast through the windshield
  // aperture (ray from each surface toward the key light, tested
  // against the windshield rectangle, soft penumbra), a second patch
  // through the open side window, warm dome bounce, cavity AO under
  // the dash / in seat creases, and restrained instrument glow.
  // Seat, dashboard and steering must pop as the cliffhanger: the
  // patches land exactly on dash top, console and seat cushions.
  const amb = (0.365 + 0.085 * Math.max(0, ny) - 0.05 * Math.max(0, -ny)) * (1 - 0.46 * ao);
  const bounce = (0.075 + 0.13 * Math.max(0, -ny) + 0.055 * (1 - Math.abs(ny))) * (1 - 0.34 * ao);
  // Windshield daylight patch: key direction toward the glass.
  let patch = 0;
  if (pz > -1.05 && mat <= 0) {
    const tHit = (-1.02 - pz) / -0.76;
    const hx = px - 0.18 * tHit, hy = py + 0.62 * tHit;
    const edge = Math.min(0.80 - Math.abs(hx), hy - 0.96, 1.50 - hy);
    const orient = c01(nx * -0.18 + ny * 0.62 + nz * -0.76 + 0.30);
    patch = ss(-0.10, 0.16, edge) * orient * (1 - 0.50 * ao);
  }
  const day = 0.95 * patch + 0.30 * c01(nx * -0.26 + ny * 0.60 + nz * -0.76) * (0.34 + 0.66 * c01(py / 1.25)) * (1 - 0.45 * ao);
  // Side-window patch (+x aperture): seat flank, door card and the
  // steering rim catch this; the far side stays in shade.
  let sidePatch = 0;
  if (px < 0.96 && mat <= 0) {
    const tHit = (0.94 - px) / 0.82;
    const hz = pz - 0.10 * tHit, hy = py + 0.45 * tHit;
    const edge = Math.min(hz + 0.78, 0.98 - hz, hy - 0.96, 1.48 - hy);
    const orient = c01(nx * 0.82 + ny * 0.45 - nz * 0.10 + 0.22);
    sidePatch = ss(-0.09, 0.15, edge) * orient * (1 - 0.48 * ao);
  }
  const side = 0.52 * sidePatch + 0.16 * c01(nx * 0.92 + ny * 0.24) * (0.35 + 0.65 * c01(py / 1.1)) * (1 - 0.40 * ao);
  const dDome = px * px + (py - 1.38) * (py - 1.38) + (pz - 0.15) * (pz - 0.15);
  const dome = 0.24 * Math.exp(-dDome * 1.05) * c01(0.35 + 0.65 * Math.max(0, -ny + 0.35));
  irR = amb * 0.96 + bounce * 1.06 + day * 1.14 + side * 1.02 + dome * 1.10;
  irG = amb * 1.00 + bounce * 0.97 + day * 1.03 + side * 1.00 + dome * 0.95;
  irB = amb * 1.06 + bounce * 0.84 + day * 0.86 + side * 0.96 + dome * 0.74;
  // Instrument glow as small local lights — restrained so the dial
  // face itself (procedural, below) stays readable, never blown.
  const dCluster = (px - 0.44) * (px - 0.44) + (py - 0.84) * (py - 0.84) + (pz + 0.72) * (pz + 0.72);
  const cluster = 0.20 * Math.exp(-dCluster * 3.4) * c01(0.4 + 0.6 * Math.max(0, nz));
  irR += cluster * 0.45; irG += cluster * 0.90; irB += cluster;
  const dRadio = px * px + (py - 0.64) * (py - 0.64) + (pz + 0.64) * (pz + 0.64);
  const radio = 0.09 * Math.exp(-dRadio * 4.6);
  irR += radio * 0.55; irG += radio * 0.95; irB += radio * 0.85;
  // Cavity AO: footwells, under-dash and seat-base creases fall off
  // into warm darkness; cushions/dash top stay lit (depth, not wash).
  let cavity = 0.78 + 0.22 * c01((py - 0.04) / 0.95);
  if (pz < -0.38 && py < 0.62) cavity *= 0.82;
  if (pz > -0.16 && pz < 0.30 && py < 0.52 && Math.abs(px) > 0.18) cavity *= 0.88;
  irR *= cavity; irG *= cavity; irB *= cavity;
} else {
  // Bedroom / living: warm ambient, floor bounce, and transmitted window
  // sunlight whose patch respects surface orientation and soft edges.
  const amb = (0.44 + 0.10 * Math.max(0, ny) - 0.045 * Math.max(0, -ny)) * (1 - 0.26 * ao) * (0.94 + 0.06 * c01(py / 1.2)) * (1 - 0.44 * contact);
  const bounce = (0.065 + 0.11 * Math.max(0, -ny) + 0.04 * (1 - Math.abs(ny))) * (1 - 0.30 * ao) * (1 - 0.32 * contact);
  irR = amb * 1.03 + bounce * 1.08;
  irG = amb * 0.98 + bounce * 0.94;
  irB = amb * 0.90 + bounce * 0.76;
  const travel = pz - winZ;
  if (travel > 0 && mat <= 0) {
    const edge = Math.min(winHalf - Math.abs(px - 0.43 * travel - winX), py + 0.50 * travel - 1.24, 2.40 - py - 0.50 * travel);
    const patch = ss(-0.05, 0.20, edge) / (1 + travel * 0.11);
    const orient = c01((ndlRaw + 0.35) / 1.35);
    const beam = 0.82 * patch * orient * (1 - 0.55 * contact);
    irR += beam * 1.16; irG += beam * 1.00; irB += beam * 0.74;
    // Gentle secondary bounce off the sun patch onto facing surfaces.
    const fill = 0.10 * patch * c01(-ndlRaw);
    irR += fill; irG += fill * 0.88; irB += fill * 0.66;
  }
}
  out[0]=irR; out[1]=irG; out[2]=irB;
}

function rasterPass(g, mesh, c, outdoor) {
  const { w, h, surface, material } = g;
  const { eye, f, r, u, focal } = c;
  const tanH = (w / 2) / focal, tanV = (h / 2) / focal;
// --- Raster pass: albedo + packed normal + material + reciprocal depth ---
const md = meshData(mesh), mf = md.f, mu = md.u, mb = md.b;
const hw = w / 2, hh = h / 2;
for (let t = 0, i = 0; t < md.n; t++, i += 16) {
  const o = t * 12;
  const mx = mf[o], my = mf[o + 1], mz = mf[o + 2];
  const ex = mx - eye[0], ey = my - eye[1], ez = mz - eye[2];
  const ccx = ex * r[0] + ey * r[1] + ez * r[2];
  const ccy = ex * u[0] + ey * u[1] + ez * u[2];
  const ccz = ex * f[0] + ey * f[1] + ez * f[2];
  if (!sphereVisible(ccx, ccy, ccz, mf[o + 3], tanH, tanV)) continue;
  const flip = mf[o + 4] * (eye[0] - mx) + mf[o + 5] * (eye[1] - my) + mf[o + 6] * (eye[2] - mz) < 0;
  const mat = mb[t * 2];
  const col = mu[t * 3];
  const ground = (mb[t * 2 + 1] >> (flip ? 1 : 0)) & 1;
  const np = mu[t * 3 + (flip ? 2 : 1)];
  const emit = mat > 0 ? 190 : 0;
  const aex = mesh[i] - eye[0], aey = mesh[i + 1] - eye[1], aez = mesh[i + 2] - eye[2];
  const bex = mesh[i + 3] - eye[0], bey = mesh[i + 4] - eye[1], bez = mesh[i + 5] - eye[2];
  const cex = mesh[i + 6] - eye[0], cey = mesh[i + 7] - eye[1], cez = mesh[i + 8] - eye[2];
  const azc = aex * f[0] + aey * f[1] + aez * f[2];
  const bzc = bex * f[0] + bey * f[1] + bez * f[2];
  const czc = cex * f[0] + cey * f[1] + cez * f[2];
  if (azc >= NEAR && bzc >= NEAR && czc >= NEAR) {
    triangle(g,
      hw + focal * (aex * r[0] + aey * r[1] + aez * r[2]) / azc, hh - focal * (aex * u[0] + aey * u[1] + aez * u[2]) / azc, azc,
      hw + focal * (bex * r[0] + bey * r[1] + bez * r[2]) / bzc, hh - focal * (bex * u[0] + bey * u[1] + bez * u[2]) / bzc, bzc,
      hw + focal * (cex * r[0] + cey * r[1] + cez * r[2]) / czc, hh - focal * (cex * u[0] + cey * u[1] + cez * u[2]) / czc, czc,
      col, emit, ground, mat, np);
  } else {
    polyA[0] = aex * r[0] + aey * r[1] + aez * r[2]; polyA[1] = aex * u[0] + aey * u[1] + aez * u[2]; polyA[2] = azc;
    polyA[3] = bex * r[0] + bey * r[1] + bez * r[2]; polyA[4] = bex * u[0] + bey * u[1] + bez * u[2]; polyA[5] = bzc;
    polyA[6] = cex * r[0] + cey * r[1] + cez * r[2]; polyA[7] = cex * u[0] + cey * u[1] + cez * u[2]; polyA[8] = czc;
    const n = clipPlane(polyA, 3, polyB, 2, NEAR);
    if (n < 3) continue;
    for (let j = 1; j < n - 1; j++) {
      triangle(g,
        hw + focal * polyB[0] / polyB[2], hh - focal * polyB[1] / polyB[2], polyB[2],
        hw + focal * polyB[j * 3] / polyB[j * 3 + 2], hh - focal * polyB[j * 3 + 1] / polyB[j * 3 + 2], polyB[j * 3 + 2],
        hw + focal * polyB[j * 3 + 3] / polyB[j * 3 + 5], hh - focal * polyB[j * 3 + 4] / polyB[j * 3 + 5], polyB[j * 3 + 5],
        col, emit, ground, mat, np);
    }
  }
}

// Wet-road screen bbox (reflection sampling region) for exact culling in
// the reflection pass.
let roadBox = null;
if (outdoor) {
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) {
      if (surface[i] && material[i] === -3) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
  }
  if (x1 >= 0) roadBox = [x0, x1, y0, y1];
}
  return roadBox;
}

function shadeOcclusion(g, i, x, y, aoR, mat, surf, z, ndv, px, py, pz, actor, outdoor, shData, shR, shU, shSun, shLo, shScale, shSize, out) {
  const { w, h, depth } = g;
// Screen-space contact AO: nearer neighbours occlude ambient light.
// Depth-ratio gated and capped, so it reads as contact darkening at
// creases rather than a cartoon outline.
let ao = 0;
if (x > aoR && x < w - aoR - 1 && y > aoR && y < h - aoR - 1 && mat <= 0) {
  const q0 = depth[i - aoR], q1 = depth[i + aoR], q2 = depth[i - aoR * w], q3 = depth[i + aoR * w];
  if (q0) ao += c01((q0 * z - 1) * 3.1);
  if (q1) ao += c01((q1 * z - 1) * 3.1);
  if (q2) ao += c01((q2 * z - 1) * 3.1);
  if (q3) ao += c01((q3 * z - 1) * 3.1);
  ao = Math.min(1, ao * 0.42);
}

// Actor contact + directional shadow on the ground plane.  A tight,
// dark core directly under the feet plus a wider soft penumbra: the
// billboard must sit IN the ground, not hover over it (QC frame 1930
// read as a sticker partly because this grounding was too faint).
let contact = 0;
if (actor && surf) {
  // QC r3: the core hid under the billboard and the visible penumbra
  // was too faint, so the actor floated (frames 1560/1930/60).  Now a
  // tight near-black core under the shoes, a broad warm penumbra that
  // extends well past the silhouette, and a longer directional cast
  // along the sun-shadow axis; contact also attenuates specular/env/
  // reflection below so wet sheen cannot wash the grounding away.
  const dx = (px - actor.point[0]) / 0.26, dz = (pz - actor.point[2]) / 0.185;
  const ds = dx * dx + dz * dz;
  if (ds < 10) contact = Math.max(contact, 0.90 * Math.exp(-ds * 1.35));
  const wx = (px - actor.point[0]) / 0.72, wz = (pz - actor.point[2]) / 0.52;
  const ws = wx * wx + wz * wz;
  if (ws < 8) contact = Math.max(contact, 0.46 * Math.exp(-ws * 0.92));
  if (outdoor) {
    const vx2 = px - actor.point[0], vz2 = pz - actor.point[2];
    const along = vx2 * 0.758 - vz2 * 0.652, perp = vx2 * 0.652 + vz2 * 0.758;
    if (along > -0.15 && along < 2.6) {
      const sigma = 0.15 + 0.24 * Math.max(0, along / 2.6);
      const head = ss(-0.15, 0.22, along);
      contact = Math.max(contact, 0.68 * head * Math.exp(-perp * perp / (2 * sigma * sigma)) * (1 - Math.max(0, along) / 2.85));
    }
  }
}

let shadowOcc = 0;
if (shData && mat <= 0) {
  const scx = (px * shR[0] + py * shR[1] + pz * shR[2] - shLo[0]) * shScale[0];
  const scy = (px * shU[0] + py * shU[1] + pz * shU[2] - shLo[1]) * shScale[1];
  if (scx > 2 && scy > 2 && scx < shSize - 3 && scy < shSize - 3) {
    const szz = px * shSun[0] + py * shSun[1] + pz * shSun[2] + 0.36;
    // Grazing-angle PCF (QC r3 frames 115/1930): tree dapple texels
    // stretched into dotted diagonal rows across the foreground road.
    // The filter radius now grows with view grazing (ndv -> 0 on the
    // road plane) and distance, with a 9-tap disc, so foliage shadow
    // melts into soft morning dapple while building/tree trunk shadow
    // shapes (much larger than the radius) survive intact.
    const graze = surf ? c01(1 - ndv * 1.85) : c01(1 - ndv * 1.4) * 0.4;
    const rad = (surf ? 4.6 : 2.7) + Math.min(4.2, z * 0.09) + graze * 9.0;
    const r94 = rad * 0.94, r71 = rad * 0.71, r34 = rad * 0.34;
    let occ;
    if (scx - r94 >= 0 && scx + r94 < shSize - 1 && scy - r94 >= 0 && scy + r94 < shSize - 1) {
      occ = shadowTapIn(shData, shSize, scx, scy, szz) * 2
        + shadowTapIn(shData, shSize, scx - r94, scy + r34, szz)
        + shadowTapIn(shData, shSize, scx + r94, scy - r34, szz)
        + shadowTapIn(shData, shSize, scx - r34, scy - r94, szz)
        + shadowTapIn(shData, shSize, scx + r34, scy + r94, szz)
        + shadowTapIn(shData, shSize, scx - r71, scy - r71, szz)
        + shadowTapIn(shData, shSize, scx + r71, scy + r71, szz)
        + shadowTapIn(shData, shSize, scx - r71, scy + r71, szz)
        + shadowTapIn(shData, shSize, scx + r71, scy - r71, szz);
    } else {
      occ = shadowTap(shData, shSize, scx, scy, szz) * 2;
      for (let k = 1; k < PCF.length; k++) {
        occ += shadowTap(shData, shSize, scx + PCF[k][0] * rad, scy + PCF[k][1] * rad, szz);
      }
    }
    shadowOcc = occ / (PCF.length + 1);
    if (py < 0.35 && ((px>-5.4&&px<1.2&&pz>-11&&pz<-6.4)||(px>0.1&&px<6.6&&pz>-21&&pz<-16.4)||(px>-5.4&&px<1.2&&pz>-33&&pz<-28.4))) shadowOcc *= 0.12;
    // Compress residual dapple contrast at grazing: the road keeps a
    // soft shadow wash, never a dotted texture.
    if (graze > 0.02) shadowOcc = mix(shadowOcc, 0.34, graze * 0.24);
  }
}
  out[0]=ao; out[1]=contact; out[2]=shadowOcc;
}

function shadeFog(isWindshield, outdoor, carExt, bedroomEnv, livingEnv, px, py, pz, z, fresnel5, eye, rayX, rayY, rayZ, invLen, winX, winZ, winHalf, R, G, B, out) {
  let emitMax = -1;
if (isWindshield) {
  // Windshield morning glass (QC r3: hitam pekat).  The geometry is a
  // dark backing pane, so the renderer paints what the driver would
  // see: warm horizon + fogged skyline low, blue morning sky above,
  // a diagonal reflection streak and dashboard reflection at the
  // base.  Values stay in a readable mid range — daylight, not a
  // white blow-out and never black.
  const grad = c01((py - 0.94) / 0.58);
  let wR = mix(0.92, 0.30, grad), wG = mix(0.84, 0.52, grad), wB = mix(0.66, 0.78, grad);
  // Warm horizon band just above the dash line.
  const horizon = Math.exp(-((py - 1.06) ** 2) / 0.004) * 0.10;
  wR += horizon; wG += horizon * 0.62; wB += horizon * 0.28;
  // QC r4 frame 2050: skyline tops sat at py ~1.10-1.27, mostly
  // hidden behind dash/wheel, leaving flat grey sky.  Tops now
  // step through the visible pane band as quantised building
  // columns (soft edges, per-column shade, warm roofline) so the
  // glass reads as a morning street, still fogged and quiet.
  const col = Math.floor((px + 0.95) / 0.24);
  const colFrac = ((px + 0.95) / 0.24) % 1;
  const colEdge = ss(0.0, 0.10, colFrac) * ss(1.0, 0.90, colFrac);
  const top = 1.14 + 0.16 * hash2(col, 7) + 0.04 * valueNoise(px * 3.8 - 5.0, 8.0);
  const bld = ss(top + 0.030, top - 0.030, py) * ss(0.90, 0.97, py);
  if (bld > 0) {
    const shade = 0.82 + 0.32 * hash2(col, 19);
    const amt = bld * (0.60 + 0.28 * colEdge);
    wR = mix(wR, 0.40 * shade, amt);
    wG = mix(wG, 0.50 * shade, amt);
    wB = mix(wB, 0.60 * shade, amt);
    const roof = ss(top - 0.045, top - 0.012, py) * bld;
    wR = mix(wR, 0.62, roof * 0.45); wG = mix(wG, 0.48, roof * 0.45); wB = mix(wB, 0.36, roof * 0.45);
    const lit = ss(0.88, 0.98, valueNoise(px * 30.0 + 3.0, py * 64.0 - 2.0)) * bld;
    wR += lit * 0.12; wG += lit * 0.09; wB += lit * 0.03;
    // Low tree/roof silhouettes in front of the blocks.
    const canopy = ss(0.55, 0.85, valueNoise(px * 5.0 + 9.0, 2.0)) * ss(1.14, 1.04, py) * bld;
    wR = mix(wR, 0.30, canopy * 0.40); wG = mix(wG, 0.42, canopy * 0.40); wB = mix(wB, 0.34, canopy * 0.40);
  }
  const streak = ss(0.62, 0.97, Math.sin((px * 2.3 + py * 1.5) * 2.2) * 0.5 + 0.5) * 0.11
    + ss(0.88, 0.99, Math.sin((px * 3.1 - py * 1.1 + 1.7) * 2.6) * 0.5 + 0.5) * 0.07;
  const dashRefl = ss(1.08, 0.94, py) * 0.20;
  wR += streak + dashRefl * 0.5; wG += streak * 0.97 + dashRefl * 0.85; wB += streak * 0.92 + dashRefl;
  const edgeGlow = fresnel5 * 0.20;
  R = wR + edgeGlow; G = wG + edgeGlow; B = wB + edgeGlow * 0.95;
  emitMax = 42;
}

// Layered morning fog: denser near the ground, warmer toward the sun.
if (outdoor) {
  const avgH = Math.max(0, (eye[1] + py) * 0.5);
  let density = 0.0038 + 0.0075 * Math.exp(-avgH * 0.50);
  density *= 1 + 0.16 * Math.exp(-Math.abs(py - 1.15) * 0.85);
  // Aerial perspective that actually separates depth planes: near
  // street stays clear, distant blocks step back into cooler haze
  // (frame 1560 foreground/midground/background were one value).
  density *= 1 + 0.72 * ss(13, 46, z);
  const fogX = z * density * 1.12;
  const fog = Math.min(0.62, fogX / (1 + fogX));
  const sunBase = c01((rayX * invLen * SUN[0] + rayY * invLen * SUN[1] + rayZ * invLen * SUN[2]) * 0.5 + 0.5);
  const sunAmt = sunBase * sunBase;
  // Cooler, deeper aerial colour away from the sun: distant blocks
  // step back as blue silhouettes against the sky instead of washing
  // to the same pale value as the foreground (QC r3).
  R = mix(R, mix(0.47, 0.90, sunAmt), fog);
  G = mix(G, mix(0.59, 0.81, sunAmt), fog);
  B = mix(B, mix(0.72, 0.64, sunAmt), fog);
} else if (carExt) {
  // Aerial perspective for the street/skyline around the cabin.
  const fog = Math.min(0.34, (z * 0.020) / (1 + z * 0.020));
  R = mix(R, 0.72, fog); G = mix(G, 0.76, fog); B = mix(B, 0.76, fog);
} else {
  const fog = Math.min(0.038, z * 0.0045);
  R = mix(R, 0.88, fog); G = mix(G, 0.84, fog); B = mix(B, 0.76, fog);
  if (bedroomEnv || livingEnv) {
    const scatter = beamScatterS(eye[0], eye[1], eye[2], px, py, pz, winX, winZ, winHalf);
    R = mix(R, 1.0, scatter); G = mix(G, 0.91, scatter); B = mix(B, 0.70, scatter);
  }
}
  out[0]=R; out[1]=G; out[2]=B; out[3]=emitMax;
}

export function renderWorld(g, mesh, c, env, shadow, actor) {
  const { w, h, pixels, depth, emission, surface, material, normal } = g;
  depth.fill(0); emission.fill(0); surface.fill(0); material.fill(0);
  const outdoor = env === 'neighborhood';
  const carEnv = env === 'car', livingEnv = env === 'living', bedroomEnv = env === 'bedroom';
  const { eye, f, r, u, focal } = c;
  const tanH = (w / 2) / focal, tanV = (h / 2) / focal;

  const roadBox = rasterPass(g, mesh, c, outdoor);
  const reflection = outdoor && roadBox ? planarReflection(mesh, c, g.reflection, roadBox) : null;
  if (reflection) g.reflection = reflection;

  // --- Lighting pass (also fills sky/background only where depth is empty) ---
  const invFocal = 1 / focal;
  const aoR = w >= 900 ? 3 : 2;
  const winX = bedroomEnv ? -0.9 : -2.55;
  const winZ = bedroomEnv ? -2.35 : -3.06;
  const winHalf = bedroomEnv ? 0.82 : 1.04;
  const shMeta = outdoor && shadow ? shadow.meta : null;
  const shData = shMeta ? shadow.data : null;
  const shR = shMeta ? shMeta.r : null, shU = shMeta ? shMeta.u : null, shSun = shMeta ? shMeta.sun : null;
  const shLo = shMeta ? shMeta.lo : null, shScale = shMeta ? shMeta.scale : null, shSize = shMeta ? shMeta.size : 0;

  const stepX = invFocal * r[0], stepY = invFocal * r[1], stepZ = invFocal * r[2];
  const xStart = (0.5 - w / 2) * invFocal;
  for (let y = 0; y < h; y++) {
    const yy = (h / 2 - y - 0.5) * invFocal;
    let rayX = f[0] + yy * u[0] + xStart * r[0];
    let rayY = f[1] + yy * u[1] + xStart * r[1];
    let rayZ = f[2] + yy * u[2] + xStart * r[2];
    for (let x = 0, i = y * w; x < w; x++, i++, rayX += stepX, rayY += stepY, rayZ += stepZ) {
      const invLen = 1 / Math.sqrt(rayX * rayX + rayY * rayY + rayZ * rayZ);
      const iz = depth[i];

      if (!iz) {
        // Sky / background, evaluated only for uncovered pixels.
        if (outdoor || carEnv) {
          shadeSky(rayX * invLen, rayY * invLen, rayZ * invLen, outdoor, skyOut);
          pixels[i] = pack(skyOut[0], skyOut[1], skyOut[2]);
          if (skyOut[3] >= 0) emission[i] = skyOut[3];
        } else {
          const t = y / h;
          pixels[i] = pack(mix(226, 196, t), mix(216, 184, t), mix(198, 164, t));
        }
        continue;
      }

      const z = 1 / iz;
      const px = eye[0] + rayX * z, py = eye[1] + rayY * z, pz = eye[2] + rayZ * z;
      const alb = pixels[i];
      let alR = (alb & 255) * 0.00392157, alG = ((alb >>> 8) & 255) * 0.00392157, alB = ((alb >>> 16) & 255) * 0.00392157;
      const np = normal[i];
      const nx = ((np & 255) - 128) * 0.007874, ny = (((np >>> 8) & 255) - 128) * 0.007874, nz = (((np >>> 16) & 255) - 128) * 0.007874;
      let mat = material[i];
      const surf = surface[i];
      if(g.winterRoad && mat===-3 && surf && py<.11){
        // continuous compacted snow in world space. Wavy, feathered tyre ruts, not rectangular panels.
        const n=valueNoise(px*1.8,pz*.48), n2=valueNoise(px*6.1,pz*5.1);
        const drift=.15*Math.sin(pz*.35)+.16*(n-.5);
        const dist=Math.min(Math.abs(px+2.65+drift),Math.abs(px+1.15+drift),Math.abs(px-1.15-drift),Math.abs(px-2.65-drift));
        const edge=ss(.22,.64,dist+(n-.5)*.32);
        const cover=c01(edge*(.86+.14*n2));
        alR=mix(alR,.79,cover);alG=mix(alG,.88,cover);alB=mix(alB,.94,cover);
        if(cover>.58)mat=-5;
      } else if(g.winterRoad && py<.34 && ((alR>.42 && alR>alG*1.04 && alG>alB*1.22) || (alR>.72 && alG>.72 && alB>.72 && mat!==-5))){
        // Painted markings (yellow centre line, zebra) buried under snowfall:
        // only a faint ghost of the paint survives, feet no longer sliced by it.
        alR=mix(alR,.81,.93);alG=mix(alG,.89,.93);alB=mix(alB,.95,.93);mat=-5;
      }
      const vx = -rayX * invLen, vy = -rayY * invLen, vz = -rayZ * invLen; // toward camera
      let ndv = nx * vx + ny * vy + nz * vz; ndv = ndv < 0.015 ? 0.015 : ndv > 1 ? 1 : ndv;
      const ndlRaw = nx * SUN[0] + ny * SUN[1] + nz * SUN[2];
      // Tighter wrap outdoors: facade planes facing toward/away from the
      // morning sun must separate instead of washing into one pale value.
      const wrapAmt = outdoor ? 0.085 : 0.20;
      const wrap = c01((ndlRaw + wrapAmt) / (1 + wrapAmt));

      shadeOcclusion(g, i, x, y, aoR, mat, surf, z, ndv, px, py, pz, actor, outdoor, shData, shR, shU, shSun, shLo, shScale, shSize, occOut);
      const ao = occOut[0], contact = occOut[1], shadowOcc = occOut[2];
      // Car-env classification (QC r3 frame 2050): the street, trees and
      // houses around the cabin were lit with cabin ambient + footwell
      // multiplier, hence flat dark foreground/skyline.  Exterior surfaces
      // get the outdoor morning model; only true cabin surfaces get the
      // interior model.  The dark backing pane behind the windshield glass
      // (mat0, facing the cabin) is flagged for a morning-glass override.
      const carExt = carEnv && (pz < -1.75 || px > 1.12 || px < -1.12 || py > 1.66 ||
        (surf && py < 0.06 && (Math.abs(px) > 0.95 || pz < -1.55 || pz > 1.72)));
      const isWindshield = carEnv && mat === 0 && alR < 0.22 && nz > 0.68 && ny < -0.32 && pz < -0.88 && py > 0.92;

      shadeIrradiance(outdoor, carEnv, carExt, mat, nx, ny, nz, ao, shadowOcc, contact, wrap, ndlRaw, px, py, pz, winX, winZ, winHalf, irrOut);
      const irR = irrOut[0], irG = irrOut[1], irB = irrOut[2];
      // Material response.
      const qNdv = 1 - ndv, qNdv2 = qNdv * qNdv, fresnel5 = qNdv2 * qNdv2 * qNdv;
      let diffuse = 1, roughness = 0.82, specStrength = 0.035, f0 = 0.04, envAmt = 0.03 + 0.10 * fresnel5;
      let puddle = 0, damp = 0, roadTex = 1, streakSheen = 0;
      if (mat === -1) { diffuse = 0.50; roughness = 0.10; specStrength = 0.85; f0 = 0.10; }
      else if (mat === -2) { diffuse = 0.86; roughness = 0.34; specStrength = 0.55; f0 = 0.06; }
      else if (mat === -4) { diffuse = 0.36; roughness = 0.38; specStrength = 0.65; f0 = 0.55; }
      else if (mat === -3) {
        if (outdoor && surf) {
          roadWet(px, pz, rayX, rayZ, ndv, z, roadOut);
          roughness = roadOut[0]; diffuse = roadOut[1]; specStrength = roadOut[2];
          puddle = roadOut[3]; damp = roadOut[4]; roadTex = roadOut[5]; streakSheen = roadOut[6];
          f0 = 0.05;
        } else { roughness = 0.42; specStrength = 0.22; f0 = 0.05; }
      }

      let tex, tintR, tintG, tintB;
      surfaceTex(mat, outdoor, carEnv, carExt, surf, nx, ny, nz, alR, alG, alB, px, py, pz, z, ndv, rayX, rayZ, roadTex, damp, streakSheen, roughness, specStrength, texOut);
      tex = texOut[0]; tintR = texOut[1]; tintG = texOut[2]; tintB = texOut[3]; roughness = texOut[4]; specStrength = texOut[5];
      let R = alR * irR * diffuse * tex * tintR;
      let G = alG * irG * diffuse * tex * tintG;
      let B = alB * irB * diffuse * tex * tintB;

      if (mat > 0) {
        shadeEmissive(outdoor, carEnv, carExt, livingEnv, bedroomEnv, px, py, pz, nz, alR, alG, alB, R, G, B, emitOutArr);
        R = emitOutArr[0]; G = emitOutArr[1]; B = emitOutArr[2]; emission[i] = emitOutArr[3];
      } else {
        // Fresnel environment reflection + sun specular (dual-lobe clearcoat
        // on paint, tinted reflection on metal, sky panel on interior glass).
        shadeGlass(mat, outdoor, carEnv, f0, fresnel5, ndv, nx, ny, nz, vx, vy, vz, px, py, pz, alR, alG, alB, envAmt, damp, puddle, streakSheen, R, G, B, glassOut);
        R = glassOut[0]; G = glassOut[1]; B = glassOut[2]; envAmt = glassOut[3];
        if (glassOut[4] >= 0 && glassOut[4] > emission[i]) emission[i] = glassOut[4];
        shadeSpec(mat, outdoor, px, pz, py, ndv, z, nx, ny, nz, vx, vy, vz, roughness, specStrength, shadowOcc, streakSheen, damp, puddle, reflection, surf, x, y, w, h, R, G, B, specOut);
        R = specOut[0]; G = specOut[1]; B = specOut[2];
        // Contact grounding survives sheen/reflection/specular.
        if (contact > 0.01 && surf) {
          const keep = 1 - 0.38 * contact;
          R *= keep; G *= keep; B *= keep * 1.02;
        }
      }

      shadeFog(isWindshield, outdoor, carExt, bedroomEnv, livingEnv, px, py, pz, z, fresnel5, eye, rayX, rayY, rayZ, invLen, winX, winZ, winHalf, R, G, B, fogOut);
      R = fogOut[0]; G = fogOut[1]; B = fogOut[2];
      if (fogOut[3] >= 0 && fogOut[3] > emission[i]) emission[i] = fogOut[3];
      pixels[i] = pack(R * 255, G * 255, B * 255);
    }
  }
  return g;
}

// SVG actor rendered at its projected size, alpha-composited with per-pixel
// depth test.  Integration is strengthened without touching identity/design:
// premultiplied bilinear sampling, silhouette-derived pseudo-normals for
// edge-aware form shading, sun-side rim / cool fill, ground bounce, vertical
// AO, environment tint + distance haze, window-beam light indoors, optional
// shadow-atlas occlusion, and a small per-pixel depth bulge so foreground
// geometry occludes the billboard more believably.
export function compositeActor(g, c, actor, texture, env, shadow = null) {
  if (!actor || !texture) return;
  const [cx, cy, z] = project(c, actor.point);
  if (z < NEAR) return;
  const top = project(c, [actor.point[0], actor.point[1] + actor.height, actor.point[2]]);
  const hh = Math.max(1, cy - top[1]), ww = hh * texture.width / texture.height;
  const left = cx - ww / 2, topY = cy - hh;
  const { w, h, pixels, depth } = g;
  const rgba = texture.data, tw = texture.width, th = texture.height;
  const tint = actor.tint || [1.01, 1.00, 0.98];
  const outdoor = env === 'neighborhood';
  const indoorBeam = env === 'bedroom' || env === 'living';
  const sunScreenX = dot(SUN, c.r), sunScreenY = dot(SUN, c.u);
  const shadowOcc = outdoor && shadow
    ? shadowOcclusion(shadow, actor.point[0], actor.point[1] + actor.height * 0.55, actor.point[2], 2.2)
    : 0;
  const direct = 1 - 0.40 * shadowOcc;
  const fogAmt = outdoor ? Math.min(0.26, (z * 0.0067) / (1 + z * 0.0067)) : Math.min(0.03, z * 0.004);
  const texPerPx = tw / Math.max(1, ww);
  const gradR = Math.round(clamp(2.2 * texPerPx, 2, 9));
  const thickR = Math.round(clamp(11 * texPerPx, 6, 30));
  const winX = env === 'bedroom' ? -0.9 : -2.55;
  const winZ = env === 'bedroom' ? -2.35 : -3.06;
  const winHalf = env === 'bedroom' ? 0.82 : 1.04;
  const actorW = actor.height * tw / th;

  const y0 = Math.max(0, Math.floor(topY)), y1 = Math.min(h, Math.ceil(cy));
  const x0 = Math.max(0, Math.floor(left)), x1 = Math.min(w, Math.ceil(left + ww));
  // Column-constant sampling tables (reused for every row) and the constant
  // packed actor normal, instead of clamp()/packNormal() per pixel.
  const cols = Math.max(0, x1 - x0);
  const colItx = new Int32Array(cols), colL = new Int32Array(cols), colR = new Int32Array(cols);
  const colTL = new Int32Array(cols), colTR = new Int32Array(cols);
  const colU = new Float64Array(cols), colTx = new Float64Array(cols);
  for (let cx2 = 0; cx2 < cols; cx2++) {
    const x = x0 + cx2;
    const uScreen = (x + 0.5 - left) / ww;
    const u = actor.flip ? 1 - uScreen : uScreen;
    const tx = u * tw - 0.5;
    const itx = clamp(Math.round(tx), 0, tw - 1);
    colU[cx2] = uScreen; colTx[cx2] = tx; colItx[cx2] = itx;
    colL[cx2] = clamp(itx - gradR, 0, tw - 1);
    colR[cx2] = clamp(itx + gradR, 0, tw - 1);
    colTL[cx2] = clamp(itx - thickR, 0, tw - 1);
    colTR[cx2] = clamp(itx + thickR, 0, tw - 1);
  }
  const actorNormalPacked = packNormal(-c.f[0], -c.f[1], -c.f[2]);
  for (let y = y0; y < y1; y++) {
    const v = (y + 0.5 - topY) / hh;
    const ty = v * th - 0.5;
    const ity = clamp(Math.round(ty), 0, th - 1);
    const rowOff = ity * tw;
    const rowUp = clamp(ity - gradR, 0, th - 1) * tw;
    const rowDown = clamp(ity + gradR, 0, th - 1) * tw;
    const rowThickUp = clamp(ity - thickR, 0, th - 1) * tw;
    const rowThickDown = clamp(ity + thickR, 0, th - 1) * tw;
    // Row-constant terms: vertical AO, depth bulge, bounce amount.
    const chin = (v - 0.345) / 0.038;
    const vAOBase = 1 - 0.16 * ss(0.88, 1.0, v)
                      - 0.055 * ss(0.68, 0.84, v) * (1 - ss(0.86, 0.97, v))
                      - 0.030 * ss(0.40, 0.52, v) * (1 - ss(0.56, 0.68, v));
    const chinAO = 0.045 * Math.exp(-chin * chin);
    const bulgeV = (v - 0.30) / 0.20;
    const bulgeBase = 0.020 * Math.exp(-bulgeV * bulgeV);
    const bounceAmt = ss(0.55, 0.98, v);
    // Beam scatter is smooth across the actor: sample three columns per row
    // and interpolate, instead of intersecting the beam volume per pixel.
    let scatterL = 0, scatterC = 0, scatterR = 0, beamRow = 0;
    if (indoorBeam) {
      const py = actor.point[1] + actor.height * (1 - v);
      const pz = actor.point[2], travel = pz - winZ;
      const pxC = actor.point[0];
      const edge = Math.min(winHalf - Math.abs(pxC - 0.43 * travel - winX),
                            py + 0.50 * travel - 1.24, 2.40 - py - 0.50 * travel);
      beamRow = travel > 0 ? ss(-0.04, 0.20, edge) / (1 + travel * 0.11) : 0;
      scatterL = beamScatterS(c.eye[0], c.eye[1], c.eye[2], pxC - actorW * 0.32, py, pz, winX, winZ, winHalf);
      scatterC = beamScatterS(c.eye[0], c.eye[1], c.eye[2], pxC, py, pz, winX, winZ, winHalf);
      scatterR = beamScatterS(c.eye[0], c.eye[1], c.eye[2], pxC + actorW * 0.32, py, pz, winX, winZ, winHalf);
    }
    for (let x = x0, cx2 = 0; x < x1; x++, cx2++) {
      const i = y * w + x;
      const uScreen = colU[cx2];
      const tx = colTx[cx2];
      const itx = colItx[cx2];
      const aC = rgba[(rowOff + itx) * 4 + 3];
      const aL = rgba[(rowOff + colL[cx2]) * 4 + 3];
      const aR = rgba[(rowOff + colR[cx2]) * 4 + 3];
      const aU = rgba[(rowUp + itx) * 4 + 3];
      const aD = rgba[(rowDown + itx) * 4 + 3];
      if (aC < 3 && aL < 3 && aR < 3 && aU < 3 && aD < 3) continue;

      // Premultiplied bilinear sample (no fringe from transparent texels).
      const fx = clamp(tx, 0, tw - 1), fy = clamp(ty, 0, th - 1);
      const ix = Math.min(tw - 2, Math.floor(fx)), iy = Math.min(th - 2, Math.floor(fy));
      const axf = fx - ix, ayf = fy - iy;
      let pr = 0, pg = 0, pb = 0, pa = 0;
      for (let k = 0; k < 4; k++) {
        const sx = ix + (k & 1), sy = iy + (k >> 1);
        const wt = (k & 1 ? axf : 1 - axf) * (k >> 1 ? ayf : 1 - ayf);
        const p = (sy * tw + sx) * 4, a = rgba[p + 3] * 0.00392157;
        pr += rgba[p] * a * wt; pg += rgba[p + 1] * a * wt; pb += rgba[p + 2] * a * wt; pa += a * wt;
      }
      if (pa < 0.012) continue;
      let sr = pr / pa, sg = pg / pa, sb = pb / pa;

      // Silhouette gradient -> pseudo-normal; thickness -> volume.
      let gx = (aR - aL) * 0.00392157;
      const gy = (aD - aU) * 0.00392157;
      if (actor.flip) gx = -gx;
      const thickness = Math.min(
        rgba[(rowOff + colTL[cx2]) * 4 + 3],
        rgba[(rowOff + colTR[cx2]) * 4 + 3],
        rgba[(rowThickUp + itx) * 4 + 3],
        rgba[(rowThickDown + itx) * 4 + 3]) * 0.00392157;
      const edgeMag = c01(Math.sqrt(gx * gx + gy * gy) * 1.5);
      let pnx = -gx * 1.7, pny = gy * 1.7;
      const pnLen = Math.sqrt(pnx * pnx + pny * pny);
      if (pnLen > 0.92) { pnx *= 0.92 / pnLen; pny *= 0.92 / pnLen; }
      const pnz = Math.sqrt(Math.max(0.16, 1 - pnx * pnx - pny * pny));
      // QC r3: side/front character still flat.  Stronger form + volume
      // contrast, a directional key gradient across the body (sun side
      // warm/bright, far side cool/shaded), and deeper vertical AO so the
      // figure models as a volume in morning light — without a halo.
      const form = 0.905 + 0.155 * c01(pnx * sunScreenX + pny * sunScreenY + pnz * 0.55) * direct;
      const volume = 0.905 + 0.125 * thickness;
      const keySide = clamp((uScreen - 0.5) * (sunScreenX >= 0 ? 2 : -2), -1, 1);
      const keyGrad = outdoor ? 1 + keySide * 0.055 * direct * thickness : 1 + keySide * 0.035 * thickness;
      let shade = form * volume * keyGrad * (vAOBase - chinAO * thickness);
      // Luminance-dependent tint: cool shadows, warm highlights (identity
      // kept).  Highlight boost is small: a near-white coat pushed past 1.0
      // blooms into the sticker halo QC flagged on frame 1930.
      const lum = (sr * 0.30 + sg * 0.55 + sb * 0.15) * 0.00392157;
      let wr = tint[0] * (0.975 + 0.040 * lum), wg = tint[1], wb = tint[2] * (1.035 - 0.055 * lum);
      if (outdoor) {
        // Warm key / cool fill split across the silhouette.
        wr += keySide * 0.030 * direct; wb -= keySide * 0.026 * direct;
      }
      // Sky fill above, ground/floor bounce below.
      if (outdoor) { wr += 0.035 * bounceAmt; wg += 0.028 * bounceAmt; wb += 0.020 - 0.038 * bounceAmt; }
      else if (env === 'car') { wr -= 0.01; wg += 0.025 * bounceAmt; wb += 0.04 * bounceAmt; }
      else { wr += 0.045 * bounceAmt; wg += 0.022 * bounceAmt; wb -= 0.020 * bounceAmt; }

      let scatter = 0;
      if (indoorBeam) {
        const side = 0.65 + 0.35 * (1 - uScreen); // window light from frame-left
        wr += beamRow * 0.34 * side; wg += beamRow * 0.18 * side; wb += beamRow * 0.045 * side;
        scatter = uScreen < 0.5
          ? scatterL + (scatterC - scatterL) * (uScreen * 2)
          : scatterC + (scatterR - scatterC) * (uScreen * 2 - 1);
      } else if (env === 'car') {
        const glow = 0.10 * bounceAmt;
        wg += glow * 0.7; wb += glow;
      }
      shade *= outdoor ? (0.915 + 0.05 * direct) : 0.985;

      // Edge integration without the sticker halo: a whisper of warm rim on
      // the sun side only, gated to fully opaque edge pixels (never the
      // semi-transparent fringe), and the opposite edge is gently DARKENED
      // for volume instead of being filled with light.  Separation comes
      // from form + contact shadow, not from a white outline.
      const rimDir = pnLen > 0.03 ? clamp((pnx * sunScreenX + pny * sunScreenY) / Math.max(0.2, pnLen), -1, 1) : 0;
      const opaqueEdge = ss(0.55, 0.95, pa);
      const rim = edgeMag * (rimDir > 0 ? rimDir * rimDir : 0) * 0.068 * direct * opaqueEdge;
      const edgeShade = 1 - edgeMag * (rimDir < 0 ? -rimDir : 0) * 0.16 * opaqueEdge;

      sr = sr * shade * wr * edgeShade + rim * 255;
      sg = sg * shade * wg * edgeShade + rim * 208;
      sb = sb * shade * wb * edgeShade + rim * 140;
      // Highlight roll-off: white coat keeps modelling instead of clipping
      // to a flat sticker white; slight saturation so skin/coat match the
      // graded world.
      if (sr > 228) sr = 228 + (sr - 228) * 0.55;
      if (sg > 228) sg = 228 + (sg - 228) * 0.55;
      if (sb > 228) sb = 228 + (sb - 228) * 0.55;
      const aGrey = sr * 0.30 + sg * 0.55 + sb * 0.15;
      sr = aGrey + (sr - aGrey) * 1.045;
      sg = aGrey + (sg - aGrey) * 1.045;
      sb = aGrey + (sb - aGrey) * 1.045;
      if (scatter > 0) { sr += (255 - sr) * scatter; sg += (232 - sg) * scatter; sb += (179 - sb) * scatter; }
      if (fogAmt > 0) { sr += (176 - sr) * fogAmt; sg += (194 - sg) * fogAmt; sb += (200 - sb) * fogAmt; }

      // Small depth bulge (head/torso nearer than silhouette edge).
      const pixelDepth = 1 / Math.max(NEAR, z - (0.035 * thickness + bulgeBase));
      if (pixelDepth + 0.0015 < depth[i]) continue; // occluded by nearer geometry
      const old = pixels[i], invPa = 1 - pa;
      pixels[i] = pack(
        (old & 255) * invPa + sr * pa,
        ((old >>> 8) & 255) * invPa + sg * pa,
        ((old >>> 16) & 255) * invPa + sb * pa);
      if (pa > 0.45) {
        depth[i] = pixelDepth;
        g.emission[i] = 0; g.material[i] = 2; g.surface[i] = 0;
        g.normal[i] = actorNormalPacked;
      }
    }
  }
}

// Depth-selective soft focus.  Deliberately restrained: a wide in-focus band,
// radius capped at ~4.6px at 1080 wide (scaled by amount), same-depth-layer
// gather so sharp foreground never bleeds into blurred background (and vice
// versa), and partial blending so distant detail softens instead of turning
// into tilt-shift mush.  Sky is treated as far background.
// Flat [dx, dy, weight, jitterCoef] reflection taps (jitterCoef =
// 0.4 + 0.6*|dy|*0.25, precomputed).
const REFL_TAPS = new Float64Array([
  0, 0, 3, 0.4,  0, -1, 2.2, 0.55,  0, 1, 2.2, 0.55,
  0.7, -2, 1.3, 0.7,  -0.7, 2, 1.3, 0.7,
  0, 3.4, 0.9, 0.91,  0, -3.4, 0.7, 0.91,
  1.1, 5, 0.45, 1.15,  -1.1, -5, 0.35, 1.15]);
const MOTION_TAPS = [-0.5, -0.17, 0.17, 0.5];
const DOF_OFFSETS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
                     [0.72, 0.72, 0.75], [-0.72, 0.72, 0.75], [0.72, -0.72, 0.75], [-0.72, -0.72, 0.75]];
export function depthFocus(g, focus, amount = 1) {
  if (!(amount > 0) || !(focus > 0)) return;
  const { w, h, depth, pixels } = g;
  const maxRad = Math.min(4.6, w * 0.0043) * amount;
  if (maxRad < 0.7) return;
  const src = ensureScratch(g);
  src.set(pixels);
  // coc < 0.02 (or rad < 0.65) exactly when the depth ratio error is below
  // a threshold; in reciprocal depth that is one interval test, no division
  // for the (majority) in-focus pixels.  Thresholds solved from the coc
  // smoothstep and rad cap below, with a safety margin so the full path
  // still decides every borderline pixel.
  const cocSkip = Math.min(0.02, 0.65 / maxRad);
  let lo = 0, hi = 1;
  for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; if (mid * mid * (3 - 2 * mid) < cocSkip) lo = mid; else hi = mid; }
  const errSkip = 0.22 + 1.43 * lo * 0.999;
  const izLo = 1 / (focus * (1 + errSkip)), izHi = (1 + errSkip) / focus;
  const invFocus = 1 / focus;
  for (let y = 0; y < h; y++) {
    for (let x = 0, i = y * w; x < w; x++, i++) {
      const iz = depth[i];
      if (iz > izLo && iz < izHi) continue;
      const z = iz ? 1 / iz : 90;
      const ratio = z * invFocus;
      const error = ratio > 1 ? ratio - 1 : 1 / ratio - 1;
      let cocT = (error - 0.22) / 1.43; cocT = cocT < 0 ? 0 : cocT > 1 ? 1 : cocT;
      const coc = cocT * cocT * (3 - 2 * cocT);
      if (coc < 0.02) continue;
      const rad = maxRad * coc;
      if (rad < 0.65) continue;
      const center = src[i];
      let sr = (center & 255) * 3, sg = ((center >>> 8) & 255) * 3, sb = ((center >>> 16) & 255) * 3, wsum = 3;
      const loRatio = 0.72 - 0.18 * coc, hiRatio = 1.38 + 0.38 * coc;
      const tapCount = rad < 2.8 ? 4 : DOF_OFFSETS.length;
      for (let k = 0; k < tapCount; k++) {
        let sx = Math.round(x + DOF_OFFSETS[k][0] * rad); sx = sx < 0 ? 0 : sx > w - 1 ? w - 1 : sx;
        let sy = Math.round(y + DOF_OFFSETS[k][1] * rad); sy = sy < 0 ? 0 : sy > h - 1 ? h - 1 : sy;
        const j = sy * w + sx;
        const q = depth[j];
        // nr = zn/z with zn = q ? 1/q : 90, z = iz ? 1/iz : 90.  Compare
        // in reciprocal space where possible (same gate, no division).
        if (q && iz) { if (q > iz / loRatio || q < iz / hiRatio) continue; }
        else { const nr = (q ? 1 / q : 90) / z; if (nr < loRatio || nr > hiRatio) continue; }
        const p = src[j], wt = DOF_OFFSETS[k][2];
        sr += (p & 255) * wt; sg += ((p >>> 8) & 255) * wt; sb += ((p >>> 16) & 255) * wt; wsum += wt;
      }
      if (wsum <= 3) continue;
      const blend = coc * 0.78;
      pixels[i] = pack(
        mix(center & 255, sr / wsum, blend),
        mix((center >>> 8) & 255, sg / wsum, blend),
        mix((center >>> 16) & 255, sb / wsum, blend));
    }
  }
}

// --- Postprocess: grade + bloom/halation + edge AA + CA + motion blur ---
// Warm-highlight / cool-shadow split tone with highlight roll-off, baked into
// per-channel LUTs so the main pass stays cheap.
const GRADE_LUT = (() => {
  const luts = [new Uint8ClampedArray(256), new Uint8ClampedArray(256), new Uint8ClampedArray(256)];
  const shadowTint = [-3, 1, 6], highTint = [5, 2, -6];
  for (let ch = 0; ch < 3; ch++) {
    for (let i = 0; i < 256; i++) {
      let v = i / 255;
      v = v * 0.992 + 0.010 * (1 - v) * (1 - v);          // gentle shadow lift
      if (v > 0.72) v = 0.72 + (v - 0.72) * 0.84;          // highlight roll-off
      const split = (shadowTint[ch] * (1 - v) * (1 - v) + highTint[ch] * v * v) / 255;
      luts[ch][i] = clamp((v + split) * 255, 0, 255);
    }
  }
  return luts;
})();

function buildBloom(g, src) {
  const bw = Math.max(8, Math.ceil(g.w / 4)), bh = Math.max(8, Math.ceil(g.h / 4));
  if (!g.bloomA || g.bloomW !== bw || g.bloomH !== bh) {
    g.bloomA = new Float32Array(bw * bh * 3);
    g.bloomB = new Float32Array(bw * bh * 3);
    g.bloomW = bw; g.bloomH = bh;
  }
  const A = g.bloomA, B = g.bloomB, { w, h, emission } = g;
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      let r = 0, gg = 0, b = 0, e = 0;
      for (let k = 0; k < 4; k++) {
        const sx = Math.min(w - 1, bx * 4 + (k & 1) * 2);
        const sy = Math.min(h - 1, by * 4 + (k >> 1) * 2);
        const j = sy * w + sx, p = src[j];
        r += p & 255; gg += (p >>> 8) & 255; b += (p >>> 16) & 255;
        e = Math.max(e, emission[j]);
      }
      r /= 1020; gg /= 1020; b /= 1020;
      const lum = r * 0.30 + gg * 0.55 + b * 0.15;
      // Bloom is emissive-driven.  Luminance-only bloom is kept very low:
      // at the old weight the actor's white coat and bright screens halated
      // into a sticker outline against darker backgrounds.
      const weight = Math.max(ss(0.86, 0.995, lum) * 0.10, (e / 255) * 0.82);
      const o = (by * bw + bx) * 3;
      A[o] = r * weight; A[o + 1] = gg * weight; A[o + 2] = b * weight;
    }
  }
  // Two separable binomial blur iterations (wide, soft halation).
  const kernel = [1, 4, 6, 4, 1];
  for (let iter = 0; iter < 2; iter++) {
    for (let by = 0; by < bh; by++) {
      for (let bx = 0; bx < bw; bx++) {
        const o = (by * bw + bx) * 3;
        let r = 0, gg = 0, b = 0;
        for (let k = -2; k <= 2; k++) {
          let sx = bx + k * (iter + 1); sx = sx < 0 ? 0 : sx > bw - 1 ? bw - 1 : sx;
          const j = (by * bw + sx) * 3, wt = kernel[k + 2] / 16;
          r += A[j] * wt; gg += A[j + 1] * wt; b += A[j + 2] * wt;
        }
        B[o] = r; B[o + 1] = gg; B[o + 2] = b;
      }
    }
    for (let by = 0; by < bh; by++) {
      for (let bx = 0; bx < bw; bx++) {
        const o = (by * bw + bx) * 3;
        let r = 0, gg = 0, b = 0;
        for (let k = -2; k <= 2; k++) {
          let sy = by + k * (iter + 1); sy = sy < 0 ? 0 : sy > bh - 1 ? bh - 1 : sy;
          const j = (sy * bw + bx) * 3, wt = kernel[k + 2] / 16;
          r += B[j] * wt; gg += B[j + 1] * wt; b += B[j + 2] * wt;
        }
        A[o] = r; A[o + 1] = gg; A[o + 2] = b;
      }
    }
  }
  return A;
}

// Chromatic-aberration tap offsets depend only on (w, h, chromatic):
// cache them instead of sqrt/division per pixel.  Frame-pure.
const caCache = new Map();
function caOffsets(w, h, chromatic) {
  const key = w + 'x' + h + ':' + chromatic;
  let c = caCache.get(key);
  if (c) return c;
  const ox = new Int16Array(w * h), oy = new Int16Array(w * h);
  const cx = w / 2, cy = h / 2;
  for (let y = 0; y < h; y++) {
    const dy = (y - cy) / cy;
    for (let x = 0, i = y * w; x < w; x++, i++) {
      const dx = (x - cx) / cx;
      const r2 = dx * dx + dy * dy;
      const caT = (r2 - 0.20) * 0.5;
      const ca = chromatic * 1.15 * (caT < 0 ? 0 : caT > 1 ? 1 : caT * caT * (3 - 2 * caT));
      if (ca > 0.20) {
        const inv = ca / Math.max(0.001, Math.sqrt(r2));
        ox[i] = Math.round(dx * inv); oy[i] = Math.round(dy * inv);
      }
    }
  }
  c = { ox, oy };
  if (caCache.size > 8) caCache.clear();
  caCache.set(key, c);
  return c;
}

export function postprocessFrame(g, options = {}) {
  const { w, h, pixels, depth } = g;
  const bloomStrength = options.bloom ?? 0.55;
  const chromatic = options.chromatic ?? 1;
  const aaStrength = options.aa ?? 0.75;
  const focus = options.focus ?? 0;
  let [motionX, motionY] = options.motion || [0, 0];
  const motionLen = Math.hypot(motionX, motionY);
  if (motionLen > 3.2) { motionX *= 3.2 / motionLen; motionY *= 3.2 / motionLen; }
  const doMotion = Math.hypot(motionX, motionY) > 1.1;
  const src = ensureScratch(g);
  src.set(pixels);
  const bloom = bloomStrength > 0 ? buildBloom(g, src) : null;
  const bw = g.bloomW, bh = g.bloomH;
  const lutR = GRADE_LUT[0], lutG = GRADE_LUT[1], lutB = GRADE_LUT[2];
  const ca = chromatic > 0 ? caOffsets(w, h, chromatic) : null;

  for (let y = 0; y < h; y++) {
    for (let x = 0, i = y * w; x < w; x++, i++) {
      const center = src[i];
      let r = center & 255, gg = (center >>> 8) & 255, b = (center >>> 16) & 255;

      // Very subtle radial chromatic aberration at the frame edges only.
      if (ca) {
        const ox = ca.ox[i], oy = ca.oy[i];
        if (ox || oy) {
          let sx = x + ox; sx = sx < 0 ? 0 : sx > w - 1 ? w - 1 : sx;
          let sy = y + oy; sy = sy < 0 ? 0 : sy > h - 1 ? h - 1 : sy;
          r = src[sy * w + sx] & 255;
          sx = x - ox; sx = sx < 0 ? 0 : sx > w - 1 ? w - 1 : sx;
          sy = y - oy; sy = sy < 0 ? 0 : sy > h - 1 ? h - 1 : sy;
          b = (src[sy * w + sx] >>> 16) & 255;
        }
      }

      // Camera motion blur: short directional gather, depth-gated, weaker at
      // the focus plane so a tracked actor stays sharp while the world moves.
      if (doMotion) {
        const iz = depth[i], z = iz ? 1 / iz : 90;
        const scale = focus > 0 ? 0.30 + 0.70 * c01(Math.abs(z - focus) / Math.max(1, focus) * 0.85) : 0.65;
        const vx = motionX * scale, vy = motionY * scale;
        if (Math.abs(vx) + Math.abs(vy) > 0.75) {
        let mr = r * 2, mg = gg * 2, mb = b * 2, wsum = 2;
        for (let mt = 0; mt < MOTION_TAPS.length; mt++) { const t = MOTION_TAPS[mt];
          let sx = Math.round(x + vx * t); sx = sx < 0 ? 0 : sx > w - 1 ? w - 1 : sx;
          let sy = Math.round(y + vy * t); sy = sy < 0 ? 0 : sy > h - 1 ? h - 1 : sy;
          const j = sy * w + sx, q = depth[j], zn = q ? 1 / q : 90;
          const nr = zn / z;
          if (nr < 0.70 || nr > 1.45) continue;
          const p = src[j];
          mr += p & 255; mg += (p >>> 8) & 255; mb += (p >>> 16) & 255; wsum++;
        }
        if (wsum > 2) {
          r = mix(r, mr / wsum, 0.58); gg = mix(gg, mg / wsum, 0.58); b = mix(b, mb / wsum, 0.58);
        }
        }
      }

      // Edge-aware anti-aliasing: only across depth/material discontinuities
      // (silhouettes, actor edge, glass frames), green channel as luma proxy.
      if (aaStrength > 0 && x > 0 && x < w - 1 && y > 0 && y < h - 1) {
        const pL = src[i - 1], pR = src[i + 1], pU = src[i - w], pD = src[i + w];
        const edge = Math.max(Math.abs(gg - ((pL >>> 8) & 255)), Math.abs(gg - ((pR >>> 8) & 255)),
                              Math.abs(gg - ((pU >>> 8) & 255)), Math.abs(gg - ((pD >>> 8) & 255)));
        if (edge > 26) {
          const izc = depth[i], matC = g.material[i];
          const qL = depth[i - 1], qR = depth[i + 1], qU = depth[i - w], qD = depth[i + w];
          const sameLayer = izc > 0 && qL > izc * 0.90 && qL < izc * 1.11 && qR > izc * 0.90 && qR < izc * 1.11 &&
                            qU > izc * 0.90 && qU < izc * 1.11 && qD > izc * 0.90 && qD < izc * 1.11 &&
                            g.material[i - 1] === matC && g.material[i + 1] === matC &&
                            g.material[i - w] === matC && g.material[i + w] === matC;
          if (!sameLayer) {
            const blend = aaStrength * c01((edge - 26) / 90) * 0.30;
            r = mix(r, ((pL & 255) + (pR & 255) + (pU & 255) + (pD & 255)) * 0.25, blend);
            gg = mix(gg, (((pL >>> 8) & 255) + ((pR >>> 8) & 255) + ((pU >>> 8) & 255) + ((pD >>> 8) & 255)) * 0.25, blend);
            b = mix(b, (((pL >>> 16) & 255) + ((pR >>> 16) & 255) + ((pU >>> 16) & 255) + ((pD >>> 16) & 255)) * 0.25, blend);
          }
        }
      }

      // Grade: LUT split-tone/roll-off + gentle vibrance.
      r = lutR[r <= 0 ? 0 : r >= 255 ? 255 : (r + 0.5) | 0];
      gg = lutG[gg <= 0 ? 0 : gg >= 255 ? 255 : (gg + 0.5) | 0];
      b = lutB[b <= 0 ? 0 : b >= 255 ? 255 : (b + 0.5) | 0];
      const grey = r * 0.30 + gg * 0.55 + b * 0.15;
      const vib = 1.095;
      r = grey + (r - grey) * vib;
      gg = grey + (gg - grey) * vib;
      b = grey + (b - grey) * vib;

      // Bloom + warm halation (bilinear upsample of the quarter-res buffer).
      if (bloom) {
        const nearO = (Math.min(bh - 1, y >> 2) * bw + Math.min(bw - 1, x >> 2)) * 3;
        if (bloom[nearO] > 0.004 || bloom[nearO + 1] > 0.004 || bloom[nearO + 2] > 0.004) {
        const fx = clamp(x * 0.25 - 0.5, 0, bw - 1), fy = clamp(y * 0.25 - 0.5, 0, bh - 1);
        const ix = Math.min(bw - 2, Math.floor(fx)), iy = Math.min(bh - 2, Math.floor(fy));
        const axf = fx - ix, ayf = fy - iy;
        let br = 0, bg = 0, bb = 0;
        for (let k = 0; k < 4; k++) {
          const o = ((iy + (k >> 1)) * bw + ix + (k & 1)) * 3;
          const wt = (k & 1 ? axf : 1 - axf) * (k >> 1 ? ayf : 1 - ayf);
          br += bloom[o] * wt; bg += bloom[o + 1] * wt; bb += bloom[o + 2] * wt;
        }
        const add = bloomStrength * 255;
        r += br * add; gg += bg * add; b += bb * add;
        const halo = (br * 0.30 + bg * 0.55 + bb * 0.15) * add;
        r += halo * 0.16; gg += halo * 0.07; b += halo * 0.015;
        }
      }
      pixels[i] = pack(r, gg, b);
    }
  }
  return g;
}
// 02AB: reuse exact geometry-mirror pass for polished interior floors.
export {planarReflection};
