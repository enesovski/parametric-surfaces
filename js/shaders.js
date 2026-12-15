// OWNER: B — GLSL ES 3.00 shader sources.
//
// Gouraud: lighting computed in the VERTEX shader, color interpolated.
// Phong:   lighting computed in the FRAGMENT shader, normal/position interpolated.
// Keep these two paths separate (graded separately).

const vertexHeader = `#version 300 es
layout(location = 0) in vec3 aPosition;
uniform mat4 uModelView;
uniform mat4 uProjection;
`;

const fragmentHeader = `#version 300 es
precision highp float;
out vec4 fragColor;
`;

// Both modes use the same Phong reflection model, evaluated at different stages.
// Keep specular separate so a surface texture can tint just the base color.
const lighting = `
uniform vec3 uLightPosition;
uniform vec3 uLightAmbient, uLightDiffuse, uLightSpecular;
uniform vec3 uMaterialAmbient, uMaterialDiffuse, uMaterialSpecular;
uniform float uShininess;

void illuminate(vec3 position, vec3 normal, out vec3 base, out vec3 specular) {
  vec3 N = normalize(normal);
  vec3 L = normalize(uLightPosition - position);
  float diffuse = max(dot(N, L), 0.0);
  base = uLightAmbient * uMaterialAmbient + diffuse * uLightDiffuse * uMaterialDiffuse;
  specular = vec3(0.0);
  if (diffuse > 0.0) {
    vec3 V = normalize(-position);
    vec3 R = reflect(-L, N);
    float highlight = pow(max(dot(R, V), 0.0), uShininess);
    specular = highlight * uLightSpecular * uMaterialSpecular;
  }
}
`;

const shadedVertex = `${vertexHeader}
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUV;
uniform mat3 uNormalMatrix;
out vec2 vUV;
`;

const shadedFragment = `${fragmentHeader}
in vec2 vUV;
uniform sampler2D uTex;
uniform bool uUseTexture;
uniform float uRepeat;

vec4 surfaceColor(vec3 base, vec3 specular) {
  vec3 albedo = uUseTexture ? texture(uTex, vUV * uRepeat).rgb : vec3(1.0);
  return vec4(base * albedo + specular, 1.0);
}
`;

export const SHADERS = {
  wireframe: {
    vertex: `${vertexHeader}
void main() {
  gl_Position = uProjection * (uModelView * vec4(aPosition, 1.0));
}`,
    fragment: `${fragmentHeader}
void main() {
  fragColor = vec4(0.95, 0.75, 0.58, 1.0);
}`,
  },

  gouraud: {
    vertex: `${shadedVertex}
out vec3 vBase, vSpecular;
${lighting}
void main() {
  vec4 position = uModelView * vec4(aPosition, 1.0);
  illuminate(position.xyz, uNormalMatrix * aNormal, vBase, vSpecular);
  vUV = aUV;
  gl_Position = uProjection * position;
}`,
    fragment: `${shadedFragment}
in vec3 vBase, vSpecular;
void main() {
  fragColor = surfaceColor(vBase, vSpecular);
}`,
  },

  phong: {
    vertex: `${shadedVertex}
out vec3 vPosition, vNormal;
void main() {
  vec4 position = uModelView * vec4(aPosition, 1.0);
  vPosition = position.xyz;
  vNormal = uNormalMatrix * aNormal;
  vUV = aUV;
  gl_Position = uProjection * position;
}`,
    fragment: `${shadedFragment}
in vec3 vPosition, vNormal;
${lighting}
void main() {
  vec3 base, specular;
  illuminate(vPosition, vNormal, base, specular);
  fragColor = surfaceColor(base, specular);
}`,
  },
};
