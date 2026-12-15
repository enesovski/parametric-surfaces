// OWNER: A — control panel.
//
// initUI(state, container, onChange)
//   - builds HTML controls inside `container`
//   - writes user changes straight into `state` (see main.js for its shape)
//   - calls onChange(geometryChanged): true when object/size/shape/resolution changed
//     (mesh must be rebuilt), false for render-only changes (mode, texture, light, material)
//
// B: if you need a new control, add the field to `state` in main.js and ask A to add it here.

export function initUI(state, container, onChange) {
  // TODO(A): sliders for size.x/y/z, shape.e1/e2/alpha, resolution.u/v;
  //          selects for object, mode, texture; checkbox for useTexture.
}
