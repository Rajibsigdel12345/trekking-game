# Environment materials

The environment now uses the ABC trail kit textures in public/trail/textures. The kit's README states no licence; confirm its terms before publishing. The Poly Haven sets below remain in public/pbr but the scenery no longer loads them.

Five 1K CC0 sets from Poly Haven, stored locally in public/pbr.

- [Rocky Trail](https://polyhaven.com/a/rocky_trail)
- [Forest Ground 04](https://polyhaven.com/a/forest_ground_04)
- [Rock Face 03](https://polyhaven.com/a/rock_face_03)
- [Snow 02](https://polyhaven.com/a/snow_02)
- [Weathered Planks](https://polyhaven.com/a/weathered_planks)

Each set uses a diffuse JPEG in sRGB, an OpenGL normal map and a linear ARM map for ambient occlusion, roughness and metalness. The renderer shares maps between surfaces using the same set. The trail and ground use separate world-space texture scales.

## Additional materials

- [Bark Brown 02](https://polyhaven.com/a/bark_brown_02) from Poly Haven, CC0. Three local 1K maps cover the trunks of each tree type.
- User-supplied high_quality_square_texture_image_6ab7d0b9_2K.jpg provides the clothing and pack weave and surface relief.
- User-supplied Main_character_four_side_view_5c1f472e.jpg provides the face UV source and proportions. Vite bundles both supplied JPEGs with the game.
