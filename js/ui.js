// OWNER: A — control panel.
//
// initUI(state, container, onChange)
//   - builds HTML controls inside `container`
//   - writes user changes straight into `state` (see main.js for its shape)
//   - calls onChange(geometryChanged): true when object/size/shape/resolution changed
//     (mesh must be rebuilt), false for render-only changes (mode, texture, light, material)
//
// The two silhouettes show the difference even before the user rotates the camera.
const surfaceIcons = {
  ellipsoid: `<ellipse cx="20" cy="16" rx="18" ry="13"/>
    <ellipse cx="20" cy="16" rx="9" ry="13"/>
    <ellipse cx="20" cy="16" rx="18" ry="5"/>`,
  toroid: `<ellipse cx="20" cy="16" rx="18" ry="12"/>
    <ellipse cx="20" cy="14" rx="9" ry="4"/>
    <path d="M2 15a18 10 0 0 0 36 0M11 14c-5 3-4 8 1 12M29 14c5 3 4 8-1 12"/>`,
};

export function initUI(state, container, onChange) {
  const form = document.createElement('form');
  form.innerHTML = `
    <fieldset id="surface"><legend>Surface</legend></fieldset>
    <fieldset id="shading"><legend>Shading</legend></fieldset>
    <fieldset id="texture">
      <legend><label><input type="checkbox" id="useTexture"> Texture mapping</label></legend>
    </fieldset>
    <fieldset id="shape"><legend>Shape</legend></fieldset>
    <fieldset id="size"><legend>Bounding box</legend></fieldset>
    <fieldset id="resolution"><legend>Mesh resolution</legend></fieldset>
    <button type="reset">Reset settings</button>
    <p class="camera-hint">Left drag to orbit · Middle drag to pan<br>
      Scroll to zoom · Double-click to reset view</p>`;
  container.append(form);

  // Keep the shared state in sync with the native form reset.
  const settings = [];
  function bind(target, key, geometry) {
    settings.push({ target, key, geometry, initial: target[key] });
    return (value) => {
      target[key] = value;
      updateVisibility();
      onChange(geometry);
    };
  }

  function choices(group, key, options) {
    const row = document.createElement('div');
    row.className = 'choices';
    const select = bind(state, key, key === 'object');
    for (const value of options) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = key;
      input.value = value;
      input.defaultChecked = state[key] === value;
      input.addEventListener('change', () => select(value));
      const title = document.createElement('span');
      if (surfaceIcons[value]) {
        title.innerHTML = `<svg aria-hidden="true" viewBox="0 0 40 32">${surfaceIcons[value]}</svg>`;
      }
      title.append(value[0].toUpperCase() + value.slice(1));
      label.append(input, title);
      row.append(label);
    }
    form.querySelector(group).append(row);
  }

  function slider(group, section, key, title, min, max, step) {
    const row = document.createElement('div');
    row.className = 'slider';
    const label = document.createElement('label');
    const input = document.createElement('input');
    const value = document.createElement('output');
    const target = section ? state[section] : state;
    const initial = target[key];
    input.type = 'range';
    input.id = section ? `${section}-${key}` : key;
    input.min = min;
    input.max = max;
    input.step = step;
    input.defaultValue = initial;
    label.htmlFor = input.id;
    label.textContent = title;
    value.htmlFor.add(input.id);
    const format = (n) => n.toFixed(step < 1 ? 2 : 0);
    value.defaultValue = format(initial);
    const setValue = bind(target, key, ['shape', 'size', 'resolution'].includes(section));
    input.addEventListener('input', () => {
      value.value = format(input.valueAsNumber);
      setValue(input.valueAsNumber);
    });
    row.append(label, input, value);
    form.querySelector(group).append(row);
    return row;
  }

  choices('#surface', 'object', ['ellipsoid', 'toroid']);
  choices('#shading', 'mode', ['wireframe', 'gouraud', 'phong']);
  const shininess = slider('#shading', 'material', 'shininess', 'Shininess', 1, 128, 1);
  const textureGroup = form.querySelector('#texture');
  const toggle = form.querySelector('#useTexture');
  const setTextureEnabled = bind(state, 'useTexture', false);
  toggle.defaultChecked = state.useTexture;
  toggle.addEventListener('change', () => setTextureEnabled(toggle.checked));
  choices('#texture', 'texture', ['checker', 'brick']);
  slider('#texture', null, 'textureRepeat', 'Repeat', 1, 12, 1);
  slider('#shape', 'shape', 'e1', 'Profile ε₁', 0.1, 4, 0.05);
  slider('#shape', 'shape', 'e2', 'Outline ε₂', 0.1, 4, 0.05);
  const alpha = slider('#shape', 'shape', 'alpha', 'Ring α', 1.01, 4, 0.01);
  for (const axis of ['x', 'y', 'z']) {
    slider('#size', 'size', axis, axis.toUpperCase(), 0.2, 4, 0.05);
  }
  // Multiples of four sample the principal axes and the exact extrema.
  slider('#resolution', 'resolution', 'u', 'U segments', 8, 256, 4);
  slider('#resolution', 'resolution', 'v', 'V segments', 4, 128, 4);

  function updateVisibility() {
    alpha.hidden = state.object !== 'toroid';
    shininess.hidden = state.mode === 'wireframe';
    textureGroup.hidden = state.mode === 'wireframe';
    // A disabled fieldset keeps its first legend interactive, including the toggle.
    textureGroup.disabled = !state.useTexture;
  }
  updateVisibility();
  form.addEventListener('reset', () => {
    let geometryChanged = false;
    for (const { target, key, geometry, initial } of settings) {
      if (geometry && target[key] !== initial) geometryChanged = true;
      target[key] = initial;
    }
    updateVisibility();
    onChange(geometryChanged);
  });
}
