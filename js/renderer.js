// OWNER: B — draws a Mesh with the selected shading mode.
//
// createRenderer(gl) -> {
//   setMesh(mesh)   upload a Mesh (see superquadric.js) to GPU buffers; called when geometry changes
//   draw(params)    params = { mode, useTexture, texture, textureRepeat,
//                              model, view, projection,   // mat4 (column-major)
//                              light, material }          // see state in main.js; light.position is WORLD space
// }
//
// Notes:
//   - The mesh comes in object space with +z up; `model` already rotates it to +y up.
//   - Indices are Uint32Array: use gl.UNSIGNED_INT (native in WebGL2).
//   - Normal matrix: mat3.normalFromMat4(view * model) from math.js.

export function createRenderer(gl) {
  gl.enable(gl.DEPTH_TEST);

  return {
    setMesh(mesh) {
      // TODO(B): create VAO + buffers (positions, normals, uvs, triIndices, lineIndices).
    },

    draw(params) {
      gl.clearColor(0.12, 0.12, 0.14, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // TODO(B): pick program by params.mode, set uniforms, draw elements.
    },
  };
}
