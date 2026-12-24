// The ZIP files on mint.gg/bundles that hold a whole category at once. Every model in them is also free on its own page.
const PACKS = {
  vehicles: { name: "vehicles", holds: "1,127 cars, aircraft, boats, trains and construction machines", categories: ["cars", "aircraft", "boats", "trains-transit", "construction"] },
  characters: { name: "characters", holds: "1,807 characters, clothes and accessories", categories: ["characters", "clothing"] },
  architecture: { name: "architecture", holds: "1,727 buildings, street props, trees, plants and rocks", categories: ["buildings", "street-props", "trees", "plants", "garden-outdoor", "rocks-nature"] },
  animals: { name: "animals", holds: "1,168 animals, from pets to dinosaurs", categories: ["wild-animals", "dinosaurs", "sea-life", "pets", "farm-animals", "birds", "insects"] },
  medical: { name: "medical", holds: "623 medical and science models", categories: ["medical-science"] },
  interiors: { name: "interiors", holds: "906 models of furniture, kitchens, offices, electronics and food", categories: ["furniture", "kitchen", "bathroom-home", "office-school", "electronics", "food", "fruits-vegetables"] },
  "game-props": { name: "game props", holds: "952 props: medieval, sci-fi, space, sports, toys, instruments and tools", categories: ["medieval-fantasy", "sci-fi", "space", "sports", "toys", "music", "tools", "camping"] },
  holiday: { name: "holiday", holds: "258 models for Christmas and other holidays", categories: ["christmas", "halloween-seasonal"] },
};
const PAGE = "https://mint.gg/bundles?ref=github-free-3d-models";

/** The paragraph on a category page about the pack that holds it, or null. */
export function packLine(category) {
  const entry = Object.entries(PACKS).find(([, pack]) => pack.categories.includes(category));
  if (!entry) return null;
  const [id, { name, holds }] = entry;
  return `Want them all at once? The [${name} pack](${PAGE}#pack-${id}) holds ${holds} as ZIP files, with a catalog and a script for Blender's asset browser: $19 once, no account. Each model stays free on its own.`;
}

/** The section of the README about the whole library as ZIP files. */
export const LIBRARY_DOWNLOAD = [
  "## The whole library in one go",
  "",
  `Every model is free one by one. If you want them all at once, [the library as ZIP files](${PAGE}) has 8,568 GLB models sorted into 38 categories, a catalog as CSV and JSON, and a script that puts them into Blender's asset browser: $49 once, no account, refund within 14 days. Packs on one subject, such as vehicles, characters or buildings, cost $19.`,
  "",
];

// Only categories of things with a hard surface: the service builds no people, anatomy, animals, plants, food, weapons or other brands.
const MADE_FOR_YOU = new Set(["bathroom-home", "buildings", "camping", "construction", "electronics", "furniture", "garden-outdoor", "kitchen", "music", "office-school", "sci-fi", "space", "sports", "street-props", "tools"]);
export const madeForYouLine = (slug) => MADE_FOR_YOU.has(slug)
  ? "Not in the list? [Mint builds one object for $79](https://mint.gg/3d-modeling-service?ref=github-free-3d-models#request) from your photos or a drawing, and you see it before you pay."
  : null;
