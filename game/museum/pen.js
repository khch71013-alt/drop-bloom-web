// 펜화 (12-17): pen strokes in the 3D museum. A stroke is a run of short segments with a little hand wobble, fixed in the
// room (walking past does not make them crawl), drawn as ribbons facing the screen. Their width is in metres, so near
// lines are thicker; one that would be thinner than a pixel is drawn a pixel wide and paler instead, which lets far
// hatching melt away rather than flicker.
import * as THREE from '../vendor/three.module.min.js';

export const ink = { value: new THREE.Color() }, res = { value: new THREE.Vector2(1, 1) }, px = { value: 1 };
const material = new THREE.ShaderMaterial({
  uniforms: { ink, res, px }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `
    attribute vec3 a0; attribute vec3 a1; attribute vec4 k;   // k: width at either end (m), strength, least strength
    uniform vec2 res; uniform float px; varying float vA;
    void main() {
      vec3 p = (modelViewMatrix * vec4(a0, 1.)).xyz, q = (modelViewMatrix * vec4(a1, 1.)).xyz;
      const float N = -0.06; vA = 0.;
      if (p.z > N && q.z > N) { gl_Position = vec4(2., 2., 2., 1.); return; }
      if (p.z > N) p = mix(p, q, (N - p.z) / (q.z - p.z)); else if (q.z > N) q = mix(q, p, (N - q.z) / (p.z - q.z));
      p *= .9985; q *= .9985;   // a touch nearer the eye than the surface it lies on
      vec4 P = projectionMatrix * vec4(p, 1.), Q = projectionMatrix * vec4(q, 1.);
      vec2 d = (Q.xy / Q.w - P.xy / P.w) * res; float L = length(d); d = L > 1e-4 ? d / L : vec2(1., 0.);
      float t = position.x, m = projectionMatrix[1][1] * res.y * .5;
      float w = min(mix(k.x * m / -p.z, k.y * m / -q.z, t), 5. * px), least = 1.15 * px;
      vA = k.z * max(k.w, min(1., w / least)); w = max(w, least) * .5;
      vec4 c = t > .5 ? Q : P;
      c.xy += (vec2(-d.y, d.x) * position.y * w + d * (t * 2. - 1.) * w * .35) / res * 2. * c.w;
      gl_Position = c;
    }`,
  fragmentShader: 'uniform vec3 ink; varying float vA; void main() { if (vA < .02) discard; gl_FragColor = vec4(ink, vA); }',
});
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s], sub = (a, b) => add(a, b, -1), len = a => Math.hypot(...a);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = len(a) || 1; return a.map(v => v / l); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export class Pen {
  constructor(seed = 7) { this.s = seed; this.d = []; }
  r() { this.s = (this.s * 16807) % 2147483647; return this.s / 2147483647; }
  seg(a, b, w0, w1, alpha = 1, least = 0) { this.d.push(...a, ...b, w0, w1, alpha, least); }
  // one stroke a → b. w: width (m); j: wobble (m); over: how far it runs past its ends; taper: thins out at the end
  stroke(a, b, { w = 0.011, j = 0.004, over = 0, taper = 0, alpha = 1, least = 0.45, step = 0.6 } = {}) {
    const D = sub(b, a), L = len(D); if (L < 1e-4) return; const u = unit(D);
    const n1 = unit(Math.abs(u[1]) > 0.9 ? cross(u, [1, 0, 0]) : cross(u, [0, 1, 0])), n2 = cross(u, n1);
    a = add(a, u, -over * (0.4 + this.r())); b = add(b, u, over * (0.4 + this.r()));
    const n = Math.max(2, Math.min(60, Math.round(L / step))); let prev = null, pw = 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = add(add(mix(a, b, t), n1, (this.r() - 0.5) * 2 * j), n2, (this.r() - 0.5) * 2 * j), q = w * (0.82 + this.r() * 0.36) * (1 - taper * t ** 2);
      if (prev) this.seg(prev, p, pw, q, alpha, least); prev = p; pw = q;
    }
  }
  // a contour: gone over twice, the second time lighter, running a little past the corner as a sketch does
  line(a, b, o = {}) { this.stroke(a, b, { over: 0.025, ...o }); this.stroke(a, b, { over: 0.02, ...o, w: (o.w ?? 0.011) * 0.55, j: (o.j ?? 0.004) * 2, alpha: 0.6, least: 0 }); }
  poly(pts, o) { pts.forEach((p, i) => this.line(p, pts[(i + 1) % pts.length], o)); }
  path(pts, o = {}) { for (let i = 1; i < pts.length; i++) { const w = o.w ?? 0.009; this.seg(pts[i - 1], pts[i], w, w, o.alpha ?? 1, o.least ?? 0.35); } }
  // shade: n parallel strokes along u from o, set apart along v, with uneven starts and ends; crowd > 1 packs them near o
  hatch(o, u, v, n, { w = 0.0055, alpha = 0.75, crowd = 1, ragged = 0.18, skip = 0.06, taper = 0.7 } = {}) {
    for (let i = 0; i < n; i++) {
      if (this.r() < skip) continue; const t = ((i + 0.5 + (this.r() - 0.5) * 0.6) / n) ** crowd, p = add(o, v, t), e = 1 - this.r() * ragged;
      this.stroke(add(p, u, this.r() * 0.03), add(p, u, e), { w, j: 0.002, alpha: alpha * (0.7 + this.r() * 0.3), least: 0, taper, step: 0.9 });
    }
  }
  // the edges of an upright box, its sides shaded if asked
  box(w, h, d, x, y, z, { lw = 0.01, shade = 0 } = {}) {
    const X = [x - w / 2, x + w / 2], Y = [y - h / 2, y + h / 2], Z = [z - d / 2, z + d / 2], o = { w: lw };
    for (const zz of Z) { this.line([X[0], Y[0], zz], [X[1], Y[0], zz], o); this.line([X[0], Y[1], zz], [X[1], Y[1], zz], o); for (const xx of X) this.line([xx, Y[0], zz], [xx, Y[1], zz], o); }
    for (const xx of X) for (const yy of Y) this.line([xx, yy, Z[0]], [xx, yy, Z[1]], o);
    if (shade) { for (const zz of Z) this.hatch([X[0], Y[0], zz], [w, 0, 0], [0, h, 0], shade, { ragged: 0.4 }); for (const xx of X) this.hatch([xx, Y[0], Z[0]], [0, h, 0], [0, 0, d], Math.min(14, Math.max(3, Math.round(shade * d / h))), { ragged: 0.15, alpha: 0.9 }); }
  }
  mesh() {
    const g = new THREE.InstancedBufferGeometry(), buf = new THREE.InstancedInterleavedBuffer(new Float32Array(this.d), 10);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('a0', new THREE.InterleavedBufferAttribute(buf, 3, 0)); g.setAttribute('a1', new THREE.InterleavedBufferAttribute(buf, 3, 3)); g.setAttribute('k', new THREE.InterleavedBufferAttribute(buf, 4, 6));
    g.instanceCount = this.d.length / 10;
    const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.renderOrder = 5; return m;
  }
}
