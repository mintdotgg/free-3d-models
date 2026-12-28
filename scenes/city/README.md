# Free low-poly city street in GLB

[Open city.glb](city.glb) and select **Download raw file**. Import it in Blender with **File → Import → glTF 2.0**. The [CC0 license](../../LICENSE) allows commercial use and editing without attribution.

![A blue bus, motorcycle and yellow taxi on a two-lane street with apartment and office buildings](city.png)

The 32 × 23 m block has 33 independently selectable objects and 249,554 triangles including repeated objects. All textures are embedded in the 11,191,556-byte GLB. The preview uses external lighting. The scene is static and includes no rigs, collisions or driving logic.

For a driving prototype, select `taxi-1` and move it along the X axis. The taxi is 4.3 m long. The bus is 7.5 m and the motorcycle is 2 m. These are artistic scale choices. The standalone downloads use their original sizes.

## Individual CC0 models

The scene uses nine AI-generated Mint models plus a road, pavement, curb and painted markings built in Blender. Use the preview links to inspect a model or the GLB links to download it separately.

| Model preview | Original GLB | Triangles per copy |
| --- | ---: | ---: |
| [Low Poly Apartment Building](https://mint.gg/free-3d-models/low-poly-apartment-building) | [1,563,872 bytes](https://mint.gg/free-3d-models/download/low-poly-apartment-building.glb?ref=github-free-3d-models) | 18,720 |
| [Low Poly City Bus](https://mint.gg/free-3d-models/low-poly-city-bus) | [1,381,228 bytes](https://mint.gg/free-3d-models/download/low-poly-city-bus.glb?ref=github-free-3d-models) | 19,654 |
| [Low Poly Fire Hydrant](https://mint.gg/free-3d-models/low-poly-fire-hydrant) | [1,176,704 bytes](https://mint.gg/free-3d-models/download/low-poly-fire-hydrant.glb?ref=github-free-3d-models) | 19,922 |
| [Low Poly Motorcycle](https://mint.gg/free-3d-models/low-poly-motorcycle) | [1,337,784 bytes](https://mint.gg/free-3d-models/download/low-poly-motorcycle.glb?ref=github-free-3d-models) | 18,778 |
| [Low Poly Office Building](https://mint.gg/free-3d-models/low-poly-office-building) | [1,801,124 bytes](https://mint.gg/free-3d-models/download/low-poly-office-building.glb?ref=github-free-3d-models) | 19,448 |
| [Low Poly Street Lamp](https://mint.gg/free-3d-models/low-poly-street-lamp) | [1,240,684 bytes](https://mint.gg/free-3d-models/download/low-poly-street-lamp.glb?ref=github-free-3d-models) | 19,064 |
| [Low Poly Taxi](https://mint.gg/free-3d-models/low-poly-taxi) | [1,455,072 bytes](https://mint.gg/free-3d-models/download/low-poly-taxi.glb?ref=github-free-3d-models) | 19,086 |
| [Low Poly Traffic Light](https://mint.gg/free-3d-models/low-poly-traffic-light) | [1,118,600 bytes](https://mint.gg/free-3d-models/download/low-poly-traffic-light.glb?ref=github-free-3d-models) | 18,794 |
| [Low Poly Tree](https://mint.gg/free-3d-models/low-poly-tree) | [1,122,564 bytes](https://mint.gg/free-3d-models/download/low-poly-tree.glb?ref=github-free-3d-models) | 19,240 |

## Rebuild the scene

Save the nine GLBs in one directory, using the last segment of each preview URL plus `.glb` as the filename, for example `low-poly-taxi.glb`. From the repository root run the following command with Blender 5.1.1 on your path.

```sh
blender --background --factory-startup --python-exit-code 1 --python scenes/city/build.py -- /absolute/path/to/models
```

Use a separate background process as shown. The script resets the scene, overwrites the GLB and PNG next to the script, and reimports the GLB to check object count, vehicle lengths and road contact before rendering.

## Find more CC0 street props from your assistant

Need another static CC0 prop to add to this street scene? [Connect Mint’s free library](https://mcp.mint.gg/?utm_source=github.com&utm_medium=referral&utm_campaign=free_3d_models_city#free-library) in Claude, Cursor, VS Code, or Codex with no Mint account or Credits.

> Find up to three free CC0 street lamps in Mint's free library. Show a preview and GLB download link for each. If you only find a related model, label it as an alternative. Use existing models only.

For direct MCP setup, use Streamable HTTP (`POST`) at `https://mcp.mint.gg/mcp/library` (covers a subset of the web catalog). Call `search_free_3d_models` with `{"query":"street lamp","limit":3}`, then pass a returned `slug` to `show_free_3d_model`. Custom AI generation through `https://mcp.mint.gg/mcp` requires a Mint account and paid Credits.
