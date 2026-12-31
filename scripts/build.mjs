#!/usr/bin/env node
// Generates README.md, categories/*.md, catalog.json and LICENSE from the
// Mint free 3D model catalog. Plain Node, no dependencies.
//
// Usage: node scripts/build.mjs [--live-only] <originals.json> <editions-or-public-feed.json> [outDir]
// The production feed at https://mint.gg/free-3d-models/catalog.json supplies
// the published language hubs and verifies the snapshot of Mint originals.
//
// --live-only: leave out models whose mint.gg page or preview image, and
// localized hubs whose page, do not answer 200 yet (for example a catalog
// update that is committed but not deployed). Needs network access.

import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LIBRARY_DOWNLOAD, madeForYouLine, packLine } from "./packs.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const liveOnly = args.includes("--live-only");
const [catalogPath, editionsPath, outArg] = args.filter((a) => !a.startsWith("--"));
if (!catalogPath || !editionsPath) {
  console.error("Usage: node scripts/build.mjs [--live-only] <originals.json> <editions-or-public-feed.json> [outDir]");
  process.exit(1);
}
const outDir = resolve(outArg ?? join(here, ".."));

const SITE = "https://mint.gg";
function imageUrlOf(m) {
  return new URL(m.image, SITE).href;
}
const HUB = `${SITE}/free-3d-models`;
const REF = "?ref=github-free-3d-models";
const RECENT_COUNT = 24;

const PUBLIC_FIELDS = [
  "slug", "name", "category", "categoryName", "style", "glbUrl", "glbBytes",
  "triangles", "meshes", "materials", "textures", "dimensionsMeters",
  "createdOn", "image", "frontImage", "description",
];

const LANGUAGE_NAMES = {
  es: "Español", "pt-BR": "Português (Brasil)", de: "Deutsch", fr: "Français",
  ja: "日本語", ko: "한국어", it: "Italiano", nl: "Nederlands", pl: "Polski",
  tr: "Türkçe", id: "Bahasa Indonesia", ru: "Русский",
};

const sourceCatalog = JSON.parse(readFileSync(catalogPath, "utf8"));
const editionInput = JSON.parse(readFileSync(editionsPath, "utf8"));
const publishedFeed = Array.isArray(editionInput) ? null : editionInput;
const sourceEditions = publishedFeed
  ? publishedFeed.localizedEditions.map((e) => ({ code: e.language, path: new URL(e.url).pathname }))
  : editionInput;
if (!Array.isArray(sourceCatalog) || sourceCatalog.length === 0) throw new Error("catalog is empty");

const modelUrl = (m) => `${HUB}/${m.slug}`;
// Named GLB link: a browser opens the model page (license, formats, preview) and the download starts as <slug>.glb;
// a program gets a redirect to the file. glbUrl in catalog.json stays the raw file URL.
const downloadUrl = (m) => `${HUB}/download/${m.slug}.glb${REF}`;
const frontImageUrlOf = (m) => new URL(m.frontImage, SITE).href;
const slugs = new Set();
for (const m of sourceCatalog) {
  for (const f of ["slug", "name", "category", "categoryName", "glbUrl", "image"]) {
    if (!m[f]) throw new Error(`model ${m.slug ?? "?"} is missing ${f}`);
  }
  if (slugs.has(m.slug)) throw new Error(`duplicate model slug: ${m.slug}`);
  slugs.add(m.slug);
}

if (publishedFeed) {
  if (publishedFeed.license?.url !== "https://creativecommons.org/publicdomain/zero/1.0/") {
    throw new Error("expected a published CC0 catalog");
  }
  const originals = publishedFeed.models.filter((m) => !m.creator);
  if (originals.length !== sourceCatalog.length) throw new Error("original count differs from production");
  const bySlug = new Map(originals.map((m) => [m.slug, m]));
  for (const m of sourceCatalog) {
    const published = bySlug.get(m.slug);
    const publishedFrontImage = published?.frontImage?.url ??
      publishedFeed.frontImageUrlTemplate?.replace("{slug}", m.slug);
    if (!published || published.url !== modelUrl(m) || published.image.url !== imageUrlOf(m) ||
        !m.frontImage || publishedFrontImage !== frontImageUrlOf(m)) {
      throw new Error(`model or preview differs from production: ${m.slug}`);
    }
  }
}

async function isLive(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { method: "HEAD", redirect: "follow" });
      if (res.status === 200) return true;
      if (res.status === 404) return false;
    } catch {}
  }
  return false;
}

async function filterLive(items, urlsOf) {
  const keep = [];
  const dropped = [];
  for (let i = 0; i < items.length; i += 16) {
    const batch = items.slice(i, i + 16);
    const ok = await Promise.all(batch.map(async (x) => (await Promise.all(urlsOf(x).map(isLive))).every(Boolean)));
    batch.forEach((x, j) => (ok[j] ? keep : dropped).push(x));
  }
  return { keep, dropped };
}

let catalog = sourceCatalog;
let editions = sourceEditions;
if (liveOnly) {
  const models = await filterLive(sourceCatalog, (m) => [`${HUB}/${m.slug}`, imageUrlOf(m)]);
  const eds = await filterLive(sourceEditions, (e) => [SITE + e.path]);
  catalog = models.keep;
  editions = eds.keep;
  console.log(`--live-only: kept ${catalog.length}/${sourceCatalog.length} models, ${editions.length}/${sourceEditions.length} languages`);
  if (models.dropped.length) console.log(`  not live yet: ${models.dropped.length} models`);
  if (eds.dropped.length) console.log(`  not live yet: ${eds.dropped.map((e) => e.code).join(", ")}`);
  if (catalog.length === 0) throw new Error("no live models; refusing to build an empty catalog");
}

const imageUrl = imageUrlOf;
const categoryUrl = (c) => `${HUB}/category/${c}`;
const cell = (s) => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ");
const attr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const fmtInt = (n) => Number(n).toLocaleString("en-US");
const fmtSize = (bytes) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
const languageName = (code) => {
  if (LANGUAGE_NAMES[code]) return LANGUAGE_NAMES[code];
  try { return new Intl.DisplayNames([code], { type: "language" }).of(code) ?? code; } catch { return code; }
};

// Categories, sorted by display name.
const categories = new Map();
for (const m of catalog) {
  if (!categories.has(m.category)) categories.set(m.category, { slug: m.category, name: m.categoryName, models: [] });
  categories.get(m.category).models.push(m);
}
const categoryList = [...categories.values()].sort((a, b) => a.name.localeCompare(b.name, "en"));

// Recently added: newest createdOn first; within the same date, one model per
// category in turn so the gallery is not a single category.
function recentlyAdded() {
  const byDate = catalog
    .map((m, i) => ({ m, i }))
    .sort((a, b) => (b.m.createdOn ?? "").localeCompare(a.m.createdOn ?? "") || a.i - b.i)
    .map((x) => x.m);
  const picked = [];
  const used = new Set();
  while (picked.length < Math.min(RECENT_COUNT, byDate.length)) {
    const seen = new Set();
    let added = false;
    for (const m of byDate) {
      if (picked.length >= RECENT_COUNT) break;
      if (used.has(m.slug) || seen.has(m.category)) continue;
      // Stay within the newest remaining date before moving to older ones.
      const newest = byDate.find((x) => !used.has(x.slug))?.createdOn;
      if (m.createdOn !== newest) continue;
      picked.push(m); used.add(m.slug); seen.add(m.category); added = true;
    }
    if (!added) {
      const next = byDate.find((x) => !used.has(x.slug));
      if (!next) break;
      picked.push(next); used.add(next.slug);
    }
  }
  return picked;
}

function thumb(m, width = 160) {
  return `<a href="${attr(modelUrl(m))}"><img src="${attr(imageUrl(m))}" width="${width}" alt="${attr(m.name)} 3D model"></a>`;
}

function buildReadme() {
  const total = catalog.length;
  const triangles = catalog.reduce((s, m) => s + (m.triangles ?? 0), 0);
  const L = [];
  L.push("# Free CC0 3D Models (GLB, FBX, OBJ, STL & USDZ)", "");
  L.push(
    `This snapshot links ${fmtInt(total)} free 3D models in ${categoryList.length} categories. Download a **GLB** from any model page without an account. All models are CC0, so you can use them in commercial projects without attribution.`,
    "",
    "**Looking for a specific model?** [Connect Mint MCP](https://mcp.mint.gg/?utm_source=github&utm_medium=readme&utm_campaign=free_models_first_preview) and ask “Find a free CC0 treasure chest under 2,000 triangles. Show me a preview, the GLB link and the license.” Search and previews need no Mint account or Credits.",
    "",
    `Mint made the models in this snapshot with AI. The [live library](${HUB}${REF}) also includes human-made models and scans, including the three Kenney vehicles below. Eligible Mint originals offer **FBX, OBJ+MTL, STL and USDZ**. Browse [free GLB models](${SITE}/free-glb-models) or [free CC0 models](${SITE}/free-cc0-3d-models).`,
    "",
  );
  L.push(
    "## Free animated characters",
    "",
    "[![A samurai walks, a girl dances, a robot runs, an android dances the Charleston and a soldier does jumping jacks](https://raw.githubusercontent.com/mintdotgg/free-animated-3d-characters/main/characters.webp)](https://mintdotgg.github.io/free-animated-3d-characters/)",
    "",
    "[Five CC0 characters with a skeleton and 20 motions each](https://github.com/mintdotgg/free-animated-3d-characters), as GLB, with a small third-person controller for three.js. [Play them in your browser](https://mintdotgg.github.io/free-animated-3d-characters/).",
    "",
    "## Free objects with working joints",
    "",
    "[![A robot arm pushes a grounded plug into a wall outlet and lets go](https://raw.githubusercontent.com/mintdotgg/mint-simulator-objects/main/examples/franka_plug.webp)](https://github.com/mintdotgg/mint-simulator-objects)",
    "",
    "[33 CC0 objects for robots, 29 of them with doors, drawers, levers or screws that really move](https://github.com/mintdotgg/mint-simulator-objects), among them a fridge, a microwave, a tool cabinet and a door with a working latch. Made for robots in Isaac Sim and MuJoCo (OpenUSD, MJCF and URDF), and as GLB with one node per moving part for games and the web. [Pull the doors and drawers in your browser](https://mintdotgg.github.io/mint-simulator-objects/), in real MuJoCo physics.",
    "",
    "## 2026 Free 3D Model Libraries Compared",
    "",
    "| Library | Catalog & focus | License | Account for downloads | Primary formats |",
    "| --- | --- | --- | --- | --- |",
    `| [Mint](${SITE}/free-cc0-3d-models) | CC0 models by Mint, human-made models, scans and transparent PNG cutouts | CC0 1.0 (commercial, no attribution) | No sign-up | GLB (direct); FBX, OBJ+MTL, STL, USDZ on eligible Mint originals; local browser 3MF conversion |`,
    "| [Printables](https://www.printables.com) | Community 3D-printing catalog (Prusa Research) | Per-model Creative Commons / creator-selected | No for standard free files (account for uploads, Clubs & community actions) | STL, 3MF |",
    "| [MakerWorld](https://makerworld.com) | Community 3D-printing & slicer-profile catalog (Bambu Lab) | Per-model Standard Digital File / Creative Commons | Required after limited guest downloads | 3MF, STL |",
    "| [Thingiverse](https://www.thingiverse.com) | Community 3D-printing archive (UltiMaker) | Per-model Creative Commons (check each page) | No | STL (often bundled in ZIP) |",
    "| [Sketchfab](https://sketchfab.com/3d-models) | Textured game, scan & AR/VR showcase (Epic Games) | Per-model Creative Commons (CC BY, CC0, NC/SA variants) & Store | Yes (free account) | glTF/GLB, OBJ, FBX (creator-dependent) |",
    "| [CGTrader](https://www.cgtrader.com/free-3d-models) | 3D marketplace with a free section (CG, games & prints) | Royalty-Free (no redistribution) / Editorial | Yes (free account) | OBJ, FBX, STL, BLEND, MAX, C4D (creator-dependent) |",
    "| [Sloyd](https://www.sloyd.ai/free-3d-models) | 738 free models (14 collections) | CC BY 4.0 (commercial, attribution required) | No | GLB, FBX, OBJ, STL |",
    "| [Poly Haven](https://polyhaven.com/license) / [Kenney](https://kenney.nl/support) | Curated PBR props & game kits | CC0 1.0 (commercial, no attribution) | No | Blend/glTF/FBX/USD (Poly Haven); GLB/FBX/OBJ/DAE/STL (Kenney) |",
    "",
    `Mint and Sloyd counts verified December 20, 2026. Competitor rows summarize public license, account, and format policies qualitatively with no third-party totals estimated — check the license on each model page before commercial use. Mint's catalog entries are static meshes (no skeletal rig). Free [CC0 3D models](${SITE}/free-cc0-3d-models) and browser tools require no sign-up; custom AI 3D generation requires a Mint account and paid Credits. Comparing platforms for hosting or downloads? See [Sketchfab alternatives](${SITE}/sketchfab-alternatives) and [Thingiverse alternative](${SITE}/thingiverse-alternative).`,
    "",
  );
  L.push(...LIBRARY_DOWNLOAD);
  L.push(
    "## Free low-poly city scene for Blender and games",
    "",
    "[Download the CC0 street scene and see its nine source models](scenes/city/). The single GLB includes two buildings, a bus, a taxi, a motorcycle and street furniture. Move each object independently.",
    "",
    "## Free human models and poses\n\n[Compare eight free human GLBs](guides/characters/) by pose, file size, triangle count and height. The guide includes a Blender script to scale a character and place its feet on the floor.",
    "",
    "## Free car models under 200 KB",
    "",
    "For a driving prototype, these three CC0 vehicles from Kenney’s Car Kit each fit a 200,000-byte GLB download budget. The preview pages link to the files.",
    "",
    "| Model preview | Triangles | GLB bytes |",
    "| --- | ---: | ---: |",
    "| [Open Wheel Race Car](https://mint.gg/free-3d-models/open-wheel-race-car) | 1,952 | 179,656 |",
    "| [Futuristic Track Car](https://mint.gg/free-3d-models/futuristic-track-car) | 2,068 | 185,548 |",
    "| [Luxury SUV](https://mint.gg/free-3d-models/luxury-suv) | 2,086 | 188,296 |",
    "",
    "For a different triangle or size budget, filter the [vehicle CSV](https://mint.gg/free-3d-models/category/cars/vehicles.csv) by `triangles` and `glb_bytes`. Each row includes the preview, file URL and dimensions in meters.",
    "",
    "For a close-up scene, browse [realistic car models](https://mint.gg/free-3d-models/style/realistic/cars). Their previews show the triangle count and GLB size for each model.",
    "",
  );
  L.push(
    "## Free 3D print files for a desk organizer",
    "",
    "[Download five STL and 3MF parts](printables/desk-organizer/) for a 162 \u00d7 110 mm base with removable trays. Choose a pen cup, a low drawer layout or six small bins.",
    "",
    "## Free Gridfinity 3D print files (42 mm starter kit)",
    "",
    "[Download five CC0 Gridfinity STL and 3MF parts](printables/gridfinity-starter/) \u2014 a 3 \u00d7 2 baseplate (126 \u00d7 84 mm) plus 1 \u00d7 1 and 2 \u00d7 1 bins in 3U and 6U heights with 6 \u00d7 2 mm magnet holes and stacking lips. Customize sizes or split for your print bed in [Mint\u2019s Gridfinity generator](https://mint.gg/gridfinity-generator), convert formats locally with [3MF to STL](https://mint.gg/3mf-to-stl) or [STL to 3MF](https://mint.gg/stl-to-3mf), or browse more [free 3D print files](https://mint.gg/free-3d-models/for/3d-printing).",
    "",
    "## Free Godot 4 human scale reference",
    "",
    "[Download the Godot project and character GLB](scenes/godot-scale/). Compare your props with a 1.75 m static figure, a meter grid and a reference cube.",
    "",
    "## Compare models in an AI assistant",
    "",
    "Try this in Meta AI / Muse or another assistant with web access:",
    "",
    "> Read https://mint.gg/free-3d-models/category/cars/vehicles.csv and find two cars under 200,000 bytes each. Give me each car’s triangle count, GLB size in bytes, and a link to its Mint preview.",
    "",
    "For recurring searches, the model picker can compare download sizes and triangle counts across categories. It includes eight measured examples for use offline. The skill contains one Markdown file and uses no Mint Credits.",
    "",
    "- **Perplexity Computer or Gemini Apps.** Download [SKILL.md](https://github.com/mintdotgg/free-3d-models/releases/download/model-picker-v1/SKILL.md) and upload it as a skill. [Perplexity instructions](https://www.perplexity.ai/hub/academy/how-to-use-computer-skills) · [Gemini instructions](https://support.google.com/gemini/answer/17094296)",
    "- **Claude.** In Customize → Skills, choose Create skill → Upload a skill and select the [model picker ZIP](https://github.com/mintdotgg/free-3d-models/releases/download/model-picker-v1/mint-model-picker.zip). [Claude instructions](https://support.claude.com/en/articles/12512180-use-skills-in-claude)",
    "",
    "### Find a model from your editor (free MCP, no account)",
    "",
    "[Connect Mint’s free library to Claude, Cursor, VS Code, or Codex](https://mcp.mint.gg/?utm_source=github&utm_medium=readme&utm_campaign=free_3d_models#free-library) — no Mint account, sign-in, or Credits required:",
    "",
    "```sh",
    "claude mcp add --transport http mint-library https://mcp.mint.gg/mcp/library   # Claude Code",
    "codex mcp add mint-library --url https://mcp.mint.gg/mcp/library               # Codex",
    "```",
    "",
    "> Find three pine trees in Mint’s free library. Show me the one with the fewest triangles, tell me who made it and give me its GLB link.",
    "",
    "For any MCP client, connect to `https://mcp.mint.gg/mcp/library` over Streamable HTTP and call `search_free_3d_models` (for example `{\"query\":\"pine tree\",\"limit\":3}`), then pass a returned `slug` to `show_free_3d_model` for the 3D preview and direct `glbUrl`. On Mint’s full server (`https://mcp.mint.gg/mcp`), `search_free_3d_models`, `show_free_3d_model`, and `make_simple_3d_model` (for clean printable boxes, gears, hooks, keychains, and more in GLB/STL/3MF) also work at 0 Credits without signing in.",
    "",
    "### Make a model you can’t find",
    "",
    "The catalog downloads, model picker, and parametric part maker are free. [Add Mint to Claude](https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Mint&connectorUrl=https%3A%2F%2Fmcp.mint.gg%2Fmcp) and [open this 0-Credit starter prompt](https://claude.ai/new?q=Use%20Mint%20to%20find%20a%20free%20CC0%20treasure%20chest%20GLB%2C%20or%20make%20a%203D-printable%20desk%20box%2080%20x%2060%20x%2040%20mm%20at%200%20Credits.%20Show%20me%20the%203D%20preview%20and%20download%20link.): it searches 9,000+ free CC0 models (`search_free_3d_models`) or builds parametric GLB/STL/3MF parts (`make_simple_3d_model`) at 0 Credits. Sign in to Mint only when you want custom AI-generated 3D models (`start_modeler_generation`, paid Credits; Low builds use up to 2,000 Credits; Credit Packs from $5).",
    "",
    "> Use Mint to find a free CC0 treasure chest GLB, or make a 3D-printable desk box 80 x 60 x 40 mm at 0 Credits. Show me the 3D preview and download link.",
    "",
    "**Or have it made.** Send Mint photos, a drawing or a short brief and get the finished model as GLB, FBX, OBJ, USDZ or a Blender file. [Order one object for $79, ten for $490, or 25 for $990 once](https://mint.gg/3d-modeling-service?ref=github-free-3d-models#request): Mint shows you pictures and a short film first, you pay only if you approve, and download files after payment. For ongoing work, the Studio plan is $990 a month for unlimited requests, one at a time: cancel any time, and get a full refund if you reject the first delivery. For hard-surface objects such as products, props, furniture, machines and buildings, not for people or animals. [See seven finished models](https://mint.gg/3d-modeling-service?ref=github-free-3d-models#studio).",
    "",
    "[![Left: one photo of a blue moka pot. Right: the 3D model Mint made from it](https://mint.gg/made-to-order/moka_pot-photo.webp)](https://mint.gg/3d-modeling-service?ref=github-free-3d-models#studio)",
    "",
  );
  L.push(
    "## Transparent 3D PNG cutouts & iframe embeds",
    "",
    "- **Transparent PNGs (1200×1200, CC0):** Browse transparent-background PNG cutouts (3D renders with instant search, backdrop preview, and 1-click Copy PNG) at [mint.gg/free-3d-models/png](https://mint.gg/free-3d-models/png?ref=github-free-3d-models) by [style](https://mint.gg/free-3d-models/png/style/realistic?ref=github-free-3d-models) or [collection](https://mint.gg/free-3d-models/png/collection/animals?ref=github-free-3d-models).",
    "- **1-click interactive 3D iframe embeds:** Every model page includes a hosted `<iframe src=\"https://mint.gg/free-3d-models/embed/<slug>\">` snippet for Notion, Webflow, Framer, WordPress, Wix, and docs.",
    "- **Free browser 3D tools:** View, convert, repair, reduce, and generate custom 3D print files (STL & 3MF) with zero sign-up at [mint.gg/tools](https://mint.gg/tools?ref=github-free-3d-models).",
    "",
  );
  L.push("## Browse by format, software & topic", "");
  L.push(
    `Every model page on mint.gg includes a direct **GLB** download, and Mint original model pages also offer direct **FBX, OBJ+MTL, STL, and USDZ** downloads (plus 1-click remix/customize in Mint's AI 3D Modeler):`,
    "",
    `- **Formats:** [GLB](${HUB}/format/glb) · [FBX](${HUB}/format/fbx) · [OBJ](${HUB}/format/obj) · [STL (3D printing)](${HUB}/format/stl) · [USDZ (Apple AR)](${HUB}/format/usdz) · [glTF](${HUB}/format/gltf) · [3MF](${HUB}/format/3mf)`,
    `- **3D software & engines:** [Blender](${HUB}/for/blender) · [Unity](${HUB}/for/unity) · [Unreal Engine](${HUB}/for/unreal-engine) · [Godot](${HUB}/for/godot) · [Roblox Studio](${HUB}/for/roblox-studio) · [Three.js](${HUB}/for/three-js) · [3D Printing](${HUB}/for/3d-printing)`,
    `- **Popular collections:** [Cars & Vehicles](${SITE}/free-3d-car-models) · [Characters](${SITE}/free-3d-character-models) · [Dinosaurs](${SITE}/free-3d-dinosaur-models) · [Animals](${SITE}/free-3d-animal-models) · [Buildings](${SITE}/free-3d-building-models) · [Furniture](${SITE}/free-3d-furniture-models) · [free low poly 3D models](${SITE}/free-low-poly-3d-models) · [Realistic PBR](${SITE}/free-realistic-3d-models) · [free 3D game assets](${SITE}/free-3d-game-assets)`,
    "",
  );
  L.push("## Browse by category", "");
  L.push("| Category | Models | On mint.gg |", "| --- | ---: | --- |");
  for (const c of categoryList) {
    L.push(`| [${cell(c.name)}](categories/${c.slug}.md) | ${c.models.length} | [${cell(c.name)} 3D models](${categoryUrl(c.slug)}) |`);
  }
  L.push(`| **Total** | **${fmtInt(total)}** | [All free 3D models](${HUB}) |`, "");
  L.push(
    `[View this snapshot](catalog.json) or [download the latest JSON catalog](https://raw.githubusercontent.com/mintdotgg/free-3d-models/main/catalog.json). ` +
      `Each record includes the model page (\`url\`), direct GLB download (\`glbUrl\`) and full preview URLs (\`imageUrl\` and \`frontImageUrl\`). ` +
      `The original \`image\` and \`frontImage\` paths resolve against \`https://mint.gg\`.`,
    "",
    `The [live Mint catalog](${HUB}/catalog.json) also includes credited third-party models and localized editions. ` +
      (publishedFeed ? `This snapshot covers Mint originals available as of ${publishedFeed.updatedAt}.` : "It updates as models are published."),
    "",
  );

  L.push("## Recently added", "");
  L.push("<p>");
  for (const m of recentlyAdded()) L.push(thumb(m));
  L.push("</p>", "");

  L.push("## Use the models", "");
  L.push("- **Download:** each category page links a named GLB download for every model (`https://mint.gg/free-3d-models/download/<slug>.glb`). In a browser it opens the model page and starts the download; programs can fetch the file directly from `glbUrl` in [catalog.json](catalog.json).");
  L.push(`- **Blender:** [free Blender 3D models](${SITE}/free-blender-3d-models) \u00b7 [Free 3D models for Blender](${HUB}/for/blender) \u00b7 [Import a GLB in Blender](${SITE}/guides/import-glb-in-blender) \u00b7 [Blender 4.2+ GLB batch inspector script](guides/blender-starter/) \u00b7 [GLB to FBX](${SITE}/glb-to-fbx) \u00b7 [glTF to FBX](${SITE}/gltf-to-fbx)`);
  L.push(`- **Unity & Unreal:** [free 3D game assets](${SITE}/free-3d-game-assets) \u00b7 [Free 3D models for Unity](${HUB}/for/unity) \u00b7 [Free 3D models for Unreal Engine](${HUB}/for/unreal-engine) \u00b7 [Game-ready assets checklist](${SITE}/game-ready-assets) \u00b7 [FBX viewer](${SITE}/fbx-viewer) \u00b7 [Polygon reducer](${SITE}/polygon-reducer)`);
  L.push(`- **Godot & Three.js:** [Free 3D models for Godot](${HUB}/for/godot) \u00b7 [Import a GLB in Godot](${SITE}/guides/import-glb-in-godot) \u00b7 [Free 3D models for Three.js](${HUB}/for/three-js) \u00b7 [Load a GLB in Three.js](${SITE}/guides/load-glb-in-threejs) \u00b7 [glTF validator](${SITE}/gltf-validator)`);
  L.push(`- **3D Printing:** [Free 3D print files (STL & GLB)](${HUB}/for/3d-printing) \u00b7 [free STL files](${HUB}/format/stl) \u00b7 [Free STL models](${HUB}/format/stl) \u00b7 [Online STL viewer](${SITE}/stl-viewer) \u00b7 [3MF viewer](${SITE}/3mf-viewer) \u00b7 [STL repair](${SITE}/stl-repair) \u00b7 [free online STL editor](${SITE}/stl-editor) \u00b7 [Gridfinity generator](${SITE}/gridfinity-generator) \u00b7 [Lithophane maker](${SITE}/lithophane-maker)`);
  L.push(`- **AI Agents (MCP) & API:** Mint [3D MCP server](${SITE}/3d-mcp-server) \u00b7 [3D model API](${SITE}/3d-model-api) \u00b7 [Blender MCP vs Mint MCP](${SITE}/guides/blender-mcp) (AI generation requires a Mint account + paid Credits; Low builds use up to 2,000 Credits; Credit Packs from $5)`, "");
  L.push(
    "### Quick-use free browser tools & hubs",
    "",
    "Every browser utility below runs locally on your device with no account and no file upload (AI generation via Mint Chat, REST API, or MCP requires a Mint account and paid Credits).",
    "",
    "| Task | Tool / hub | Notes |",
    "| --- | --- | --- |",
    `| Download CC0 STL print files | [CC0 3D models](${SITE}/free-cc0-3d-models) · [Free STL 3D Models](${HUB}/format/stl) | GLB on every model page; FBX, OBJ+MTL, STL, and USDZ on eligible Mint originals |`,
    `| Inspect 3D files & bounds | [3D Viewer](${SITE}/3d-viewer) · [STL Viewer](${SITE}/stl-viewer) · [FBX Viewer](${SITE}/fbx-viewer) · [3MF Viewer](${SITE}/3mf-viewer) | Local dimensions, triangles, and slicer/rig sanity checks |`,
    `| Edit, validate & optimize GLB/glTF | [GLB Editor](${SITE}/glb-editor) · [glTF Validator](${SITE}/gltf-validator) · [Polygon Reducer](${SITE}/polygon-reducer) | Edit nodes/materials, validate glTF 2.0, and reduce triangles locally |`,
    `| Repair & convert 3D formats | [3D Model Converter](${SITE}/3d-model-converter) · [STL Repair](${SITE}/stl-repair) · [GLB to FBX converter](${SITE}/glb-to-fbx) · [glTF to FBX](${SITE}/gltf-to-fbx) · [GLB to OBJ converter](${SITE}/glb-to-obj) · [GLB to STL converter](${SITE}/glb-to-stl) · [OBJ to GLB](${SITE}/obj-to-glb) · [STL to 3MF](${SITE}/stl-to-3mf) · [3MF to STL](${SITE}/3mf-to-stl) | Zero-upload format conversion and non-manifold STL edge repair |`,
    `| Parametric print, avatar & voxel makers | [Gridfinity Generator](${SITE}/gridfinity-generator) · [Lithophane Maker](${SITE}/lithophane-maker) · [JPG to STL](${SITE}/jpg-to-stl) · [Voxelizer](${SITE}/voxelizer) · [Image to Minecraft Skin](${SITE}/image-to-minecraft-skin) · [Roblox Avatar Maker](${SITE}/roblox-avatar-maker) · [Roblox Animation Maker](${SITE}/roblox-animation-maker) · [VTuber Model Maker](${SITE}/vtuber-model-maker) | Free in-browser print, skin, avatar, and voxel makers (no sign-up) |`,
    `| Design tools, guides & AI MCP/API | [Best 3D Tools](${SITE}/best-3d-tools) · [free 3D design software](${SITE}/3d-design-software) · [free 3D modeling software](${SITE}/free-3d-modeling-software) · [Sketchfab alternatives](${SITE}/sketchfab-alternatives) · [Game-Ready Assets](${SITE}/game-ready-assets) · [3D MCP Server](${SITE}/3d-mcp-server) · [3D model API](${SITE}/3d-model-api) | Browser software/library comparisons & checklists (free) + hosted MCP/API for custom generation (paid Credits) |`,
    "",
  );
  L.push(`The ${fmtInt(total)} models have ${fmtInt(triangles)} triangles in total. Sizes and triangle counts per model are in the category pages.`, "");

  if (editions.length) {
    L.push("## Other languages", "");
    for (const e of editions) L.push(`- ${languageName(e.code)}: ${SITE}${e.path}`);
    L.push("");
  }

  L.push("## License", "");
  L.push(
    "The models listed here and the catalog data in this repository are released under " +
      "[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). You can use, change and sell them, " +
      "in personal or commercial work, without attribution. " +
      "The dedication covers the catalog data in this repository and the 3D models it lists " +
      "(the GLB files linked from catalog.json and their preview images). See [LICENSE](LICENSE). The Mint site code is not included in this repository.",
    "",
  );

  L.push("## How these were made", "");
  L.push(
    "Each of Mint's own models in this catalog was generated by AI with the Mint Modeler and exported as GLB (the live library at [mint.gg/free-3d-models](https://mint.gg/free-3d-models) offers direct `GLB` downloads on every model page, plus `FBX`, `OBJ+MTL`, `STL`, and `USDZ` on eligible Mint originals, with no account required). " +
    "To generate custom models (Mint account + paid Credits; Low builds use up to 2,000 Credits; non-expiring [Credit Packs from $5](https://mint.gg/packs), no subscription required), use [Mint Chat](https://mint.gg/chat), [Image to 3D](https://mint.gg/free-image-to-3d), [Text to 3D](https://mint.gg/free-text-to-3d), the [AI 3D Model Generator](https://mint.gg/ai-3d-model-generator), the [3D model API](https://mint.gg/3d-model-api), or Claude, ChatGPT, Codex, Cursor, Factory Droid, Perplexity, and Gemini via the [3D Model Generation MCP Server](https://mint.gg/3d-mcp-server) ([Mint MCP setup](https://docs.mint.gg/integrations/mcp), `https://mcp.mint.gg/mcp` & `/mcp/3d`), with starter prompts from the [AI 3D Prompt Library (1,800 prompts)](https://mint.gg/prompts) and [Text-to-3D Prompt Guide](https://mint.gg/guides/3d-model-prompt-guide). To inspect, repair, convert, or make custom printable files locally in your browser for free (no upload, no account), use the [3D Viewer](https://mint.gg/3d-viewer), [STL Viewer](https://mint.gg/stl-viewer), [FBX Viewer](https://mint.gg/fbx-viewer), [3MF Viewer](https://mint.gg/3mf-viewer), [STL Repair](https://mint.gg/stl-repair), [Polygon Reducer](https://mint.gg/polygon-reducer), [glTF Validator](https://mint.gg/gltf-validator), [Voxelizer](https://mint.gg/voxelizer), [3D Model Converter](https://mint.gg/3d-model-converter), [GLB to FBX](https://mint.gg/glb-to-fbx), [glTF to FBX](https://mint.gg/gltf-to-fbx), [GLB to OBJ](https://mint.gg/glb-to-obj), [GLB to STL](https://mint.gg/glb-to-stl), [OBJ to GLB](https://mint.gg/obj-to-glb), [STL to 3MF](https://mint.gg/stl-to-3mf), [3MF to STL](https://mint.gg/3mf-to-stl), [JPG to STL](https://mint.gg/jpg-to-stl), [Gridfinity Generator](https://mint.gg/gridfinity-generator), [Lithophane Maker](https://mint.gg/lithophane-maker), [free online STL editor](https://mint.gg/stl-editor), [free 3D design software](https://mint.gg/3d-design-software), [free 3D modeling software](https://mint.gg/free-3d-modeling-software), [Free CAD Software](https://mint.gg/free-cad-software), [Sketchfab alternatives](https://mint.gg/sketchfab-alternatives), [Thingiverse Alternative](https://mint.gg/thingiverse-alternative), [3D Mockup Generator](https://mint.gg/3d-mockup-generator), [CAD Viewer Online](https://mint.gg/cad-viewer-online), and [PNG to STL Converter](https://mint.gg/png-to-stl). " +
    "For a side-by-side comparison of Tripo, Meshy, Rodin, Hunyuan3D, TRELLIS, Sloyd and Mint Modeler (inputs, formats, rigging, pricing and MCP support), see [Best AI 3D model generators (Dec 2026)](https://mint.gg/best-ai-3d-model-generators), [Meshy vs Tripo vs Rodin vs Hunyuan3D](https://mint.gg/compare/meshy-vs-tripo-vs-rodin-vs-hunyuan3d), and the [four-generator ISS GLB measurements](https://mint.gg/compare/mint-vs-meshy-tripo-rodin).",
    "",
  );
  L.push("## Refresh the catalog", "");
  L.push(
    "Run `python3 scripts/refresh.py` with Python 3 and Node.js installed. It reads Mint’s public model catalog and category CSVs, " +
      "then rebuilds the JSON snapshot, category pages and README. To write a separate copy, pass an output directory.",
    "",
  );
  return L.join("\n");
}

function buildCategory(c) {
  const L = [];
  L.push(`# Free ${c.name} 3D Models (GLB)`, "");
  L.push(
    `${c.models.length} free CC0 ${c.name.toLowerCase()} 3D models in GLB format. ` +
      `Browse them with 3D previews at [mint.gg](${categoryUrl(c.slug)}).`,
    "",
  );
  if (packLine(c.slug)) L.push(packLine(c.slug), "");
  if (madeForYouLine(c.slug)) L.push(madeForYouLine(c.slug), "");
  if (c.slug === "cars" || c.slug === "buildings") {
    const [query, subject] = c.slug === "cars" ? ["race car", "race cars"] : ["house", "houses"];
    const args = JSON.stringify({ query, max_triangles: 20000, limit: 3 });
    L.push(
      `**Compare ${subject} on a triangle budget.** [Connect Mint MCP](https://mcp.mint.gg/?utm_source=github&utm_medium=catalog&utm_campaign=${c.slug}_preview#install) and ask “Find three CC0 ${subject} with at most 20,000 triangles each. Compare the GLB file sizes, preview the smallest file and give me its download link.”`,
      "",
      `On \`https://mcp.mint.gg/mcp\`, call \`search_free_3d_models\` with \`${args}\`. Compare \`glbBytes\` among the matches and pass the chosen \`slug\` to \`show_free_3d_model\`. Both tools work without a Mint account or Credits.`,
      "",
    );
  }
  if (c.slug === "characters") L.push("Five characters come with a skeleton and 20 motions: [free animated characters](https://github.com/mintdotgg/free-animated-3d-characters).", "");
  if (c.slug === "characters") L.push("[Compare eight human models side by side](../guides/characters/) with measured dimensions, rig checks and a Blender script for setting height.", "");
  if (c.slug === "characters") L.push("**Preview a character in your assistant (0 Credits).** [Connect Mint MCP](https://mcp.mint.gg/?utm_source=github&utm_medium=catalog&utm_campaign=characters_preview) and ask \u201cShow me the [A-Pose Male Character](https://mint.gg/free-3d-models/a-pose-male-character) and give me its GLB link. Use the existing CC0 model without spending Credits.\u201d Agents can call `show_free_3d_model` with `{\"slug\":\"a-pose-male-character\"}` on `https://mcp.mint.gg/mcp` over Streamable HTTP (or use any slug from the model URLs below).", "");
  L.push("| Preview | Model | Triangles | Size | Download |", "| --- | --- | ---: | ---: | --- |");
  const models = [...c.models].sort((a, b) => a.name.localeCompare(b.name, "en"));
  for (const m of models) {
    L.push(
      `| ${thumb(m, 120)} | [${cell(m.name)}](${modelUrl(m)}) | ${fmtInt(m.triangles)} | ${fmtSize(m.glbBytes)} | [GLB](${downloadUrl(m)}) |`,
    );
  }
  L.push("", "[Back to all categories](../README.md) · License: [CC0 1.0](../LICENSE)", "");
  return L.join("\n");
}

function buildCatalog() {
  const out = catalog.map((m) => {
    const o = {};
    for (const f of PUBLIC_FIELDS) if (m[f] !== undefined) o[f] = m[f];
    o.url = modelUrl(m);
    o.imageUrl = imageUrlOf(m);
    if (m.frontImage) o.frontImageUrl = frontImageUrlOf(m);
    return o;
  });
  return JSON.stringify(out, null, 2) + "\n";
}

function buildLicense() {
  const legal = readFileSync(join(here, "cc0-legalcode.txt"), "utf8").trimEnd();
  return legal + "\n";
}

rmSync(join(outDir, "categories"), { recursive: true, force: true });
mkdirSync(join(outDir, "categories"), { recursive: true });
writeFileSync(join(outDir, "README.md"), buildReadme());
for (const c of categoryList) writeFileSync(join(outDir, "categories", `${c.slug}.md`), buildCategory(c));
writeFileSync(join(outDir, "catalog.json"), buildCatalog());
writeFileSync(join(outDir, "LICENSE"), buildLicense());

console.log(`Built ${catalog.length} models, ${categoryList.length} categories, ${editions.length} other languages -> ${outDir}`);
