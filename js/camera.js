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

import { clamp, degToRad, mat4, vec3 } from './math.js';

const UP = [0, 1, 0];
const FOV = degToRad(45);
const MAX_PITCH = degToRad(89);

export function createCamera(canvas) {
  let target, yaw, pitch, distance;
  let drag = null;

  function endDrag(event) {
    if (!drag || (event && event.pointerId !== drag.id)) return;
    if (canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
    drag = null;
    canvas.style.cursor = '';
  }

  function reset() {
    endDrag();
    // Reconstruct the original eye at [0, 1.5, 5].
    target = [0, 0, 0];
    yaw = 0;
    pitch = Math.atan2(1.5, 5);
    distance = Math.hypot(1.5, 5);
  }
  reset();

  function getViewMatrix() {
    const radius = distance * Math.cos(pitch);
    const eye = vec3.add(target, [
      radius * Math.sin(yaw),
      distance * Math.sin(pitch),
      radius * Math.cos(yaw),
    ]);
    return mat4.lookAt(eye, target, UP);
  }

  function pan(dx, dy) {
    // The first two rows of the view matrix are the camera's right and up axes.
    const view = getViewMatrix();
    const right = [view[0], view[4], view[8]];
    const up = [view[1], view[5], view[9]];
    const unitsPerPixel = 2 * distance * Math.tan(FOV / 2) / Math.max(1, canvas.clientHeight);
    const shift = vec3.add(vec3.scale(right, -dx), vec3.scale(up, dy));
    target = vec3.add(target, vec3.scale(shift, unitsPerPixel));
  }

  canvas.addEventListener('pointerdown', (event) => {
    const middle = event.button === 1;
    if (drag || (event.button !== 0 && !middle)) return;
    if (middle) event.preventDefault(); // Suppress browser autoscroll.
    canvas.setPointerCapture(event.pointerId);
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      pan: middle || event.shiftKey,
    };
    canvas.style.cursor = 'grabbing';
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
    if (drag.pan) {
      pan(dx, dy);
    } else {
      const radiansPerPixel = Math.PI / Math.max(1, canvas.clientHeight);
      yaw -= dx * radiansPerPixel;
      pitch = clamp(pitch + dy * radiansPerPixel, -MAX_PITCH, MAX_PITCH);
    }
  });

  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('lostpointercapture', endDrag);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('dblclick', reset);
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    // Wheel deltas may be measured in pixels, lines, or pages.
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
    distance = clamp(distance * Math.exp(event.deltaY * unit * 0.001), 1.5, 30);
  }, { passive: false });

  return {
    getViewMatrix,
    getProjectionMatrix(aspect) {
      return mat4.perspective(FOV, aspect, 0.1, 100);
    },
    reset,
  };
}
