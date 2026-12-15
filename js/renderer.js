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

import { createProgram } from './gl-utils.js';
import { mat3, mat4 } from './math.js';
import { SHADERS } from './shaders.js';
import { createCheckerTexture, loadImageTexture } from './texture.js';

function prepareProgram(gl, { vertex, fragment }) {
  const program = createProgram(gl, vertex, fragment);
  const uniforms = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const { name } = gl.getActiveUniform(program, i);
    uniforms[name] = gl.getUniformLocation(program, name);
  }
  return { program, uniforms };
}

// The light is a world-space point (w = 1), so only the view transform applies.
function setLighting(gl, u, modelView, view, light, material) {
  gl.uniformMatrix3fv(u.uNormalMatrix, false, mat3.normalFromMat4(modelView));
  const [x, y, z] = light.position;
  gl.uniform3f(u.uLightPosition,
    view[0] * x + view[4] * y + view[8] * z + view[12],
    view[1] * x + view[5] * y + view[9] * z + view[13],
    view[2] * x + view[6] * y + view[10] * z + view[14]);
  gl.uniform3fv(u.uLightAmbient, light.ambient);
  gl.uniform3fv(u.uLightDiffuse, light.diffuse);
  gl.uniform3fv(u.uLightSpecular, light.specular);
  gl.uniform3fv(u.uMaterialAmbient, material.ambient);
  gl.uniform3fv(u.uMaterialDiffuse, material.diffuse);
  gl.uniform3fv(u.uMaterialSpecular, material.specular);
  gl.uniform1f(u.uShininess, material.shininess);
}

export function createRenderer(gl) {
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0.12, 0.12, 0.14, 1);

  const programs = {};
  for (const [mode, sources] of Object.entries(SHADERS)) {
    programs[mode] = prepareProgram(gl, sources);
  }

  // Keep a complete texture bound even while the local image is loading.
  const textures = { checker: createCheckerTexture(gl) };
  loadImageTexture(gl, new URL('../textures/brick.svg', import.meta.url))
    .then((brick) => { textures.brick = brick; })
    .catch((error) => console.warn('Brick texture unavailable. Using checker.', error));

  // Attribute locations match the explicit layout qualifiers in shaders.js.
  const attributes = [
    { key: 'positions', size: 3, buffer: gl.createBuffer() },
    { key: 'normals', size: 3, buffer: gl.createBuffer() },
    { key: 'uvs', size: 2, buffer: gl.createBuffer() },
  ];

  // Element buffer bindings belong to the VAO. Both VAOs share the vertex data.
  function createBatch(primitive, key) {
    const vao = gl.createVertexArray();
    const indices = gl.createBuffer();
    gl.bindVertexArray(vao);
    attributes.forEach(({ buffer, size }, location) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    return { vao, primitive, key, count: 0 };
  }

  const lines = createBatch(gl.LINES, 'lineIndices');
  const triangles = createBatch(gl.TRIANGLES, 'triIndices');

  return {
    setMesh(mesh) {
      for (const { buffer, key } of attributes) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, mesh[key], gl.STATIC_DRAW);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      for (const batch of [lines, triangles]) {
        gl.bindVertexArray(batch.vao);
        const indices = mesh[batch.key];
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
        batch.count = indices.length;
      }
      gl.bindVertexArray(null);
    },

    draw({ mode, model, view, projection, light, material, useTexture = false, texture, textureRepeat = 1 }) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const { program, uniforms } = programs[mode];
      const batch = mode === 'wireframe' ? lines : triangles;
      const modelView = mat4.multiply(view, model);
      gl.useProgram(program);
      gl.uniformMatrix4fv(uniforms.uModelView, false, modelView);
      gl.uniformMatrix4fv(uniforms.uProjection, false, projection);
      if (batch === triangles) {
        setLighting(gl, uniforms, modelView, view, light, material);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, textures[texture] ?? textures.checker);
        gl.uniform1i(uniforms.uTex, 0);
        gl.uniform1i(uniforms.uUseTexture, useTexture);
        gl.uniform1f(uniforms.uRepeat, textureRepeat);
      }
      gl.bindVertexArray(batch.vao);
      gl.drawElements(batch.primitive, batch.count, gl.UNSIGNED_INT, 0);
      gl.bindVertexArray(null);
    },
  };
}
