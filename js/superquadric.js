// OWNER: A — superquadric geometry.
//
// Formulation: A. H. Barr, "Superquadrics and Angle-Preserving Transformations",
// IEEE CG&A 1(1), 1981, and Jaklic et al., "Segmentation and Recovery of Superquadrics", Sec. 2.2.
//
// Every generator returns a Mesh:
//   {
//     positions:   Float32Array (3 * N)  object space, axis of symmetry is +z
//     normals:     Float32Array (3 * N)  unit length
//     uvs:         Float32Array (2 * N)  in [0, 1]
//     triIndices:  Uint32Array           for gl.TRIANGLES (counter-clockwise seen from outside)
//     lineIndices: Uint32Array           for gl.LINES (grid edges only, no diagonals)
//   }

// Below this magnitude a cos/sin value is treated as exactly zero (cos(PI/2) is 6e-17, not 0).
const ZERO_EPS = 1e-9;

// Signed power: keeps the sign of x so that, e.g., cos(w)^e stays negative on the far side.
// Math.pow(negative, 0.5) would be NaN.
export function spow(x, e) {
  if (Math.abs(x) < ZERO_EPS) return 0;
  return Math.sign(x) * Math.pow(Math.abs(x), e);
}

// Converts the UI state (bounding box + shape) into a Mesh. main.js only calls this.
export function buildMesh(state) {
  const { size, shape, resolution } = state;
  const common = { e1: shape.e1, e2: shape.e2, uSegments: resolution.u, vSegments: resolution.v };

  if (state.object === 'toroid') {
    const k = 2 * (shape.alpha + 1); // x/y extent of the toroid is 2 * a * (alpha + 1)
    return generateToroid({
      ...common,
      a1: size.x / k,
      a2: size.y / k,
      a3: size.z / 2,
      alpha: shape.alpha,
    });
  }

  return generateEllipsoid({ ...common, a1: size.x / 2, a2: size.y / 2, a3: size.z / 2 });
}

// Superquadric ellipsoid.
//   eta   in [-PI/2, PI/2]  (latitude,  north-south, controls the profile with e1)
//   omega in [-PI,   PI]    (longitude, around z,    controls the cross-section with e2)
//
//   x = a1 * cos(eta)^e1 * cos(omega)^e2
//   y = a2 * cos(eta)^e1 * sin(omega)^e2
//   z = a3 * sin(eta)^e1
//
// e = 1: round, e < 1: boxy, e = 2: sharp edges (octahedron-like), e > 2: pinched (star-like).
export function generateEllipsoid({ a1, a2, a3, e1, e2, uSegments, vSegments }) {
  return buildParametricGrid({
    uSegments,
    vSegments,
    etaMin: -Math.PI / 2,
    etaMax: Math.PI / 2,
    point(eta, omega) {
      const ce = spow(Math.cos(eta), e1);
      return [
        a1 * ce * spow(Math.cos(omega), e2),
        a2 * ce * spow(Math.sin(omega), e2),
        a3 * spow(Math.sin(eta), e1),
      ];
    },
    normal: (eta, omega) => superquadricNormal(eta, omega, a1, a2, a3, e1, e2),
  });
}

// Superquadric toroid.
//   eta   in [-PI, PI]  (around the tube, controls the tube's cross-section with e1)
//   omega in [-PI, PI]  (around z,        controls the ring's shape with e2)
//
//   x = a1 * (alpha + cos(eta)^e1) * cos(omega)^e2
//   y = a2 * (alpha + cos(eta)^e1) * sin(omega)^e2
//   z = a3 * sin(eta)^e1
//
// alpha > 1 is the ring radius relative to the tube radius; alpha <= 1 closes the hole and the
// surface intersects itself. The x/y extent is 2 * a * (alpha + 1) (see buildMesh).
//
// The normal has the same formula as the ellipsoid's: the only difference in the tangent vectors
// is the factor (alpha + cos(eta)^e1) > 0 on dP/domega, which changes their length but not the
// direction of their cross product. On the inner side cos(eta) < 0, so the normal correctly
// points toward the z axis.
export function generateToroid({ a1, a2, a3, e1, e2, alpha, uSegments, vSegments }) {
  return buildParametricGrid({
    uSegments,
    vSegments,
    etaMin: -Math.PI,
    etaMax: Math.PI,
    point(eta, omega) {
      const r = alpha + spow(Math.cos(eta), e1);
      return [
        a1 * r * spow(Math.cos(omega), e2),
        a2 * r * spow(Math.sin(omega), e2),
        a3 * spow(Math.sin(eta), e1),
      ];
    },
    normal: (eta, omega) => superquadricNormal(eta, omega, a1, a2, a3, e1, e2),
  });
}

// Barr's surface normal (same form for the ellipsoid and the toroid):
//   n = ( cos(eta)^(2-e1) * cos(omega)^(2-e2) / a1,
//         cos(eta)^(2-e1) * sin(omega)^(2-e2) / a2,
//         sin(eta)^(2-e1)                     / a3 )
// It is the gradient of the inside-outside function, so it points outward (not yet unit length).
//
// When e > 2 the exponent 2 - e is negative, so a component blows up near cos/sin = 0.
// Those points are cusps (the star's tips, the poles), where the normal is undefined and its
// direction flips between the two sides. spow() returns 0 for an exact zero, which gives the
// average of both sides, e.g. +-z at the poles. Close to (but not at) a cusp, the huge component
// simply dominates after normalization, which is the correct limit.
function superquadricNormal(eta, omega, a1, a2, a3, e1, e2) {
  const ce = spow(Math.cos(eta), 2 - e1);
  return [
    (ce * spow(Math.cos(omega), 2 - e2)) / a1,
    (ce * spow(Math.sin(omega), 2 - e2)) / a2,
    spow(Math.sin(eta), 2 - e1) / a3,
  ];
}

// Samples point(eta, omega) on a (uSegments + 1) x (vSegments + 1) grid and builds a Mesh.
//   i (column) walks omega -> texture u;  j (row) walks eta -> texture v.
// The last column repeats the first one in position but has u = 1 instead of u = 0;
// without that duplicate the texture would run backwards across the whole seam.
function buildParametricGrid({
  uSegments,
  vSegments,
  etaMin,
  etaMax,
  omegaMin = -Math.PI,
  omegaMax = Math.PI,
  point,
  normal,
}) {
  const cols = uSegments + 1;
  const rows = vSegments + 1;
  const count = cols * rows;
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);

  for (let j = 0; j < rows; j++) {
    const v = j / vSegments;
    const eta = etaMin + v * (etaMax - etaMin);
    for (let i = 0; i < cols; i++) {
      const u = i / uSegments;
      const omega = omegaMin + u * (omegaMax - omegaMin);
      const k = j * cols + i;

      const p = point(eta, omega);
      positions[k * 3] = p[0];
      positions[k * 3 + 1] = p[1];
      positions[k * 3 + 2] = p[2];

      const n = normalizeOrFallback(normal(eta, omega), p);
      normals[k * 3] = n[0];
      normals[k * 3 + 1] = n[1];
      normals[k * 3 + 2] = n[2];

      uvs[k * 2] = u;
      uvs[k * 2 + 1] = v;
    }
  }

  // Each grid cell a-b / c-d becomes two triangles. a = (i, j), b = (i+1, j), c = (i, j+1).
  // Moving +omega then +eta turns counter-clockwise when seen from outside.
  const triIndices = new Uint32Array(uSegments * vSegments * 6);
  let t = 0;
  for (let j = 0; j < vSegments; j++) {
    for (let i = 0; i < uSegments; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      triIndices.set([a, b, d, a, d, c], t);
      t += 6;
    }
  }

  // Wireframe: every horizontal edge (rows of constant eta) and vertical edge (constant omega).
  const lines = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < uSegments; i++) lines.push(j * cols + i, j * cols + i + 1);
  }
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < vSegments; j++) lines.push(j * cols + i, (j + 1) * cols + i);
  }

  return { positions, normals, uvs, triIndices, lineIndices: new Uint32Array(lines) };
}

// Normalizes n; if it is zero or not finite (should not happen, but a NaN normal turns a whole
// triangle black), falls back to the direction from the origin to the point.
// (Rough for the toroid's inner side, but only ever used as a last resort.)
function normalizeOrFallback(n, p) {
  let len = Math.hypot(n[0], n[1], n[2]);
  if (Number.isFinite(len) && len > 0) return [n[0] / len, n[1] / len, n[2] / len];
  len = Math.hypot(p[0], p[1], p[2]);
  return len > 0 ? [p[0] / len, p[1] / len, p[2] / len] : [0, 0, 1];
}
