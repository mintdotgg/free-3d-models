# Free 3D print files for a modular desk organizer

[Download the STL and 3MF bundle](https://raw.githubusercontent.com/mintdotgg/free-3d-models/main/printables/desk-organizer/desk-organizer.zip) · [CC0 license](../../LICENSE)

Print a shallow base and choose the inserts you need. The base takes up 162 × 110 mm on a desk. The bins lift out individually, so you can take small parts to your workbench and put them back without emptying the tray.

![Render of a navy base holding a long orange tray, a cream tray and a teal pen cup, with a yellow small bin beside it](desk.png)

The image is a render. The parts have been checked in software and have not been physically printed. Choose your own filament colors.

## Check the fit before printing

Download the full-size paper template for [A4](fit-a4.pdf) or [US Letter](fit-letter.pdf). Both show the same organizer. Print one sheet at **100%** or **Actual size**. Measure between the two end marks on the 100 mm bar. If it measures 96 mm, for example, your printer reduced the template to 96%. Turn off automatic page fitting and try again.

Cut around the outside of the base and set the paper where the organizer will sit. Open and close the drawer to check for obstructions. Measure the vertical clearance separately. A drawer with 45 mm of clearance leaves 7.4 mm above the shallow bins. Allow space for anything sticking out of them.

## Choose your layout

- **Desk set shown above:** Print one base, one long tray, one medium tray and one pen cup. Place the long tray across the front. The other two fit side by side behind it. The extra yellow bin shown outside the base is optional.
- **Shallow drawer:** Swap the pen cup for one small bin. The assembled height drops from 86.6 mm to 37.6 mm.
- **Six compartments:** Print one base and six small bins. Arrange them in two rows of three. Each bin has a 47 × 47 mm opening with rounded corners.

## Download individual parts

Choose one format per part. Dimensions are outside width × depth × height in millimeters. STL is unitless, so import it in millimeters. The 3MF files contain geometry in millimeters without printer profiles.

| Part | Size (mm) | STL | 3MF |
| --- | --- | --- | --- |
| Base | 162 × 110 × 16 | [base.stl](https://raw.githubusercontent.com/mintdotgg/free-3d-models/main/printables/desk-organizer/base.stl) | [base.3mf](https://raw.githubusercontent.com/mintdotgg/free-3d-models/main/printables/desk-organizer/base.3mf) |
| Long tray | 155 × 51 × 26 | [long.stl](https://raw.githubusercontent.com/mintdotgg/free-3d-models/main/printables/desk-organizer/long.stl) | [long.3mf](https://raw.githubusercontent.com/mintdotgg/free-3d-models/main/printables/desk-organizer/long.3mf) |
| Medium tray | 103 × 51 × 36 | [medium.stl](https://raw.githubusercontent.com/mintdotgg/free-3d-models/main/printables/desk-organizer/medium.stl) | [medium.3mf](https://raw.githubusercontent.com/mintdotgg/free-3d-models/main/printables/desk-organizer/medium.3mf) |
| Small bin | 51 × 51 × 36 | [small.stl](https://raw.githubusercontent.com/mintdotgg/free-3d-models/main/printables/desk-organizer/small.stl) | [small.3mf](https://raw.githubusercontent.com/mintdotgg/free-3d-models/main/printables/desk-organizer/small.3mf) |
| Pen cup | 51 × 51 × 85 | [pen-cup.stl](https://raw.githubusercontent.com/mintdotgg/free-3d-models/main/printables/desk-organizer/pen-cup.stl) | [pen-cup.3mf](https://raw.githubusercontent.com/mintdotgg/free-3d-models/main/printables/desk-organizer/pen-cup.3mf) |

## Slice and check the fit

1. Load each part separately, with the flat bottom on the bed and the opening facing up. Keep the scale at 100%. Check that the base and any brim or skirt fit your printer.
2. For a first fit check, print the base and one small bin. Place the bin against each corner. Check that it lifts out freely before printing copies.
3. The base has 158 × 106 mm of interior space. Three 51 mm bins plus two 1 mm gaps span 155 mm. Centering the group leaves 1.5 mm at each side. These are design clearances. Printer tolerances and first-layer spread can change them.

All five shapes were sliced in both formats in PrusaSlicer 2.7.2 with a 0.4 mm nozzle and 0.2 mm layers. Each file contained one closed solid. The three arrangements passed a mesh intersection check. Use your own printer profile and inspect the sliced layers.

## Make a custom insert

Open [Mint’s box generator](https://mint.gg/box-generator) and choose outer dimensions, no lid, one row and one column. Use a 2 mm wall, 1.6 mm floor and 6 mm corner radius. Enter the dimensions from the table and adjust the height.

For example, a 51 × 51 × 45 mm insert has the same footprint as the small bin and gives 9 mm more depth. Add the base floor thickness of 1.6 mm when checking drawer height.
