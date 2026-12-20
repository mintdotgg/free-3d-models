#!/usr/bin/env python3
"""Batch-import and inspect GLB/glTF 3D models in Blender 4.2+.

Measures world-space bounding-box dimensions in meters, triangle/mesh/material
counts, ground offset (min Z), non-uniform scale anomalies, and degenerate
zero-size bounds. Optionally exports each verified asset to FBX.

Browser-local alternatives (no install, no account):
  - Inspect GLB/STL/OBJ/FBX/3MF/STEP in browser: https://mint.gg/3d-viewer
  - Convert GLB to static FBX in browser:       https://mint.gg/glb-to-fbx

Usage (Blender 4.2+ headless):
  blender --background --factory-startup --python-exit-code 1 \\
    --python import_and_check_glb.py -- ./models/*.glb

  blender --background --factory-startup --python-exit-code 1 \\
    --python import_and_check_glb.py -- ./models --export-fbx ./fbx_out --json-out report.json
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path
from typing import Any

try:
    import bpy  # type: ignore[import-not-found]
except ImportError:  # Allow `python3 -m py_compile` and CLI help outside Blender.
    bpy = None  # type: ignore[assignment]


SUPPORTED_EXTENSIONS = {".glb", ".gltf"}


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    """Parse arguments passed after Blender's `--` separator."""
    raw = list(sys.argv[1:] if argv is None else argv)
    if "--" in raw:
        raw = raw[raw.index("--") + 1 :]
    parser = argparse.ArgumentParser(
        prog="import_and_check_glb.py",
        description="Batch-import .glb/.gltf files in Blender 4.2+ and report world-space metrics.",
    )
    parser.add_argument(
        "inputs",
        nargs="+",
        help="One or more .glb/.gltf files or directories to scan non-recursively (use --recursive for subdirs).",
    )
    parser.add_argument(
        "--recursive",
        action="store_true",
        help="Scan directory inputs recursively for .glb and .gltf files.",
    )
    parser.add_argument(
        "--export-fbx",
        type=Path,
        default=None,
        help="Optional directory where each imported asset is exported as <stem>.fbx.",
    )
    parser.add_argument(
        "--json-out",
        type=Path,
        default=None,
        help="Optional path to write the full JSON inspection report.",
    )
    parser.add_argument(
        "--keep-scene",
        action="store_true",
        help="Keep previously imported objects in the Blender scene instead of resetting per file.",
    )
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Exit non-zero if any model reports non-uniform scale, zero dimensions, or zero meshes.",
    )
    return parser.parse_args(raw)


def collect_model_paths(inputs: list[str], recursive: bool) -> list[Path]:
    """Expand file and directory arguments into a deduplicated sorted list of GLB/glTF paths."""
    found: list[Path] = []
    seen: set[Path] = set()
    for raw_item in inputs:
        target = Path(raw_item).expanduser().resolve()
        if not target.exists():
            raise FileNotFoundError(f"Input path does not exist: {target}")
        if target.is_dir():
            iterator = target.rglob("*") if recursive else target.iterdir()
            candidates = sorted(
                p for p in iterator if p.is_file() and p.suffix.lower() in SUPPORTED_EXTENSIONS
            )
            for candidate in candidates:
                if candidate not in seen:
                    seen.add(candidate)
                    found.append(candidate)
        elif target.is_file():
            if target.suffix.lower() not in SUPPORTED_EXTENSIONS:
                raise ValueError(f"Unsupported extension (expected .glb/.gltf): {target}")
            if target not in seen:
                seen.add(target)
                found.append(target)
    return found


def sha256_file(filepath: Path) -> str:
    """Compute SHA-256 hex digest of a binary model file."""
    digest = hashlib.sha256()
    with filepath.open("rb") as handle:
        for chunk in iter(lambda: handle.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def reset_blender_scene() -> None:
    """Remove all objects and purge unused mesh/material/image datablocks between batch imports."""
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for collection in (
        bpy.data.meshes,
        bpy.data.materials,
        bpy.data.images,
        bpy.data.textures,
        bpy.data.cameras,
        bpy.data.lights,
        bpy.data.armatures,
        bpy.data.actions,
    ):
        for datablock in list(collection):
            if datablock.users == 0:
                collection.remove(datablock)


def check_non_uniform_scale(objects: list[Any], tolerance: float = 1e-4) -> list[str]:
    """Return object names whose local scale is non-uniform or non-positive."""
    flagged: list[str] = []
    for obj in objects:
        sx, sy, sz = (float(obj.scale[0]), float(obj.scale[1]), float(obj.scale[2]))
        if min(sx, sy, sz) <= 0.0 or (max(sx, sy, sz) - min(sx, sy, sz)) > tolerance:
            flagged.append(f"{obj.name} ({sx:.4f}, {sy:.4f}, {sz:.4f})")
    return flagged


def inspect_single_glb(
    filepath: Path,
    export_fbx_dir: Path | None = None,
    keep_scene: bool = False,
) -> dict[str, Any]:
    """Import one GLB/glTF in Blender 4.2+, measure world bounds & counts, and optionally export FBX."""
    if not keep_scene:
        reset_blender_scene()

    before_objects = set(bpy.context.scene.objects)
    result = bpy.ops.import_scene.gltf(filepath=str(filepath))
    if "FINISHED" not in result:
        raise RuntimeError(f"bpy.ops.import_scene.gltf failed for {filepath}: {result}")

    imported_objects = [obj for obj in bpy.context.scene.objects if obj not in before_objects]
    meshes = [obj for obj in imported_objects if obj.type == "MESH"]
    if not meshes:
        return {
            "file": str(filepath),
            "fileBytes": filepath.stat().st_size,
            "sha256": sha256_file(filepath),
            "meshCount": 0,
            "materialCount": 0,
            "triangles": 0,
            "dimensionsMeters": [0.0, 0.0, 0.0],
            "boundsMinMeters": [0.0, 0.0, 0.0],
            "boundsMaxMeters": [0.0, 0.0, 0.0],
            "nonUniformScaleObjects": check_non_uniform_scale(imported_objects),
            "zeroDimensions": True,
            "emptyMesh": True,
            "fbxPath": None,
            "warnings": ["No mesh objects found after glTF import."],
        }

    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()

    min_coords = [float("inf"), float("inf"), float("inf")]
    max_coords = [float("-inf"), float("-inf"), float("-inf")]
    total_triangles = 0
    material_names: set[str] = set()
    total_vertices = 0

    for obj in meshes:
        obj_eval = obj.evaluated_get(depsgraph)
        eval_mesh = obj_eval.to_mesh()
        try:
            eval_mesh.calc_loop_triangles()
            total_triangles += len(eval_mesh.loop_triangles)
            total_vertices += len(eval_mesh.vertices)
            for mat in obj_eval.data.materials:
                if mat is not None:
                    material_names.add(mat.name)
            world_matrix = obj_eval.matrix_world
            for vertex in eval_mesh.vertices:
                world_pt = world_matrix @ vertex.co
                for axis in range(3):
                    coord = float(world_pt[axis])
                    if coord < min_coords[axis]:
                        min_coords[axis] = coord
                    if coord > max_coords[axis]:
                        max_coords[axis] = coord
        finally:
            obj_eval.to_mesh_clear()

    if total_vertices == 0:
        min_coords = [0.0, 0.0, 0.0]
        max_coords = [0.0, 0.0, 0.0]

    dims = [round(max_coords[i] - min_coords[i], 4) for i in range(3)]
    zero_dims = any(d <= 1e-6 for d in dims)
    non_uniform = check_non_uniform_scale(imported_objects)
    warnings: list[str] = []
    if zero_dims:
        warnings.append(f"Degenerate or zero-size bounding box axis detected: {dims}")
    if non_uniform:
        warnings.append(f"Non-uniform or non-positive object scale detected: {non_uniform}")
    if total_vertices > 0 and min_coords[2] < -1e-4:
        warnings.append(
            f"Lowest vertex is at Z = {min_coords[2]:.4f} m (centered origin; lift by {-min_coords[2]:.4f} m to sit on Z = 0)."
        )

    fbx_out_path: str | None = None
    if export_fbx_dir is not None:
        export_fbx_dir.mkdir(parents=True, exist_ok=True)
        fbx_target = export_fbx_dir / f"{filepath.stem}.fbx"
        bpy.ops.object.select_all(action="DESELECT")
        for obj in imported_objects:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = meshes[0]
        fbx_res = bpy.ops.export_scene.fbx(
            filepath=str(fbx_target),
            use_selection=True,
            apply_scale_options="FBX_SCALE_ALL",
            path_mode="COPY",
            embed_textures=True,
        )
        if "FINISHED" not in fbx_res:
            raise RuntimeError(f"bpy.ops.export_scene.fbx failed for {filepath}: {fbx_res}")
        fbx_out_path = str(fbx_target)

    return {
        "file": str(filepath),
        "fileBytes": filepath.stat().st_size,
        "sha256": sha256_file(filepath),
        "meshCount": len(meshes),
        "materialCount": len(material_names),
        "triangles": total_triangles,
        "dimensionsMeters": dims,
        "boundsMinMeters": [round(v, 4) for v in min_coords],
        "boundsMaxMeters": [round(v, 4) for v in max_coords],
        "nonUniformScaleObjects": non_uniform,
        "zeroDimensions": zero_dims,
        "emptyMesh": total_vertices == 0,
        "fbxPath": fbx_out_path,
        "warnings": warnings,
    }


def main() -> int:
    """CLI entrypoint for headless Blender batch inspection."""
    args = parse_args()
    if bpy is None:
        print(
            "Error: This script requires Blender 4.2+ Python (bpy).\n"
            "Run with:\n"
            "  blender --background --factory-startup --python-exit-code 1 "
            "--python import_and_check_glb.py -- <model.glb|dir>",
            file=sys.stderr,
        )
        return 2

    if bpy.app.version < (4, 2, 0):
        print(
            f"Warning: Blender {bpy.app.version_string} detected; Blender 4.2+ is recommended.",
            file=sys.stderr,
        )

    model_paths = collect_model_paths(args.inputs, recursive=args.recursive)
    if not model_paths:
        print("No .glb or .gltf files matched the provided inputs.", file=sys.stderr)
        return 1

    results: list[dict[str, Any]] = []
    has_failure = False

    for model_path in model_paths:
        report = inspect_single_glb(
            model_path,
            export_fbx_dir=args.export_fbx,
            keep_scene=args.keep_scene,
        )
        results.append(report)
        dims = report["dimensionsMeters"]
        status = "OK"
        if report["emptyMesh"] or report["zeroDimensions"] or report["nonUniformScaleObjects"]:
            status = "WARN"
            if args.strict:
                has_failure = True
        print(
            f"[{status}] {model_path.name}: "
            f"{report['triangles']:,} tris | {report['meshCount']} meshes | "
            f"{report['materialCount']} mats | {dims[0]}x{dims[1]}x{dims[2]} m | "
            f"{report['fileBytes']:,} bytes"
        )
        for warning in report["warnings"]:
            print(f"       -> {warning}")
        if report["fbxPath"]:
            print(f"       -> Exported FBX: {report['fbxPath']}")

    payload = {
        "blenderVersion": bpy.app.version_string,
        "axes": "Blender world X, Y, Z (meters, Z-up)",
        "count": len(results),
        "results": results,
    }
    if args.json_out is not None:
        args.json_out.parent.mkdir(parents=True, exist_ok=True)
        args.json_out.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
        print(f"Wrote JSON report: {args.json_out}")

    return 1 if has_failure else 0


if __name__ == "__main__":
    raise SystemExit(main())
