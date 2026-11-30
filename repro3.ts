import { RoughGenerator } from './src/generator';
import { RoughCanvas } from './src/canvas';
import { Drawable } from './src/core';

// Full scenario: cache-flow=seed4409;shapeA;shapeB;shapeA;reuse-cache;render-twice
// This simulates a whiteboard app that:
// 1. Generates shapes, caches the Drawable objects
// 2. Re-renders from cache
// 3. Regenerates and compares

console.log('=== Full cache-flow test ===\n');

// Test 1: Same seed, different shapes - each must be deterministic
console.log('--- Test 1: Deterministic generation ---');
const gen = new RoughGenerator();

const shapeA1 = gen.rectangle(10, 10, 100, 100, {
  seed: 4409,
  fill: 'blue',
  fillStyle: 'hachure',
  roughness: 1.5,
});
const shapeA2 = gen.rectangle(10, 10, 100, 100, {
  seed: 4409,
  fill: 'blue',
  fillStyle: 'hachure',
  roughness: 1.5,
});

const shapeB1 = gen.rectangle(20, 20, 200, 200, {
  seed: 4409,
  fill: 'red',
  fillStyle: 'hachure',
  roughness: 1.5,
});
const shapeB2 = gen.rectangle(20, 20, 200, 200, {
  seed: 4409,
  fill: 'red',
  fillStyle: 'hachure',
  roughness: 1.5,
});

const aMatch = JSON.stringify(shapeA1) === JSON.stringify(shapeA2);
const bMatch = JSON.stringify(shapeB1) === JSON.stringify(shapeB2);
console.log(`ShapeA determinism: ${aMatch ? 'PASS' : 'FAIL'}`);
console.log(`ShapeB determinism: ${bMatch ? 'PASS' : 'FAIL'}`);

// Test 2: Alternating generation (shapeA, shapeB, shapeA)
console.log('\n--- Test 2: Alternating generation ---');
const gen2 = new RoughGenerator();
const altA1 = gen2.rectangle(10, 10, 100, 100, { seed: 4409, roughness: 1.5 });
const altB = gen2.rectangle(20, 20, 200, 200, { seed: 4409, roughness: 1.5 });
const altA2 = gen2.rectangle(10, 10, 100, 100, { seed: 4409, roughness: 1.5 });

const altMatch = JSON.stringify(altA1) === JSON.stringify(altA2);
console.log(`Alternating shapeA match: ${altMatch ? 'PASS' : 'FAIL'}`);
console.log(`altA1 first move: [${altA1.sets[altA1.sets.length-1].ops[0].data.map(d=>d.toFixed(4)).join(',')}]`);
console.log(`altA2 first move: [${altA2.sets[altA2.sets.length-1].ops[0].data.map(d=>d.toFixed(4)).join(',')}]`);

// Test 3: Cache reuse - Drawable replay produces same points
console.log('\n--- Test 3: Cache hit vs regeneration ---');
const cached = altA1; // "cached" Drawable
const regenerated = gen2.rectangle(10, 10, 100, 100, { seed: 4409, roughness: 1.5 });

const cacheMatch = JSON.stringify(cached.sets) === JSON.stringify(regenerated.sets);
console.log(`Cache == Regenerated: ${cacheMatch ? 'PASS' : 'FAIL'}`);

// Compare every op point
console.log('\n--- Test 4: Point-by-point comparison ---');
const cachedOps = cached.sets[cached.sets.length - 1].ops;
const regenOps = regenerated.sets[regenerated.sets.length - 1].ops;
let allMatch = true;
for (let i = 0; i < cachedOps.length; i++) {
  const c = cachedOps[i];
  const r = regenOps[i];
  const match = c.op === r.op && c.data.every((d: number, j: number) => Math.abs(d - r.data[j]) < 0.0001);
  if (!match) {
    console.log(`  Mismatch at op[${i}]: cached ${c.op}[${c.data.map(d=>d.toFixed(4)).join(',')}] vs regen ${r.op}[${r.data.map(d=>d.toFixed(4)).join(',')}]`);
    allMatch = false;
  }
}
console.log(`Point-by-point: ${allMatch ? 'ALL MATCH' : 'MISMATCHES FOUND'}`);

// Test 5: No pollution from no-option calls
console.log('\n--- Test 5: No pollution from no-option calls ---');
const gen3 = new RoughGenerator();
gen3.rectangle(0, 0, 50, 50); // no options - should NOT pollute defaultOptions
gen3.rectangle(0, 0, 50, 50); // no options again

const seeded1 = gen3.rectangle(10, 10, 100, 100, { seed: 4409, roughness: 1.5 });
const seeded2 = gen3.rectangle(10, 10, 100, 100, { seed: 4409, roughness: 1.5 });
const seedMatch = JSON.stringify(seeded1) === JSON.stringify(seeded2);
console.log(`Seeded after no-option calls: ${seedMatch ? 'PASS' : 'FAIL'}`);
console.log(`gen3.defaultOptions.randomizer: ${(gen3.defaultOptions as any).randomizer ? 'EXISTS (BUG)' : 'undefined (OK)'}`);

// Test 6: SVG path generation
console.log('\n--- Test 6: toPaths stability ---');
const paths1 = gen3.toPaths(seeded1);
const paths2 = gen3.toPaths(seeded2);
const pathsMatch = JSON.stringify(paths1) === JSON.stringify(paths2);
console.log(`toPaths match: ${pathsMatch ? 'PASS' : 'FAIL'}`);

// Summary
console.log('\n========================================');
const allPassed = aMatch && bMatch && altMatch && cacheMatch && allMatch && seedMatch && pathsMatch;
console.log(allPassed ? 'ALL TESTS PASSED' : 'SOME TESTS FAILED');
