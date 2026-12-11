# Placement Standards

Rules for how implants are positioned on bone and how that is validated.
Code today: `src/bodybook/implantGeometry.ts` (`solveImplantPlacement`, `buildExternalFixatorGroup`,
`buildLockingPlateGroup`, …), `implantCatalog.ts` (definitions), `implantSafetyEngine.ts` (checks),
`fixationWorkflowEngine.ts` (steps), `FractureStudioView.tsx` (UI wiring).

## 1. Coordinate systems
- **Source anatomy (packs):** Blender **Z-up, metres**. Converted on load to **Three.js Y-up, metres**
  by `blenderToThreePoint` = `(x, z, -y)` (equivalent to `root.rotation.x = -π/2`).
- **World = Three.js Y-up, metres.** All distances in code are metres; catalog sizes are
  **millimetres** (`lengthMm`, `diameterMm`) and divided by 1000 at use. Never mix.
- **Implant-local:** each implant is built around its own origin with a declared long axis
  (`def.longAxis`: `'z'` default, `'y'` foot bones, `'x'` clavicle). The origin must be documented
  per implant family (plate: centre of the bone-contact face; screw: head seat; nail: proximal tip).
- **Rule:** one transform chain per implant: `bone-local → world`, then `implant-local → world`.
  Do not read coordinates from a bounding-box centre to place an implant.
- **Left / right:** left is produced by mirroring across the sagittal plane (X → −X) of the *bone
  data and landmarks*, and every placement must be tested on both sides.

## 2. Landmarks (target design)
A reviewed landmark is a named point or axis in **bone-local coordinates**, stored as data
(e.g. `src/bodybook/landmarks.ts`), never derived from bounding boxes for clinical points.

| Bone (pack id) | Needed landmarks / axes | Used by |
|---|---|---|
| Femur | head centre, neck axis (head→neck base), shaft axis, greater trochanter tip, lateral cortex entry point | DHS, PFNA, cannulated screws, THA |
| Tibia | shaft axis, tibial plafond centre, medial malleolus tip, anterior crest line, tibial tuberosity | pilon plate, IM nail, ex-fix pins |
| Fibula | shaft axis, lateral malleolus tip | fibular plates |
| Calcaneus | tuber (posterior) , lateral wall plane, sustentaculum | calcaneal transfixion pin, delta frame |
| Humerus / radius / ulna / others | add when their implants are fixed | — |

Rules:
- Each landmark carries `source` (`manual-reviewed` | `computed-from-geometry`), `reviewedBy`, `date`.
- Clinically important landmarks (head centre, neck axis, plafond) must be **manual-reviewed**.
- A missing landmark makes placement show a warning — no silent fallback.

## 3. Rigid placement rules
- Allowed: translation, rotation, mirroring for side. Not allowed: skinning, vertex deformation,
  non-uniform scale, auto-warping a plate to bone.
- Plates: contact face aligned to the bone-surface normal at the target landmark region; contour
  is **not** altered. A configurable contact tolerance (default to confirm with surgeon) defines
  "touching"; a plate is allowed to stand off the bone where its design does.
- Surface snap: ray-cast from outside along the inward normal; if it misses, **report**
  ("plate could not find bone surface near <landmark>") and keep the last valid placement.
- Multi-part constructs are built from parts with explicit relationships:
  - **DHS:** lag screw axis = neck axis from head centre; barrel coaxial with lag screw; side plate
    angle (e.g. 135°) between barrel and plate; plate on lateral cortex; cortical screws normal to plate.
  - **Delta ex-fix:** tibial pins on the tibia (reviewed entry points), transfixion pin through the
    calcaneus (calcaneal landmark), rods/clamps connect pin ends; frame defined by the *pins*, not by
    one world transform.
  - **Pilon plate:** anchored at the distal tibia landmarks; screws start at plate holes.

## 4. Validation (advisory; computed on placement change, not per frame)
Each check returns `ok | warn | fail` + a one-line plain explanation. They are geometric guidance,
**not** clinical certification.
- plate–bone gap per hole (mm) vs. tolerance
- screw bicortical purchase, length vs. cortex-to-cortex distance, exit clearance
- joint-surface penetration of any screw/pin tip
- trajectory vs. intended axis (e.g. DHS lag vs. neck axis angle; tip position in head)
- no floating parts: every component within tolerance of a parent, bone, or its mate
- original implant geometry unchanged (hash of dimensions)

## 5. Views
- AP, lateral (and optional axial) are **orthographic cameras** looking at the same scene objects.
  No duplicated or separately positioned implants for radiograph views.
- Switching view must not change any transform. Regression test: transforms identical before/after.

## 6. Regression references
For each fixed implant store a reference placement (JSON: implant id, variant, side, resulting
world transform, key distances). Tests fail if a change moves a reference by more than 1–2 mm or
more than ~2°. Test both sides.

## 7. Performance rules
- No per-frame ray casts or collision sweeps. Recompute only when the implant, bone pose or
  fracture changes; debounce while dragging.
- Cache bone triangle data per pack; reuse raycast acceleration.
- Budget: interactive on a mid-range phone; check after each batch of changes.

## 8. Change checklist
Before reporting a placement fix: typecheck passes; view in 3D, AP, lateral; left and right;
phone-size viewport; update the Known Artifacts table in `PROJECT_VISION.md`.
