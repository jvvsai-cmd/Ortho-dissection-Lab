# Implant Placement Audit — 2026-12-10

Read-only. Script: `scripts/audit_implant_placement.mts` · raw data: `audit/placement_audit.json`.
Re-run: `node node_modules/tsx/dist/cli.mjs scripts/audit_implant_placement.mts audit/placement_audit.json`

Scope: 54 implants, 77 placements (right + left where the implant is bilateral), each solved with the
app's own `solveImplantPlacement` on the real Z-Anatomy bone. Geometric guidance only.
**Result: 53 clean, 24 flagged placements** (flags below).

## How reliable is this audit?
- **Reliable:** "does the plate/screw/pin ever meet bone" (ray hits), plate-to-bone distance, screw
  entry distance, and structural findings read from the code.
- **Not reliable (removed):** an inside-bone (parity) test. Bone meshes are not watertight, so it
  gave different answers per ray direction. Earlier "penetrates / off-canal" numbers were discarded.
- **Not measurable yet:** nail and prosthesis stem position in the canal (needs a canal model).
- **"SUNK" flags are possible, not proven:** they come from an outward ray that may also hit a
  neighbouring bony prominence. Confirm visually.
- On **intact** bone most plates sit ~1–2.5 mm from the surface, so the snap logic mostly works.
  The pilon and DHS gaps seen in the app are therefore **not** caused by the plate-body snap on
  intact bone. See hypotheses below.

## Findings (ranked)

### A. Floating / not meeting bone (clear, reliable)
| Implant | Evidence |
|---|---|
| Thoracolumbar pedicle rod (L1) | 44% of rod misses bone, median 13.9 mm / max 42 mm off, 100% of screws miss |
| Lumbar pedicle rod (L4) | 63% misses bone, median 20 mm / max 31 mm off, 100% of screws miss |
| Cervical ACDF plate (C5) | 44% misses bone, max 10.9 mm off, 50% of screws miss |
| Scaphoid headless screw | screw never meets bone (100%) |
| Olecranon tension-band K-wires | 50% of wires miss bone |
Cause: placement falls back to guesses when rays miss; spine implants span several vertebrae but are
anchored to one.

### B. Screws/pins start far from bone
- Acetabular recon plate, **left**: screws start ~22.6 mm from bone.
- Elbow medial distal-humerus plate, right: one hole 27.5 mm from bone.
- Elbow spanning ex-fix, left: up to 11.4 mm. Pelvic ex-fix, right: up to 6.8 mm.
Likely cause: **left side = right-limb bone with only the plate azimuth mirrored** (bone and landmarks
are not mirrored), so left placements are not truly left anatomy.

### C. Assemblies built from one bone (structural, certain)
All 6 external fixators (delta ankle, tibial mono, knee/wrist/elbow spanning, pelvic) are built from the
screw holes of **one** bone. The delta frame has no calcaneus; spanning frames reference only one side
of the joint. This explains the floating delta frame.

### D. DHS (structural, certain)
The plate sits ~2.5 mm from bone (fine). But there is **no femoral head/neck landmark** anywhere in the
code, so the lag-screw axis cannot follow the neck. This explains "DHS below the neck".

### E. Possibly sunk into bone (confirm visually)
Lateral tibial plateau plate (75%), medial distal-humerus plate (88%), volar radius plate (63%, both
sides), clavicle LCP (14%), 1st metacarpal T-plate left (19%).

### F. Not measurable yet
All 5 IM nails and 5 prostheses (canal position). Needs a canal-axis landmark per bone.

## Pilon plate: open question
Plate hugs intact tibia at ~1.3–1.5 mm in the solver, yet a gap is seen in the app. Hypotheses:
(1) plate placed too proximal along the tibia (zStart/End fractions), not at the distal metaphysis;
(2) displaced fracture fragments move away from the plate placed on intact bone; (3) mesh thickness
vs. spine offset. **Next step: visual check in the app + measure plate position relative to the plafond.**

## What this implies for the plan
1. Landmarks per bone fix C, D, F and the pilon hypothesis (1).
2. A "no bone found" warning plus per-family fallback fix A.
3. Mirror bone *and* landmarks for left side fixes B.
4. Re-run this audit after each fix; the goal is 0 flags.
