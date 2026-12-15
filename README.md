# CS465 Assignment 3 · Superquadric surfaces

An interactive WebGL2 viewer for superquadric ellipsoids and toroids. It implements wireframe, Gouraud and Phong rendering and demonstrates **parametric texture mapping** on both surfaces.

## Run locally

Extract the entire archive. From the folder containing `index.html`, run the following command with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [the viewer](http://127.0.0.1:8000/) in a browser with WebGL2 enabled. Use HTTP so the browser can load the ES modules and local texture. No build step, downloads or third-party libraries are required. Stop the server with Ctrl+C.

## Controls

| Control | Effect |
| --- | --- |
| Surface | Switch between Ellipsoid and Toroid while keeping the current dimensions and camera. |
| Shading | Choose Wireframe, Gouraud or Phong. Shininess controls the size of the highlight. |
| Texture mapping | Enable in either shaded mode, select Checker or Brick and set Repeat from 1 to 12 on both UV axes. Wireframe preserves these settings. |
| Profile ε₁ and Outline ε₂ | Change the cross-section and outline. Values below 1 make the surface boxier. Values above 2 introduce inward curves. |
| Ring α | Adjust the ratio of ring radius to tube radius on a toroid. Values near 1 narrow the hole. |
| Bounding box | Set full object-space dimensions. Z is the vertical dimension after the model rotation. |
| Mesh resolution | Set the number of U and V segments. More segments give a smoother approximation. |
| Left drag | Orbit around the current target. Drag downward to see the ring from above. |
| Middle drag (press the wheel) or Shift + left drag | Pan in the camera plane. |
| Wheel | Zoom in or out. |
| Double-click the canvas | Reset only the camera. |
| Reset settings | Restore the original surface, material and texture settings while keeping the camera. |

## Demo

For a shading comparison, turn the texture off, set U and V to 16 and 8, and set shininess to 96. Switch between Gouraud and Phong at the same camera angle. A highlight between vertices can disappear in Gouraud because its lighting is evaluated only at the vertices.

For the textured views below, select Phong, set U and V to 160 and 96, and use shininess 60. Orbit to inspect the seams, then change Repeat to compare tile density.

| Image | Dimensions X × Y × Z | ε₁ / ε₂ | α | Repeat |
| --- | --- | --- | --- | --- |
| [Checker ellipsoid](screenshots/ellipsoid-checker.png) | 2.65 × 2.25 × 2.45 | 0.65 / 0.70 | — | 2 |
| [Brick toroid](screenshots/toroid-brick.png) | 3.55 × 3.30 × 0.95 | 0.90 / 0.80 | 2.45 | 5 |

## Rendering notes

- The mesh samples longitude ω and profile angle η. Each parameter is normalized from its own interval to [0, 1] to form U and V. Seam vertices share positions but carry distinct UV endpoints. The ellipsoid's longitude lines converge at the poles, so the pattern narrows there.
- The renderer shares vertex buffers between the grid and triangle draws. Geometry edits rebuild the mesh. Shading, texture and camera edits reuse it.
- Gouraud evaluates lighting in the vertex shader. Phong interpolates eye-space position and normal, renormalizes the normal and evaluates lighting in the fragment shader. Both use the inverse-transpose normal matrix and transform the world light into eye space.
- Both shaded modes sample the repeated UVs per fragment. The texture multiplies the sum of ambient and diffuse lighting. Specular highlights are added separately. Mipmaps and trilinear filtering reduce aliasing at a distance.
- The checker is generated in `js/texture.js`. The brick image is an original 512 × 512 SVG in `textures/brick.svg` with staggered rows and tileable grain. The checker is also the fallback during loading or if the image fails to decode.

## Contributions and references

| Contributor (Git author) | Work |
| --- | --- |
| EceNurKizikli | Project scaffold, shared math and application loop, superquadric geometry, normals, UVs and grid indices. |
| EnesCeran | WebGL2 renderer, shaders, camera, control panel integration, texture mapping and demo images. |

The geometry follows A. H. Barr, *Superquadrics and Angle-Preserving Transformations* (1981), and A. Jaklič, A. Leonardis and F. Solina, *Segmentation and Recovery of Superquadrics* (2000), section 2.2. See `js/superquadric.js` for the equations and handling of singularities.
