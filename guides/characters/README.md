# Eight free CC0 human models for Blender and games

Choose the mannequin for a T-pose silhouette, the pedestrian for a static street scene or the racer for a helmeted figure. These eight GLBs have **no skin, skeleton or animation clips**. To animate the limbs, plan to add a rig and skin weights. The faceted T-pose model still has 18,976 triangles, so check the actual budget before putting a crowd in a scene.

![Top row from left to right shows a mannequin, a faceted T-pose figure and two standing adults. Bottom row shows a businesswoman, a pedestrian, a motorcycle racer and a cyclist.](poses.png)

The table follows the preview from left to right. All eight AI-generated models are [CC0](../../LICENSE). The previews use a common 1.75 m height including shoes and helmets. Downloads keep the original bounds measured below.

| Model preview | GLB bytes | Triangles | Height (m) | Depth (m) |
| --- | ---: | ---: | ---: | ---: |
| [Human Figure T-Pose](https://mint.gg/free-3d-models/human-figure-t-pose) | [1,162,644](https://mint.gg/free-3d-models/download/human-figure-t-pose.glb?ref=github-free-3d-models) | 19,194 | 1.892 | 0.322 |
| [Low Poly Human Character](https://mint.gg/free-3d-models/low-poly-human-character) | [1,287,312](https://mint.gg/free-3d-models/download/low-poly-human-character.glb?ref=github-free-3d-models) | 18,976 | 1.898 | 0.335 |
| [Realistic Human](https://mint.gg/free-3d-models/realistic-human) | [1,327,104](https://mint.gg/free-3d-models/download/realistic-human.glb?ref=github-free-3d-models) | 19,602 | 1.901 | 0.369 |
| [Realistic Female Character](https://mint.gg/free-3d-models/realistic-female-character) | [1,510,708](https://mint.gg/free-3d-models/download/realistic-female-character.glb?ref=github-free-3d-models) | 19,404 | 1.904 | 0.335 |
| [Businesswoman Character](https://mint.gg/free-3d-models/businesswoman-character) | [1,361,328](https://mint.gg/free-3d-models/download/businesswoman-character.glb?ref=github-free-3d-models) | 19,368 | 1.903 | 0.393 |
| [Walking Pedestrian Man](https://mint.gg/free-3d-models/walking-pedestrian-man) | [1,459,244](https://mint.gg/free-3d-models/download/walking-pedestrian-man.glb?ref=github-free-3d-models) | 19,204 | 1.902 | 0.856 |
| [Motorcycle Racer Character](https://mint.gg/free-3d-models/motorcycle-racer-character) | [1,724,052](https://mint.gg/free-3d-models/download/motorcycle-racer-character.glb?ref=github-free-3d-models) | 19,086 | 1.907 | 0.381 |
| [Road Cyclist Character](https://mint.gg/free-3d-models/road-cyclist-character) | [1,281,620](https://mint.gg/free-3d-models/download/road-cyclist-character.glb?ref=github-free-3d-models) | 19,588 | 1.907 | 0.350 |

## Put a figure on the floor at a chosen height

The pedestrian is about 0.856 m deep because of the stride. Allow space in front and behind when placing it. For a narrow display, the standing woman needs about 0.335 m at the original scale.

In Blender, import the GLB, select the mesh and scale uniformly by the desired height divided by its current Z dimension. For example, the standing man in the white shirt needs a factor of about 0.921 to reach 1.75 m. In front view, move the lowest point of the shoes to Z = 0.

For a repeatable result, save [ground.py](ground.py) beside a downloaded model. With Blender on your path, run this command from that folder.

```sh
blender --background --factory-startup --python-exit-code 1 --python ground.py -- realistic-human.glb standing-175.glb 1.75
```

Use the actual downloaded filename as the first argument. The second must be a new filename. The last is the total height in meters. The script uses an empty background scene, exports a copy, then reopens it to check the floor and height within 0.1 mm. Tested in Blender 5.1.1 with the eight files above.

The measurements use the original GLB position bounds and triangle indices. Depth includes clothing, accessories and the full pose. The rest of the [character catalog](../../categories/characters.md) has separate specifications.

## Find free CC0 props from your assistant

Need static CC0 props or furniture to stage beside a character in Blender? [Connect Mint’s free library](https://mcp.mint.gg/?utm_source=github.com&utm_medium=referral&utm_campaign=free_3d_models_chars_guide#free-library) in Claude, Cursor, VS Code, or Codex with no Mint account or Credits.

> Find three free CC0 wooden chairs in Mint's free library. Show a preview and GLB download link for the one with the fewest triangles. Use existing models only.

For direct MCP setup, use Streamable HTTP (`POST`) at `https://mcp.mint.gg/mcp/library` (covers a subset of the web catalog). Call `search_free_3d_models` with `{"query":"wooden chair","limit":3}`, then pass a returned `slug` to `show_free_3d_model` (`related` results are alternatives). Custom AI generation through `https://mcp.mint.gg/mcp` requires a Mint account and paid Credits.
