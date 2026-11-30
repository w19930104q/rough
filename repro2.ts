import { RoughGenerator } from './src/generator';

// Exact user scenario: seed=4409, shapeA, shapeB, shapeA, reuse-cache, render-twice
// shapeA = 100x100, shapeB = 200x200 (different sizes, same seed)

// Simulate: app creates generator on page load
const gen = new RoughGenerator();

console.log('=== Simulating: cache-flow=seed4409;shapeA;shapeB;shapeA;reuse-cache;render-twice ===\n');

// Step 1: Generate shapeA
console.log('--- Step 1: Generate shapeA (100x100) ---');
const shapeA = gen.rectangle(10, 10, 100, 100, { seed: 4409, fill: 'blue', fillStyle: 'cross-hatch' });
const outlineA = shapeA.sets[shapeA.sets.length - 1].ops;
console.log(`Ops count: ${outlineA.length}`);
outlineA.forEach((op, i) => {
  console.log(`  [${i}] ${op.op}: [${op.data.map(d => d.toFixed(4)).join(', ')}]`);
});

// Step 2: Generate shapeB  
console.log('\n--- Step 2: Generate shapeB (200x200) ---');
const shapeB = gen.rectangle(10, 10, 200, 200, { seed: 4409, fill: 'red', fillStyle: 'cross-hatch' });
const outlineB = shapeB.sets[shapeB.sets.length - 1].ops;
console.log(`Ops count: ${outlineB.length}`);
outlineB.forEach((op, i) => {
  console.log(`  [${i}] ${op.op}: [${op.data.map(d => d.toFixed(4)).join(', ')}]`);
});

// Step 3: Generate shapeA again
console.log('\n--- Step 3: Generate shapeA again ---');
const shapeA2 = gen.rectangle(10, 10, 100, 100, { seed: 4409, fill: 'blue', fillStyle: 'cross-hatch' });
const outlineA2 = shapeA2.sets[shapeA2.sets.length - 1].ops;
console.log(`Ops count: ${outlineA2.length}`);
outlineA2.forEach((op, i) => {
  console.log(`  [${i}] ${op.op}: [${op.data.map(d => d.toFixed(4)).join(', ')}]`);
});

// Compare
console.log('\n=== Comparison ===');
const match = JSON.stringify(outlineA) === JSON.stringify(outlineA2);
console.log(`shapeA == shapeA2: ${match}`);

// Check options objects
console.log('\n=== Options check ===');
console.log(`shapeA.options === shapeA2.options: ${shapeA.options === shapeA2.options}`);
console.log(`shapeA.options.randomizer: ${(shapeA.options as any).randomizer ? 'exists' : 'undefined'}`);
console.log(`shapeB.options.randomizer: ${(shapeB.options as any).randomizer ? 'exists' : 'undefined'}`);
console.log(`shapeA2.options.randomizer: ${(shapeA2.options as any).randomizer ? 'exists' : 'undefined'}`);
console.log(`gen.defaultOptions.randomizer: ${(gen.defaultOptions as any).randomizer ? 'exists (POLLUTED!)' : 'undefined'}`);

// Now: what happens when a call WITHOUT options is made first?
console.log('\n=== AFTER pollution via no-option call ===');
const gen2 = new RoughGenerator();
const dirty = gen2.rectangle(0, 0, 10, 10); // pollutes defaultOptions
console.log(`gen2.defaultOptions.randomizer: ${(gen2.defaultOptions as any).randomizer ? 'exists (POLLUTED!)' : 'undefined'}`);

const shapeA_polluted = gen2.rectangle(10, 10, 100, 100, { seed: 4409, fill: 'blue', fillStyle: 'cross-hatch' });
const outlineA_polluted = shapeA_polluted.sets[shapeA_polluted.sets.length - 1].ops;
console.log(`\nshapeA (after pollution) first move: [${outlineA_polluted[0].data.map(d => d.toFixed(4)).join(', ')}]`);
console.log(`shapeA (clean) first move:        [${outlineA[0].data.map(d => d.toFixed(4)).join(', ')}]`);
console.log(`Match after pollution: ${JSON.stringify(outlineA) === JSON.stringify(outlineA_polluted)}`);
