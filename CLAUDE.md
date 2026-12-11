# OrthoAtlas — notes for Claude

Read before working: `PROJECT_VISION.md` (goals, principles, known artifacts),
`PLACEMENT_STANDARDS.md` (coordinates, landmarks, placement + validation rules),
`ASSET_MANIFEST.md` (assets, units, loading).

- The owner is a clinician, not a developer: plain-language explanations, small verified steps.
- Keep it fast on phones; no per-frame collision/physics.
- Never patch one implant with arbitrary coordinates; fix the shared rule or landmark data.
- Run with Node 22: `node_modules/node/bin/node.exe node_modules/vite/bin/vite.js` (local copy);
  typecheck: `node_modules/node/bin/node.exe node_modules/typescript/bin/tsc --noEmit`.
- Update the Known Artifacts table in `PROJECT_VISION.md` after each fix.
