// OWNER: B — mouse-driven orbit camera.
//
// createCamera(canvas) -> {
//   getViewMatrix()                 mat4
//   getProjectionMatrix(aspect)     mat4
//   reset()
// }
//
// World convention: +y is up, the object sits at the origin and fits in roughly a 2x2x2 box
// by default (sizes are user-controlled, so keep zoom limits generous, e.g. 1.5 .. 30).

import { mat4, degToRad } from './math.js';

export function createCamera(canvas) {
  // TODO(B): left-drag orbit, right-drag / shift-drag pan, wheel zoom.
  const eye = [0, 1.5, 5];
  const target = [0, 0, 0];

  return {
    getViewMatrix() {
      return mat4.lookAt(eye, target, [0, 1, 0]);
    },
    getProjectionMatrix(aspect) {
      return mat4.perspective(degToRad(45), aspect, 0.1, 100);
    },
    reset() {},
  };
}
