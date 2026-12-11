# OrthoAtlas — Project Vision

> Read this first. Owner is an orthopaedic clinician, **not a developer**. Keep changes small,
> explain in plain language, and verify visually before reporting done.

## What it is
An interactive 3D orthopaedic atlas and fixation trainer: skeletal anatomy, fractures, implants,
step-by-step fixation, and AP / lateral radiograph-style views. Used by orthopaedicians and
trainees on **laptop and mobile**.

## What it must be
1. **Reliable** — implants sit where a surgeon expects (plate on bone, lag screw down the neck,
   frame tied to the calcaneus). A visible gap or floating part is a bug, not a style choice.
2. **Fast** — smooth on a mid-range phone. No heavy physics, no per-frame collision sweeps,
   no realistic X-ray rendering. Anything costly runs only on placement change, never per frame.
3. **Simple** — the UI stays uncluttered. Remove features that are not clearly useful
   (e.g. the removed Operative Book tab, reduction-demo buttons, Normal/X-ray view toggle).
4. **Honest** — geometric checks are *educational guidance*, never clinical clearance or
   surgical-planning certification. The app shows this notice.

## Principles for every change
- **3D model is the single source of truth.** AP, lateral and 3D views use the same transforms.
  Switching view never moves an implant.
- **Implants keep their manufactured shape.** Rigid moves only (translate / rotate). No warping,
  no non-uniform scaling to hug bone. Multi-part constructs (ex-fix, DHS) are assemblies of
  parts with defined relationships, not one blob moved by one transform.
- **Anchor to anatomy, not to boxes.** Place implants from named, reviewed landmarks
  (see `PLACEMENT_STANDARDS.md`), never from bounding-box fractions alone.
- **Failures are visible.** If placement cannot find the bone, show a warning. Never silently
  fall back to a bone-centre guess.
- **No arbitrary per-implant coordinate patches.** Fix the shared rule, then the implant profile.
- **Preserve what works:** existing anatomy packs, joint mobility, loading, current UI.
- **Do not add** new implant libraries or fracture modules until placement is trustworthy.

## Biomechanics scope (advisory only)
Goal: help a user see *whether a construct is plausible*, not simulate loads. Planned advisory
checks, cheap and computed on change only:
- plate–bone gap / contact per screw hole (configurable tolerance)
- screw: bicortical purchase, length vs. bone width, exit clearance, joint-surface penetration
- screw / pin trajectory vs. intended axis (e.g. DHS lag screw vs. femoral neck axis, tip-apex distance)
- construct extent: plate length vs. fracture zone, screws either side, working length
- external frame: pin spread, pin-to-rod coupling, frame clearance from skin/soft tissue
Thresholds must be **reviewed by an orthopaedic surgeon** before shown as green/red; until then
label them "geometric guidance".

## Out of scope (for now)
Finite-element analysis, soft-tissue simulation, realistic X-ray rendering, patient-specific
imaging import, new implant families, new fracture families.

## Roadmap (in order)
1. Landmark data per bone (reviewed) + visible placement warnings.
2. Fix known artifacts: distal tibia pilon plate, DHS, delta ex-fix (see Known Artifacts).
3. AP/lateral consistency check; saved reference placements as regression tests.
4. Advisory biomechanics checks, surgeon-reviewed thresholds.
5. Sweep remaining artifacts using the bug log; phone performance pass.

## Known artifacts (keep updated; add screenshot name + status)
| # | Region | Implant | Problem | Status |
|---|--------|---------|---------|--------|
| 1 | Distal tibia | Pilon plate | Gap between plate and bone | improved (needs visual + surgeon review): plate edges lifted off up to 5 mm; shared roll correction now keeps both edges within ~2.5 mm on the anteromedial plate; anterolateral plate still has one ~7 mm outlier near the bony ridge |
| 2 | Femur | DHS | Sat below neck/head in AP view | fixed (needs surgeon review): lag screw now runs along the neck axis through the head centre, found from the femur mesh (`anatomicalLandmarks.ts`); left femur uses the same landmarks |
| 3 | Ankle/tibia | Delta external fixator | Frame floats anteriorly, not tied to calcaneus | fixed (needs surgeon review): a transfixion pin through the real calcaneus now anchors the frame |
| 4 | Spine | Thoracolumbar & lumbar pedicle rods, cervical ACDF plate | Float 14–42 mm off bone, screws miss | pedicle screws T11–L5: measured INSIDE bone (bone-volume engine, 100% of 48 mm length, 4.5 mm clearance, no screw-screw collision); rods run through screw heads; trajectories baked in src/bodybook/data/vertebraLandmarks.json for surgeon review (reviewed:false). Earlier claim of "fixed" was based on ray hits and was wrong. Open: ACDF plate; C-spine/sacrum not covered; geometry check, not clinical |
| 5 | Hand / elbow | Scaphoid screw, olecranon TBW K-wires | Screw/wires miss bone | fixed: shared rule seats free screws and K-wires on the bone along their own axis (rigid shift, up to 16 mm search) |
| 6 | Left side (all asymmetric implants) | e.g. acetabular recon plate | Screws start up to 22 mm off bone; left uses right bone | open (audit B) |
| 7 | All spanning ex-fixes | knee, wrist, elbow, pelvic | Built from one bone only | open (audit C) |
| 8 | Several plates | lateral tibial plateau, medial distal humerus, volar radius | Possibly sunk into bone | to confirm visually (audit E) |
| 9 | Nails / prostheses (10) | all | Canal position not measurable yet | open (audit F) |

Full details: `AUDIT_REPORT.md`.

## Decision log
- 2026-12: Operative Book tab removed; reduction-demo buttons, Phase 1/2/3, and View Normal/X-Ray
  removed; "C-Arm View" renamed "X-Ray View"; X-ray on by default when an implant is placed;
  `<` / `>` step buttons added on stage; recommended implant 2D images shown under a selected fracture.
