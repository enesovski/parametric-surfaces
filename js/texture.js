// OWNER: B — textures for parametric texture mapping.

function uploadTexture(gl, source) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.bindTexture(gl.TEXTURE_2D, null);
  return texture;
}

export function createCheckerTexture(gl, size = 512, squares = 8) {
  const image = new ImageData(size, size);
  const dark = [42, 74, 106, 255];
  const light = [255, 249, 232, 255];
  for (let y = 0; y < size; y++) {
    const row = Math.floor(y * squares / size);
    for (let x = 0; x < size; x++) {
      const column = Math.floor(x * squares / size);
      image.data.set((row + column) % 2 ? dark : light, (y * size + x) * 4);
    }
  }
  return uploadTexture(gl, image);
}

export async function loadImageTexture(gl, url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  // The first row in the image corresponds to the top of the UV domain.
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  try {
    return uploadTexture(gl, image);
  } finally {
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }
}
