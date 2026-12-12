# Free low-poly city street in GLB

[Open city.glb](city.glb) and select **Download raw file**. Import it in Blender with **File → Import → glTF 2.0**. The [CC0 license](../../LICENSE) allows commercial use and editing without attribution.

![A blue bus, motorcycle and yellow taxi on a two-lane street with apartment and office buildings](city.png)

The 32 × 23 m block has 33 independently selectable objects and 249,554 triangles including repeated objects. All textures are embedded in the 11,191,556-byte GLB. The preview uses external lighting. The scene is static and includes no rigs, collisions or driving logic.

For a driving prototype, select `taxi-1` and move it along the X axis. The taxi is 4.3 m long. The bus is 7.5 m and the motorcycle is 2 m. These are artistic scale choices. The standalone downloads use their original sizes.

## Individual CC0 models

The scene uses nine AI-generated Mint models plus a road, pavement, curb and painted markings built in Blender. Use the preview links to inspect a model or the GLB links to download it separately.

| Model preview | Original GLB | Triangles per copy |
| --- | ---: | ---: |
| [Low Poly Apartment Building](https://mint.gg/free-3d-models/low-poly-apartment-building) | [1,563,872 bytes](https://cdn.mint.gg/owned-artifacts/3babd9e2b65cb253eb2206ec450fc21e0ac8e834f39f4bed88f77e75dd6e454f) | 18,720 |
| [Low Poly City Bus](https://mint.gg/free-3d-models/low-poly-city-bus) | [1,381,228 bytes](https://cdn.mint.gg/owned-artifacts/53d8d0ab7eaeb04fae142733a4a0d8c2973f007055ae2f0535909f7e5ae103b0) | 19,654 |
| [Low Poly Fire Hydrant](https://mint.gg/free-3d-models/low-poly-fire-hydrant) | [1,176,704 bytes](https://cdn.mint.gg/owned-artifacts/921b561fc3379bd2e826b655b445cde28c251b71d0433842ceb539c0860f7827) | 19,922 |
| [Low Poly Motorcycle](https://mint.gg/free-3d-models/low-poly-motorcycle) | [1,337,784 bytes](https://cdn.mint.gg/owned-artifacts/7e299d92b16bdce17746c9ee898ba65ceff34d40c41aa4af2191c42c0bcebc3b) | 18,778 |
| [Low Poly Office Building](https://mint.gg/free-3d-models/low-poly-office-building) | [1,801,124 bytes](https://cdn.mint.gg/owned-artifacts/546d727b733455212cbb12f6b6c93fb0c366804765092700f8cf94223c3c8665) | 19,448 |
| [Low Poly Street Lamp](https://mint.gg/free-3d-models/low-poly-street-lamp) | [1,240,684 bytes](https://cdn.mint.gg/owned-artifacts/9cab99e482b6ef8c6d4c0ee8cd4ae8ee9f2e5afbcc8e6fbfb48bc21b1f59a8fd) | 19,064 |
| [Low Poly Taxi](https://mint.gg/free-3d-models/low-poly-taxi) | [1,455,072 bytes](https://cdn.mint.gg/owned-artifacts/df597fbda2a17d6e8bf92124a0635c6476a461cabdd0514e0cdab4e26fc941d2) | 19,086 |
| [Low Poly Traffic Light](https://mint.gg/free-3d-models/low-poly-traffic-light) | [1,118,600 bytes](https://cdn.mint.gg/owned-artifacts/e33434f550428576235c5dad589a0ab5e4c69a60d1df92fde48a88bf5ea6e3cf) | 18,794 |
| [Low Poly Tree](https://mint.gg/free-3d-models/low-poly-tree) | [1,122,564 bytes](https://cdn.mint.gg/owned-artifacts/967d18faa5cb1eb1dc57dbc3bedafc9cf44e8894ad9ec370081d32166c2242e5) | 19,240 |

## Rebuild the scene

Save the nine GLBs in one directory, using the last segment of each preview URL plus `.glb` as the filename, for example `low-poly-taxi.glb`. From the repository root run the following command with Blender 5.1.1 on your path.

```sh
blender --background --factory-startup --python-exit-code 1 --python scenes/city/build.py -- /absolute/path/to/models
```

Use a separate background process as shown. The script resets the scene, overwrites the GLB and PNG next to the script, and reimports the GLB to check object count, vehicle lengths and road contact before rendering.
