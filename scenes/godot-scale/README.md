# Free low-poly human character for Godot 4

[Download the Godot project ZIP](https://raw.githubusercontent.com/mintdotgg/free-3d-models/main/scenes/godot-scale/godot-human-scale.zip) or [download just the original character GLB](https://cdn.mint.gg/owned-artifacts/1f3903d1fde8cc424dc3909ea71c156c8953c00944e9fe57ae17e9e2d5307294).

Use this static T-pose to check the scale of a doorway, a prop or a level. The character stands 1.75 m tall in the included scene. The floor grid has 1 m squares, the yellow ruler has 25 cm ticks, and the cube measures 1 m on each side.

![A T-pose character beside a yellow height gauge and a green reference cube on a six by four meter grid](preview.png)

## Open the project

1. Extract the ZIP into an empty folder. Keep the scene files and `human.glb` together.
2. In Godot's Project Manager, choose **Import** and select `project.godot`. Allow the editor to finish importing the model and textures.
3. Run the project with **F5** to see the scene above. To compare a prop, open `studio.tscn`, hide **MeterCube**, and drag your prop into the scene beside the figure.

## Reuse the character in another scene

Copy `human.glb` and `reference.tscn` into the root of a Godot project that has neither filename. Drag `reference.tscn` into a 3D scene. Place the root node on the floor. Its origin is at the base of the figure. To use a different folder, edit the `res://human.glb` path in `reference.tscn` to match.

For a different height, scale the **Human175** root uniformly by your target height divided by 1.75. A factor of 0.8 makes a 1.40 m figure and keeps its feet at the same height. The arms extend sideways in this pose, so the full width is unsuitable for choosing a player collision radius.

## File details

The [Mint low-poly human character](https://mint.gg/free-3d-models/low-poly-human-character) is an AI-generated [CC0 model](../../LICENSE) with one mesh, 18,976 triangles, one material and three embedded textures. The original GLB is 1,287,312 bytes and about 1.898 units tall. The wrapper scene sets the height and ground offset without editing the GLB. It has no skeleton, animations, collisions or movement scripts.

Tested with Godot 4.4.1. The ZIP contains the GLB, [reference scene](reference.tscn), [studio scene](studio.tscn), [project settings](project.godot) and CC0 license. It runs offline without add-ons.
