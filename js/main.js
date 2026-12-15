// Entry point: owns the shared state, wires UI -> geometry -> renderer, runs the render loop.
// Shared file: tell your teammate before changing it.

import { mat4 } from './math.js';
import { buildMesh } from './superquadric.js';
import { createRenderer } from './renderer.js';
import { createCamera } from './camera.js';
import { initUI } from './ui.js';

// Single source of truth for everything the user can change.
// ui.js mutates it; main.js reads it every frame.
const state = {
  object: 'ellipsoid',              // 'ellipsoid' | 'toroid'
  size: { x: 2, y: 2, z: 2 },       // full bounding-box extents (world units)
  shape: { e1: 1, e2: 1, alpha: 2 },// alpha is used by the toroid only (alpha > 1)
  resolution: { u: 64, v: 32 },     // segments around (omega) and along (eta)

  mode: 'phong',                    // 'wireframe' | 'gouraud' | 'phong'
  useTexture: false,
  texture: 'checker',               // key understood by texture.js
  textureRepeat: 4,                 // how many times the texture tiles over [0,1] UV

  light: {
    position: [4, 6, 5],            // WORLD space
    ambient: [0.2, 0.2, 0.2],
    diffuse: [1, 1, 1],
    specular: [1, 1, 1],
  },
  material: {
    ambient: [0.9, 0.55, 0.45],
    diffuse: [0.9, 0.55, 0.45],
    specular: [0.6, 0.6, 0.6],
    shininess: 32,
  },
};

// Superquadric formulas put the object's axis on +z; the world (and the camera) use +y as up.
// This model matrix stands the object upright: rotating -90 degrees about x maps +z to +y.
const MODEL = mat4.rotationX(-Math.PI / 2);

function main() {
  const canvas = document.getElementById('gl-canvas');
  const gl = canvas.getContext('webgl2');
  if (!gl) {
    document.body.textContent = 'WebGL2 is not supported by this browser.';
    return;
  }

  const renderer = createRenderer(gl);
  const camera = createCamera(canvas);

  let meshDirty = true;
  initUI(state, document.getElementById('controls'), (geometryChanged) => {
    if (geometryChanged) meshDirty = true;
  });

  function frame() {
    resizeCanvas(canvas, gl);

    if (meshDirty) {
      renderer.setMesh(buildMesh(state));
      meshDirty = false;
    }

    renderer.draw({
      mode: state.mode,
      useTexture: state.useTexture,
      texture: state.texture,
      textureRepeat: state.textureRepeat,
      model: MODEL,
      view: camera.getViewMatrix(),
      projection: camera.getProjectionMatrix(canvas.width / canvas.height),
      light: state.light,
      material: state.material,
    });

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Keep the drawing buffer the same size as the canvas on screen (sharp on HiDPI displays).
function resizeCanvas(canvas, gl) {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(canvas.clientWidth * dpr);
  const h = Math.round(canvas.clientHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  gl.viewport(0, 0, canvas.width, canvas.height);
}

main();
