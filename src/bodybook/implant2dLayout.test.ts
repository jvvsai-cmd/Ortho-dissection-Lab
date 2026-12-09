import test from 'node:test';
import assert from 'node:assert/strict';
import { ORTHOPAEDIC_IMPLANT_CATALOG } from './implantCatalog';
import {
  buildImplant2DSpec,
  resolveImplant2DArchetype,
  validateImplant2DHoles,
} from './implant2dLayout';

test('all 54 catalogue implants resolve to valid 2D specs with zero overlapping holes', () => {
  assert.equal(ORTHOPAEDIC_IMPLANT_CATALOG.length, 54);

  for (const def of ORTHOPAEDIC_IMPLANT_CATALOG) {
    const expectedArchetype = resolveImplant2DArchetype(def);
    const spec = buildImplant2DSpec(def);
    assert.equal(spec.archetype, expectedArchetype, `${def.id} must preserve its resolved archetype`);
    assert.equal(spec.viewBoxWidth, 320, `${def.id} width`);
    assert.equal(spec.viewBoxHeight, 150, `${def.id} height`);

    const check = validateImplant2DHoles(spec, 3.0);
    assert.equal(
      check.ok,
      true,
      `Implant ${def.id} (${spec.archetype}) has overlapping holes: ${JSON.stringify(check.overlaps)}`,
    );

    for (const h of spec.holes) {
      assert.ok(h.x >= 20 && h.x <= 300, `${def.id} hole x out of bounds: ${h.x}`);
      assert.ok(h.y >= 20 && h.y <= 130, `${def.id} hole y out of bounds: ${h.y}`);
    }
  }
});

test('specialized orthopaedic implants map to their distinct anatomical archetypes', () => {
  const byId = new Map(ORTHOPAEDIC_IMPLANT_CATALOG.map((d) => [d.id, d]));

  assert.equal(resolveImplant2DArchetype(byId.get('imp-sh-clavicle-lcp')!), 'plate_clavicle_s');
  assert.equal(resolveImplant2DArchetype(byId.get('imp-sh-philos-lcp')!), 'plate_philos');
  assert.equal(resolveImplant2DArchetype(byId.get('imp-wr-volar-lcp')!), 'plate_volar_radius');
  assert.equal(resolveImplant2DArchetype(byId.get('imp-hip-acetab-recon')!), 'plate_recon_curved');
  assert.equal(resolveImplant2DArchetype(byId.get('imp-hd-1mc-tplate')!), 'plate_mini_t');
  assert.equal(resolveImplant2DArchetype(byId.get('imp-hd-scaphoid-hcs')!), 'screw_headless_hcs');
  assert.equal(resolveImplant2DArchetype(byId.get('imp-el-olecranon-tbw')!), 'kwire_tbw');
  assert.equal(resolveImplant2DArchetype(byId.get('imp-hip-pfna')!), 'nail_pfna_blade');
  assert.equal(resolveImplant2DArchetype(byId.get('imp-hip-femoral-im-nail')!), 'nail_femoral_recon');
  assert.equal(resolveImplant2DArchetype(byId.get('imp-dt-prosthesis')!), 'prosthesis_ankle');
  assert.equal(resolveImplant2DArchetype(byId.get('imp-exfix-ankle-delta')!), 'exfix_delta_ankle');
});
