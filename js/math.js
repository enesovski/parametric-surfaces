// Shared math helpers (owned by both A and B: add new functions, do not change existing signatures).
//
// Conventions:
//   - vec3 values are plain arrays [x, y, z].
//   - mat4 values are Float32Array(16) in COLUMN-MAJOR order, i.e. the layout
//     gl.uniformMatrix4fv(loc, false, m) expects. Element (row r, col c) is m[c * 4 + r].
//   - mat3 values are Float32Array(9), also column-major.

export function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

export function clamp(x, lo, hi) {
  return Math.min(hi, Math.max(lo, x));
}

export const vec3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ],
  length: (a) => Math.hypot(a[0], a[1], a[2]),
  normalize(a) {
    const len = Math.hypot(a[0], a[1], a[2]);
    return len > 0 ? [a[0] / len, a[1] / len, a[2] / len] : [0, 0, 0];
  },
};

export const mat4 = {
  identity() {
    const m = new Float32Array(16);
    m[0] = m[5] = m[10] = m[15] = 1;
    return m;
  },

  // Returns a * b (apply b first, then a).
  multiply(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        let sum = 0;
        for (let k = 0; k < 4; k++) sum += a[k * 4 + r] * b[c * 4 + k];
        out[c * 4 + r] = sum;
      }
    }
    return out;
  },

  translation(tx, ty, tz) {
    const m = mat4.identity();
    m[12] = tx;
    m[13] = ty;
    m[14] = tz;
    return m;
  },

  scaling(sx, sy, sz) {
    const m = mat4.identity();
    m[0] = sx;
    m[5] = sy;
    m[10] = sz;
    return m;
  },

  rotationX(rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
  },

  rotationY(rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
  },

  rotationZ(rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  },

  // Standard OpenGL perspective projection; fovy in radians.
  perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0,
    ]);
  },

  // View matrix for a camera at `eye` looking at `target`, with `up` as the approximate up direction.
  lookAt(eye, target, up) {
    const f = vec3.normalize(vec3.sub(target, eye)); // forward
    const s = vec3.normalize(vec3.cross(f, up));     // right
    const u = vec3.cross(s, f);                      // true up
    return new Float32Array([
      s[0], u[0], -f[0], 0,
      s[1], u[1], -f[1], 0,
      s[2], u[2], -f[2], 0,
      -vec3.dot(s, eye), -vec3.dot(u, eye), vec3.dot(f, eye), 1,
    ]);
  },

  transpose(m) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[r * 4 + c] = m[c * 4 + r];
    return out;
  },
};

export const mat3 = {
  // Normal matrix = transpose(inverse(upper-left 3x3 of m)).
  // If M has columns c0, c1, c2, then inverse(M) has rows (c1 x c2, c2 x c0, c0 x c1) / det,
  // so its transpose has exactly those vectors as columns. det = c0 . (c1 x c2).
  normalFromMat4(m) {
    const c0 = [m[0], m[1], m[2]];
    const c1 = [m[4], m[5], m[6]];
    const c2 = [m[8], m[9], m[10]];
    const x = vec3.cross(c1, c2);
    const y = vec3.cross(c2, c0);
    const z = vec3.cross(c0, c1);
    const det = vec3.dot(c0, x);
    const inv = det !== 0 ? 1 / det : 0;
    return new Float32Array([
      x[0] * inv, x[1] * inv, x[2] * inv,
      y[0] * inv, y[1] * inv, y[2] * inv,
      z[0] * inv, z[1] * inv, z[2] * inv,
    ]);
  },
};
