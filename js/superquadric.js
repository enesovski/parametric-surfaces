// OWNER: A — superquadric geometry.
//
// Every generator returns a Mesh:
//   {
//     positions:   Float32Array (3 * N)  object space, axis of symmetry is +z
//     normals:     Float32Array (3 * N)  unit length
//     uvs:         Float32Array (2 * N)  in [0, 1]
//     triIndices:  Uint32Array           for gl.TRIANGLES
//     lineIndices: Uint32Array           for gl.LINES (grid edges only)
//   }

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

// TODO(A): real superquadric ellipsoid. Temporary: a plain ellipsoid (e1 = e2 = 1) so that
// B has a mesh with valid normals and UVs to test the renderer against.
export function generateEllipsoid({ a1, a2, a3, uSegments, vSegments }) {
  return tempEllipsoid(a1, a2, a3, uSegments, vSegments);
}

// TODO(A): real superquadric toroid. Temporary: returns the placeholder ellipsoid.
export function generateToroid({ a1, a2, a3, uSegments, vSegments }) {
  return tempEllipsoid(a1, a2, a3, uSegments, vSegments);
}

// --- Temporary placeholder, delete once the real generators exist ---------------------------
function tempEllipsoid(a1, a2, a3, uSegments, vSegments) {
  const cols = uSegments + 1; // seam column duplicated so UVs do not wrap
  const rows = vSegments + 1;
  const positions = new Float32Array(cols * rows * 3);
  const normals = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);

  for (let j = 0; j < rows; j++) {
    const v = j / vSegments;
    const eta = -Math.PI / 2 + v * Math.PI;
    for (let i = 0; i < cols; i++) {
      const u = i / uSegments;
      const omega = -Math.PI + u * 2 * Math.PI;
      const idx = j * cols + i;
      const cx = Math.cos(eta) * Math.cos(omega);
      const cy = Math.cos(eta) * Math.sin(omega);
      const cz = Math.sin(eta);
      positions.set([a1 * cx, a2 * cy, a3 * cz], idx * 3);
      const n = [cx / a1, cy / a2, cz / a3];
      const len = Math.hypot(n[0], n[1], n[2]) || 1;
      normals.set([n[0] / len, n[1] / len, n[2] / len], idx * 3);
      uvs.set([u, v], idx * 2);
    }
  }

  const tris = [];
  const lines = [];
  for (let j = 0; j < vSegments; j++) {
    for (let i = 0; i < uSegments; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      tris.push(a, b, d, a, d, c);
      lines.push(a, b, a, c);
    }
  }
  return {
    positions,
    normals,
    uvs,
    triIndices: new Uint32Array(tris),
    lineIndices: new Uint32Array(lines),
  };
}
