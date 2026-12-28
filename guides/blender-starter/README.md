# Mint Blender 4.2+ GLB Batch Inspector & Starter

A lightweight, self-contained **Blender 4.2+** `bpy` utility (`import_and_check_glb.py`) for batch-importing `.glb` / `.gltf` 3D assets, verifying world-space bounding-box dimensions in meters, auditing triangle/mesh/material counts, catching non-uniform scale or degenerate zero-size bounds, and optionally exporting `.fbx`.

Need a quick check or conversion without opening Blender? Use Mint's zero-upload browser tools:
- **[Online 3D Viewer](https://mint.gg/3d-viewer)** — inspect GLB, STL, OBJ, FBX, PLY, 3MF, DAE, 3DS, and STEP dimensions, triangles, cross-sections, and printer fit in your browser
- **[GLB to FBX Converter](https://mint.gg/glb-to-fbx)** — convert `.glb` files to static `.fbx` locally in your browser (no upload, no account)

## Quick start (Blender 4.2+ headless)

```bash
# Inspect one GLB or a folder of GLBs
blender --background --factory-startup --python-exit-code 1 \
  --python import_and_check_glb.py -- ./models

# Inspect recursively, fail on scale/dimension warnings, export FBX, and save JSON report
blender --background --factory-startup --python-exit-code 1 \
  --python import_and_check_glb.py -- ./models --recursive --strict \
  --export-fbx ./fbx_out --json-out glb-report.json
```

### What `import_and_check_glb.py` checks

1. **Imports via `bpy.ops.import_scene.gltf`** into a clean scene per file (or use `--keep-scene` to inspect multiple imports together).
2. **Evaluates world-space bounds in meters** using the active dependency graph (`X × Y × Z` in Blender Z-up coordinates) and reports the lowest Z coordinate so you know if a centered mesh needs lifting to sit on `Z = 0`.
3. **Counts triangles, mesh objects, and assigned materials** across all imported meshes.
4. **Flags geometry and transform anomalies**: non-uniform or negative object scales (`nonUniformScaleObjects`), degenerate zero-thickness bounding boxes (`zeroDimensions`), or missing meshes (`emptyMesh`).
5. **Optionally exports `.fbx`** (`--export-fbx <dir>`) with embedded textures (`path_mode="COPY"`, `embed_textures=True`, `apply_scale_options="FBX_SCALE_ALL"`).

## Verified CC0 sample GLBs (download & test right now)

Every model below comes directly from Mint's public **CC0 1.0** catalog ([`mintdotgg/free-3d-models`](https://github.com/mintdotgg/free-3d-models)) — **9,251 free CC0 3D models** (8,529 Mint originals + 722 external CC0 GLB imports) with direct `GLB` downloads on every model page (plus direct `FBX`, `OBJ+MTL`, `STL`, and `USDZ` export on eligible Mint originals, with no account required).

Dimensions in the table reflect catalog glTF Y-up `[width_X, height_Y, depth_Z]` meters; Blender's glTF 2.0 importer converts glTF Y-up to Blender Z-up automatically.

| Model | Category | Triangles | GLB Bytes | glTF Bounds (m) | Download & Model Page |
| --- | --- | ---: | ---: | --- | --- |
| **Bar Height Pub Table** | Furniture | 19,374 | 1,016,240 | `1.2216 × 1.9002 × 1.2227` | [GLB](https://cdn.mint.gg/owned-artifacts/1112670c840c37dbc61cc5c388b2f786ae3b93debd8ccff81bcc367936f240b3) · [Page](https://mint.gg/free-3d-models/bar-height-pub-table) |
| **Barrel Chair** | Furniture | 18,578 | 1,537,668 | `1.8137 × 1.908 × 1.8324` | [GLB](https://cdn.mint.gg/owned-artifacts/3fb81a8d35092b9a53f28b45080170aa82daf34274bc410eff7a9404d61b9451) · [Page](https://mint.gg/free-3d-models/barrel-chair) |
| **Cafe Bistro Table** | Furniture | 18,966 | 1,232,812 | `1.7961 × 1.9061 × 1.7929` | [GLB](https://cdn.mint.gg/owned-artifacts/c002d8e0290717d8f98736217c4d1477fbcf4031902190e449f26e9c10efa1ef) · [Page](https://mint.gg/free-3d-models/cafe-bistro-table) |
| **Adjustable Wrench** | Tools | 19,826 | 1,780,856 | `0.1654 × 1.9045 × 0.5211` | [GLB](https://cdn.mint.gg/owned-artifacts/d79ad22bd86d5b4363cde829f4ead2849cc1118f9d5211469e7715133f1c8ac5) · [Page](https://mint.gg/free-3d-models/adjustable-wrench) |
| **2-in-1 Convertible Laptop** | Electronics | 19,744 | 1,516,608 | `1.9224 × 1.2064 × 1.414` | [GLB](https://cdn.mint.gg/owned-artifacts/188226c3a40fc67383d62d455b7d9f16bf4e7ce29eb33a73b939f0c980787ea0) · [Page](https://mint.gg/free-3d-models/2-in-1-convertible-laptop) |
| **1920s Vintage Touring Car** | Cars | 19,428 | 1,769,904 | `1.1046 × 1.2595 × 1.9017` | [GLB](https://cdn.mint.gg/owned-artifacts/21631ae7cf9eaf8dfde90a5c02dadc913d8f9772ee4c072cd8eb8b3c50ac7560) · [Page](https://mint.gg/free-3d-models/1920s-vintage-touring-car) |

Quick download test in bash/zsh:

```bash
mkdir -p ./models
curl -fsSL -o ./models/bar-height-pub-table.glb \
  "https://cdn.mint.gg/owned-artifacts/1112670c840c37dbc61cc5c388b2f786ae3b93debd8ccff81bcc367936f240b3"
curl -fsSL -o ./models/barrel-chair.glb \
  "https://cdn.mint.gg/owned-artifacts/3fb81a8d35092b9a53f28b45080170aa82daf34274bc410eff7a9404d61b9451"

blender --background --factory-startup --python-exit-code 1 \
  --python import_and_check_glb.py -- ./models
```

### Find another GLB to inspect

[Connect Mint’s free library to your assistant](https://mcp.mint.gg/?utm_source=github.com&utm_medium=referral&utm_campaign=blender_glb#free-library) and try this request in Claude or Cursor.

> Find a free CC0 chair for my Blender scene. Show me a preview and a GLB download link. If you only find a related model, tell me how it differs. Use existing models only.

Download the GLB into `./models` and rerun the inspector above to check its dimensions and triangle count.

The free library covers a subset of the catalog and requires no Mint account or Credits. For manual MCP setup, use Streamable HTTP at `https://mcp.mint.gg/mcp/library`. The tool `search_free_3d_models` returns model slugs for `show_free_3d_model`.

## Mint Resources for Blender Workflows

- **[Free 3D Models for Blender](https://mint.gg/free-3d-models/for/blender)** — browse 9,251 public-domain CC0 assets (8,529 Mint originals + 722 external CC0 GLB imports; `GLB` on every model page; direct `FBX`, `OBJ+MTL`, `STL`, and `USDZ` on eligible Mint originals; free, no account)
- **Free local browser tools (no upload, no account):** [Online 3D Viewer](https://mint.gg/3d-viewer) · [FBX Viewer](https://mint.gg/fbx-viewer) · [glTF Validator](https://mint.gg/gltf-validator) · [Polygon Reducer](https://mint.gg/polygon-reducer) · [GLB to FBX](https://mint.gg/glb-to-fbx) · [glTF to FBX](https://mint.gg/gltf-to-fbx) · [OBJ to GLB](https://mint.gg/obj-to-glb) · [GLB to OBJ](https://mint.gg/glb-to-obj) · [GLB to STL](https://mint.gg/glb-to-stl) — zero-upload browser conversion, validation, and inspection
- **[Game-Ready Assets Checklist](https://mint.gg/game-ready-assets)** — polycount, scale, PBR, and export checks for Blender, Unity, Unreal Engine, and Godot
- **[Image to 3D](https://mint.gg/image-to-3d)** — generate custom textured PBR GLBs from product photos or concept art (Mint account + paid Credits; Low builds use up to 2,000 Credits; Credit Packs from $5)
- **[Mint 3D MCP Server](https://mint.gg/3d-mcp-server)** — connect Claude, ChatGPT, Codex, or Cursor over OAuth 2.1 (`https://mcp.mint.gg/mcp`) to generate custom GLBs (Mint account + paid Credits; Low builds use up to 2,000 Credits; Credit Packs from $5)
- **[Blender MCP vs Mint MCP](https://mint.gg/guides/blender-mcp)** — how local Blender scene scripting pairs with remote Mint MCP asset generation
- **[Mint Blender Add-on Docs](https://docs.mint.gg/integrations/blender-addon)** — browse your Mint account's Models, Worlds, and Asset Packs directly from Blender 4.2+
