# Fixation principles used by the placement engine

Status: DRAFT for surgeon review. Each rule says where it comes from. Rules marked
**[unverified]** are common teaching figures I could not trace to a source yet; they are used as
soft guidance only (a warning, never a hard block) until a surgeon confirms them.

A placement is only "correct" if **the implant is inside / on the right part of the bone**, not just
"touching some bone". The engine therefore validates against anatomy (landmarks), not against stray
ray hits.

## Pedicle screws (thoracolumbar spine)
- Entry point is the confluence of the pars interarticularis, the mamillary process, the lateral
  border of the superior facet and the mid transverse process (AO Surgery Reference, pedicle screw
  insertion). Starting at or medial to the lateral border of the pars raises medial-breach risk.
- Trajectory runs **inside the pedicle**, converging medially toward the vertebral body, parallel to
  the superior endplate in the sagittal plane. A trajectory that leaves the pedicle laterally,
  medially (canal) or inferiorly (exiting root) is a breach.
- Screw tip should end in the anterior part of the vertebral body, short of the anterior cortex.
  **[unverified]** ~70–80 % of body depth; screw diameter ≤ ~70 % of pedicle width.
- Rods connect the screw heads; the rod is therefore *derived from* the head positions, not placed
  independently.

## Plate fixation (AO principles)
- Plate span ratio = plate length / overall fracture length; screw density = screws inserted /
  plate holes (AO Dialogue 2/09; TK News 1/10).
- Bridge plating: a long plate with few screws; no more than about half the holes need screws
  (AO Surgery Reference). Guidance: plate ≈ 2–3× fracture length in comminuted fractures, 8–10× in
  simple fractures (TK News 1/10).
- Working length governs stiffness: omitting the screw hole on each side of the fracture roughly
  doubles flexibility in compression and torsion (Stoffel et al., PubMed 14580982). Too long a
  working length with no bone contact raises early failure risk.
- Plate must contact bone along its length (pre-contoured); a gap under the plate or under the
  edges means the plate is not seated. Locked screws do not need plate-bone contact; compression
  plating does.

## Dynamic hip screw / sliding hip screw
- The lag screw lies along the **femoral neck axis**, ending in the femoral head, ideally central
  (centre-centre) or inferior-central. Cut-out is more frequent with superior or anterior
  placement (reviews cited in SICOT-J 2023; JBJS 2012;94:1266).
- Tip-apex distance (TAD) **≤ 25 mm** is protective against cut-out (SICOT-J 2023). TAD measures
  how far the tip lies from the head apex, summed in AP and lateral views.
- The side plate sits flush on the lateral femoral cortex; barrel angle (135° etc.) must match the
  neck-shaft angle of the bone within a few degrees.

## External fixation
- Pins are placed in "safe corridors", bicortical, and at least two pin groups on each side of the
  injury, spread apart for stiffness. Frames must connect to every bone they span (e.g. the delta
  frame to tibia **and** calcaneus). **[unverified]** exact corridor angles per segment.

## Free screws / K-wires
- A screw or wire is judged by whether its *whole path* lies inside the bone it is meant to hold
  (cortex-to-cortex or tip inside a safe zone), not by whether its first point touches the surface.

## What the engine will check (advisory only, never clinical certification)
1. Seated: the implant footprint touches bone (plates) or the shank starts at the cortex (screws).
2. Contained: screw path stays inside the host bone for ≥ 90 % of its length (needs a real
   inside-bone test — the meshes are not watertight, see ASSET_MANIFEST.md).
3. Anatomical: pedicle screws lie inside the pedicle; DHS lag screw lies on the neck axis with
   TAD ≤ 25 mm; plates sit on the intended cortex.
4. Constructs: rods/frames connect all the screws/pins they claim to.
5. Mechanics (soft): plate span, screw density, working length, pin spread.

Sources: AO Surgery Reference (pedicle screw insertion, bridge plating); AO Dialogue 2/09; TK News
1/10; Stoffel et al., Clin Biomech 2003 (PubMed 14580982); SICOT-J 2023 (modified TAD); De Bruijn
et al., JBJS Am 2012;94:1266.
