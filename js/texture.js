// OWNER: B — textures for parametric texture mapping.
//
// state.texture is a key; at least two textures are required for the report screenshots:
//   'checker' — generated procedurally (no file)
//   one image from textures/ (power-of-two size, e.g. 512x512)

// TODO(B): procedural checkerboard texture.
export function createCheckerTexture(gl, size = 512, squares = 8) {}

// TODO(B): load an image into a texture (REPEAT wrap, LINEAR_MIPMAP_LINEAR + generateMipmap).
export function loadImageTexture(gl, url) {}
