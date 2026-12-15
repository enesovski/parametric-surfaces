# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

CS465 (Bilkent) Assignment 3: a WebGL app that renders superquadric **ellipsoid** and **toroid** surfaces in wireframe, Gouraud and Phong modes, with interactive size/shape controls, mouse camera (orbit/pan/zoom) and **parametric texture mapping**. Two-person team; the full work split, timeline and math are in `plan.md` — read it before making changes.

**Language:** the user writes in Turkish, but all code — identifiers, comments, commit messages, README — is written in **English**.

## Hard constraints (from the assignment)

- **No third-party graphics wrappers** (three.js, twgl, gl-matrix, etc.). Raw WebGL2 + our own `js/math.js` only.
- Any code adapted from an external source must have a comment at the top of that function/segment stating the source and how it was modified.
- Gouraud lighting must be computed in the **vertex shader**; Phong lighting in the **fragment shader**. Don't merge these paths.
- Camera must be mouse-driven (slider/keyboard-only control loses half the points).

## Running

No build step, no dependencies. Serve the folder (textures need HTTP, not `file://`):

```
python3 -m http.server 8000   # then open http://localhost:8000
```

There is no test suite or linter.

## Architecture

Plain ES modules under `js/`, split by owner so the two students can work in parallel without conflicts:

- **Geometry + UI (Person A):** `superquadric.js` produces a `Mesh` (`positions`, `normals`, `uvs`, `triIndices`, `lineIndices` — typed arrays, `Uint32Array` indices); `ui.js` mutates a shared `state` object and calls `onChange(geometryChanged)`.
- **Rendering (Person B):** `renderer.js` (`createRenderer(gl)` → `setMesh`, `draw({mode, useTexture, view, projection, model, light, material})`), `shaders.js`, `gl-utils.js`, `camera.js` (`createCamera(canvas)` → view/projection matrices), `texture.js`.
- **Shared:** `math.js` (mat4/vec3) and `main.js`, which wires state → mesh generation → renderer each frame. Regenerate the mesh only when geometry parameters change.

Every file starts with an `OWNER: A` / `OWNER: B` header; only touch the other person's files when asked. `state` (all user-controllable values and defaults) is defined in `main.js`; all controls live in `ui.js`.

Conventions: matrices are column-major `Float32Array(16)` (`math.js`). Meshes are generated in object space with **+z up** (as in the formulas); `main.js`'s model matrix rotates them to the **+y-up** world the camera uses. Light position is in world space.

These interfaces are the contract between the two halves (defined in `plan.md` §2); changing a signature requires updating both sides.

## Geometry gotchas

- Use the signed power `spow(x,e) = sign(x)*|x|^e` everywhere in the parametric formulas.
- Size is given as a bounding box; for the toroid `a1 = size.x / (2(α+1))`, not `size.x/2`.
- Barr's analytic normal has exponent `2−e`, which blows up when `e > 2`; fall back to cross product of partial derivatives / averaged face normals and guard against NaN/Infinity.
- Duplicate the seam vertices (`uSegments + 1` columns) so UVs don't wrap incorrectly.
- Normals are transformed with `transpose(inverse(modelView))` because scaling is non-uniform.
