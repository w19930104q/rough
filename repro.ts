import { RoughGenerator } from './src/generator';
import { Random } from './src/math';

function opsToPoints(ops: any[]): string {
  return ops.map((op: any) => {
    const data = op.data.map((d: number) => d.toFixed(4));
    return `${op.op}(${data.join(',')})`;
  }).join(' -> ');
}

// Scenario: two shapes with same seed, different sizes
const gen = new RoughGenerator();

console.log('=== Seed consistency test ===');
console.log('');

// Shape A: 100x100 rectangle
const shapeA1 = gen.rectangle(10, 10, 100, 100, { seed: 4409, fill: 'blue', fillStyle: 'hachure' });
console.log('ShapeA (100x100) first gen:');
console.log(`  Outline ops count: ${shapeA1.sets[shapeA1.sets.length - 1].ops.length}`);
const outlineA1 = shapeA1.sets[shapeA1.sets.length - 1].ops;
console.log(`  First move: [${outlineA1[0].data.map(d => d.toFixed(4)).join(', ')}]`);
console.log(`  Last endpoint: [${outlineA1[outlineA1.length - 1].data.slice(-2).map(d => d.toFixed(4)).join(', ')}]`);

// Shape B: 200x200 rectangle (different size, same seed)
const shapeB = gen.rectangle(10, 10, 200, 200, { seed: 4409, fill: 'red', fillStyle: 'hachure' });
console.log('');
console.log('ShapeB (200x200):');
console.log(`  Outline ops count: ${shapeB.sets[shapeB.sets.length - 1].ops.length}`);
const outlineB = shapeB.sets[shapeB.sets.length - 1].ops;
console.log(`  First move: [${outlineB[0].data.map(d => d.toFixed(4)).join(', ')}]`);
console.log(`  Last endpoint: [${outlineB[outlineB.length - 1].data.slice(-2).map(d => d.toFixed(4)).join(', ')}]`);

// Shape A again: should match shapeA1
const shapeA2 = gen.rectangle(10, 10, 100, 100, { seed: 4409, fill: 'blue', fillStyle: 'hachure' });
console.log('');
console.log('ShapeA (100x100) second gen:');
console.log(`  Outline ops count: ${shapeA2.sets[shapeA2.sets.length - 1].ops.length}`);
const outlineA2 = shapeA2.sets[shapeA2.sets.length - 1].ops;
console.log(`  First move: [${outlineA2[0].data.map(d => d.toFixed(4)).join(', ')}]`);
console.log(`  Last endpoint: [${outlineA2[outlineA2.length - 1].data.slice(-2).map(d => d.toFixed(4)).join(', ')}]`);

// Compare
console.log('');
console.log('=== Comparison ===');
const a1a2Match = JSON.stringify(outlineA1) === JSON.stringify(outlineA2);
console.log(`ShapeA first vs second gen match: ${a1a2Match}`);

// Now check: is the randomizer shared?
console.log('');
console.log('=== Randomizer sharing check ===');
const r1 = new Random(4409);
const seq1 = Array.from({length: 5}, () => r1.next());
console.log(`Fresh Random(4409) first 5: ${seq1.map(v => v.toFixed(6)).join(', ')}`);

const r2 = new Random(4409);
const seq2 = Array.from({length: 5}, () => r2.next());
console.log(`Fresh Random(4409) first 5: ${seq2.map(v => v.toFixed(6)).join(', ')}`);
console.log(`Match: ${JSON.stringify(seq1) === JSON.stringify(seq2)}`);

// Check if defaultOptions gets polluted
console.log('');
console.log('=== defaultOptions pollution check ===');
console.log(`defaultOptions.randomizer before any no-option call: ${(gen.defaultOptions as any).randomizer ? 'EXISTS' : 'undefined'}`);

// Call without options (should NOT be done but let's check)
const noOptShape = gen.rectangle(10, 10, 50, 50);
console.log(`defaultOptions.randomizer after no-option call: ${(gen.defaultOptions as any).randomizer ? 'EXISTS (BUG!)' : 'undefined'}`);

// Now call WITH options
const withOptShape = gen.rectangle(10, 10, 100, 100, { seed: 9999 });
const o = withOptShape.options as any;
console.log(`withOptShape options.randomizer: ${o.randomizer ? 'EXISTS (BUG - inherited from defaultOptions!)' : 'undefined (correct)'}`);
if (o.randomizer) {
  const fresh9999 = new Random(9999);
  const actual = o.randomizer.next();
  const expected = fresh9999.next();
  console.log(`  Actual next: ${actual.toFixed(6)}, Expected from seed 9999: ${expected.toFixed(6)}`);
}
