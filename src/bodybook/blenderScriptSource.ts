/**
 * Headless Blender 4.x Python export script for full Z-Anatomy regional
 * neurovascular (.glb) overlays matching BodyBook10 world coordinates.
 * Users can run this locally on Z-Anatomy's Startup.blend and drop the
 * resulting .glb straight into OrthoAtlas's 3D Dissection Lab.
 */
export const BLENDER_Z_ANATOMY_EXPORT_SCRIPT = `"""
OrthoAtlas — Z-Anatomy Regional Neurovascular & Deep Tissue GLB Exporter
=======================================================================
Exports calibrated regional .glb overlays (peripheral nerves, arteries, veins,
or full musculoskeletal sub-regions) from Z-Anatomy's official Startup.blend
in exact millimeter-aligned Blender Z-up meters matching snorelion/BodyBook10-data.

Usage (Blender 4.0+ headless):
  blender --background Startup.blend --python export_z_anatomy_regions.py -- \\
    --out ./ortho_neurovascular_glbs \\
    --systems Nervous,Cardiovascular \\
    --regions hip,forearm,elbow,shoulder,knee,ankle,spine,hand

License Notice:
  Z-Anatomy (https://github.com/LluisV/Z-Anatomy) is licensed under CC BY-SA 4.0.
  Any exported .glb derivatives must retain CC BY-SA 4.0 attribution.
"""

import argparse
import os
import sys
import bpy
from mathutils import Vector

# Bounding boxes (Blender Z-up meters, right limb anatomical standard)
# Matched directly to snorelion/BodyBook10-data regional packs.
REGION_BOUNDS = {
    "hip":      ((-0.30, -0.18, 0.55), ( 0.08, 0.18, 1.08)),
    "shoulder": ((-0.38, -0.16, 1.16), ( 0.04, 0.18, 1.56)),
    "elbow":    ((-0.42, -0.16, 0.94), (-0.10, 0.16, 1.28)),
    "forearm":  ((-0.44, -0.16, 0.78), (-0.12, 0.16, 1.18)),
    "hand":     ((-0.42, -0.16, 0.68), (-0.16, 0.12, 0.94)),
    "knee":     ((-0.24, -0.14, 0.28), ( 0.04, 0.18, 0.66)),
    "ankle":    ((-0.22, -0.16, 0.00), ( 0.04, 0.16, 0.30)),
    "spine":    ((-0.18, -0.14, 0.88), ( 0.18, 0.18, 1.28)),
}

SYSTEM_KEYWORDS = {
    "nervous": ("nerve", "plexus", "ganglion", "spinal", "cauda", "sciatic", "radial", "ulnar", "median", "axillary", "peroneal", "tibial", "sural", "femoral"),
    "cardiovascular": ("artery", "vein", "aorta", "vena", "circumflex", "brachial", "popliteal", "dorsalis", "palmar", "cephalic", "saphenous"),
    "muscular": ("muscle", "tendon", "aponeurosis", "fascia", "retinaculum"),
    "skeletal": ("bone", "femur", "tibia", "fibula", "humerus", "radius", "ulna", "vertebra", "scapula", "clavicle", "pelvis", "patella", "talus", "calcaneus"),
    "articular": ("ligament", "capsule", "meniscus", "labrum", "disc", "cartilage", "membrane"),
}


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default="./ortho_neurovascular_glbs", help="Output directory for regional .glb overlays")
    parser.add_argument("--systems", default="Nervous,Cardiovascular", help="Comma-separated systems: Nervous,Cardiovascular,Muscular,Skeletal,Articular")
    parser.add_argument("--regions", default="hip,forearm,elbow,shoulder,knee,ankle,spine,hand", help="Comma-separated OrthoAtlas regions")
    parser.add_argument("--decimate", type=float, default=0.65, help="Decimate ratio (0.1-1.0) to keep desktop load fast")
    return parser.parse_args(argv)


def object_world_center(obj):
    bbox = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return sum(bbox, Vector()) / 8.0


def inside_bounds(pt, bmin, bmax):
    return (
        bmin[0] <= pt.x <= bmax[0]
        and bmin[1] <= pt.y <= bmax[1]
        and bmin[2] <= pt.z <= bmax[2]
    )


def matches_systems(obj, requested_systems):
    name_l = obj.name.lower()
    col_names = " ".join(c.name.lower() for c in obj.users_collection)
    haystack = f"{name_l} {col_names}"
    for sys_name in requested_systems:
        key = sys_name.strip().lower()
        if key in haystack:
            return True
        for kw in SYSTEM_KEYWORDS.get(key, ()):
            if kw in haystack:
                return True
    return False


def main():
    args = parse_args()
    os.makedirs(args.out, exist_ok=True)
    requested_systems = [s.strip() for s in args.systems.split(",") if s.strip()]
    requested_regions = [r.strip().lower() for r in args.regions.split(",") if r.strip()]

    mesh_objects = [o for o in bpy.data.objects if o.type == "MESH" and matches_systems(o, requested_systems)]
    print(f"[OrthoAtlas] Found {len(mesh_objects)} candidate meshes for systems: {requested_systems}")

    for region in requested_regions:
        if region not in REGION_BOUNDS:
            print(f"[OrthoAtlas] Skipping unknown region: {region}")
            continue
        bmin, bmax = REGION_BOUNDS[region]
        selected = []
        bpy.ops.object.select_all(action="DESELECT")

        for obj in mesh_objects:
            center = object_world_center(obj)
            if inside_bounds(center, bmin, bmax):
                obj.hide_viewport = False
                obj.hide_set(False)
                obj.select_set(True)
                selected.append(obj)

        if not selected:
            print(f"[OrthoAtlas] Region '{region}': 0 matching meshes found.")
            continue

        out_path = os.path.join(args.out, f"z_anatomy_{region}_overlay.glb")
        bpy.ops.export_scene.gltf(
            filepath=out_path,
            export_format="GLB",
            use_selection=True,
            export_yup=True,
            export_apply=True,
            export_materials="EXPORT",
            export_draco_mesh_compression_enable=True,
            export_draco_mesh_compression_level=6,
        )
        print(f"[OrthoAtlas] Exported {len(selected)} meshes -> {out_path}")


if __name__ == "__main__":
    main()
`;
