# Asset Manifest

## Anatomy (bones, ligaments, muscles, nerves/vessels)
| Item | Location | Source | Notes |
|---|---|---|---|
| BodyBook10 packs | `public/bodybook10/packs/*.json` + `*.bin` | Derived from **Z-Anatomy** (CC BY-SA 4.0), itself from BodyParts3D (CC BY-SA 2.1 JP). Joint motion informed by OpenSim Rajagopal 2016. See `public/bodybook10/README.md`, `LICENSE`. | Meshes cropped/decimated/re-posed per joint angle (5° steps) by BodyBook10. |
| Z-Anatomy NV packs | `public/zanatomy-nv/*.json` + `*.bin` | Z-Anatomy; built by `scripts/build_zanatomy_nv.mts` | Nerves / vessels. |
| Pack catalog | `src/bodybook/assetManifest.ts` | In-repo | Per-pack chunk count, approx size, bone/structure counts. Policy: `lossless-clinical` (no decimation of clinical geometry). |

Pack keys (`BodyBookPackKey`): `shoulder, elbow, forearm, hand_wrist, hand, hand_thumb, hip, knee,
ankle, spine, neck, neck_rot, neck_bend, body`.
Approx size (KB): shoulder 10,001 · elbow 15,141 · forearm 11,162 · hand_wrist 11,897 · hand 30,778 ·
hand_thumb 8,987 · spine 12,105 · neck 40,726 · neck_bend 12,789 · neck_rot 14,638 · hip 18,989 ·
knee 23,498 · ankle 16,190 (body is two parts, ~18 MB each). Total is large — loading is per region on demand.

Format: `bodybook10-v2-float16` (half-float vertex data). Each `*.json` lists `structures`
(id, group, segment, vertexCount, centre, material parts, buffer offsets), joint `angles`,
`jointCenter`, `pieces` (per-angle transforms), `range`. Structure ids are anatomical names
(e.g. `Calcaneus`, `Cuboid bone`) — landmarks reference these ids.

Units / orientation: authored **Blender Z-up, metres**; converted to Three.js **Y-up, metres** at load
(`blenderToThreePoint` in `src/bodybook/packLoader.ts`). Origins are per-structure (use `center`
and landmarks, not assumptions). **Do not assume all packs share an origin** — verify when adding
landmarks (TODO: record each pack's `jointCenter` and a sample bone bound here).

Loading dependencies: pack `*.json` → matching `*.bin` (body has `body.part0.bin` + `body.part1.bin`).
Loader `src/bodybook/packLoader.ts`; telemetry/size info `assetManifest.ts`; sync script
`scripts/sync_bodybook_packs.mjs` (`npm run sync:packs`).

## Implants
There are **no implant model files**. Implants are generated in code at runtime:
| Family | Builder (in `src/bodybook/implantGeometry.ts`) |
|---|---|
| Locking / compression plates | `buildLockingPlateGroup` |
| IM nails | `buildIntramedullaryNailGroup` |
| Screws, wires, pins | `buildScrewOrWireGroup` |
| Prostheses / spacers (e.g. THA) | `buildProstheticSpacerGroup` |
| External fixators (incl. delta) | `buildExternalFixatorGroup` |
| Instruments | `buildSurgicalInstrumentGroup`, `buildActiveHoleInstrumentGroup` |

Definitions (id, region, target bone, sizes in **mm**, screw holes, workflow): `implantCatalog.ts`
and `implantCatalogExpanded.ts`. 2D product illustrations: `src/components/ImplantProductVisual.tsx`
driven by `src/bodybook/implant2dLayout.ts`. Stock photos: `IMPLANT_CATEGORY_PHOTOS` in
`ImplantProductVisual.tsx`.
Scale: catalog **mm** → runtime **metres** (`/1000`). Orientation: built along `def.longAxis`.
Per-implant origin conventions: **TODO — document each family's origin (see `PLACEMENT_STANDARDS.md` §1).**

## Fracture patterns
`src/bodybook/fractureCatalog.ts` (patterns, camera views, bone plans);
`fractureMeshSplitter.ts` (non-destructive fragment splitting, reduction telemetry).

## Runtime & tooling
Vite 8 + React 19 + three 0.187; needs **Node ≥ 20.19 or ≥ 22.12**. Desktop shell: `electron/`.
Optional AI features: `GEMINI_API_KEY` (see `.env.example`). Typecheck: `npx tsc --noEmit`.
Tests: `*.test.ts` in `src/bodybook` (e.g. `implantEngine.test.ts`, `fractureEngine.test.ts`).

## Attribution (must be shown in app/about)
Z-Anatomy (CC BY-SA 4.0); BodyParts3D © DBCLS (CC BY-SA 2.1 JP); BodyBook10 derivative packs
(CC BY-SA 4.0); OpenSim Rajagopal 2016 (motion). Derived anatomy must stay under CC BY-SA.
