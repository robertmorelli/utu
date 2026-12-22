// The everyday standard library (examples/stdlib.utu: Str's text methods,
// F64's math, std:StrMap, std:Random, std:console, std:time).
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileFile, instantiateNode, loadNodeCompiler } from '../src/selfhost/node.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(ROOT, 'examples', 'stdlib.utu');
const expected = {
  text: 'HELLO, WORLD|8|8|true|true|false',
  pieces: 'a-b--c|x, y, z',
  padded: '007|ab..|ababab|[x ][ x]',
  parsed: 42 - 16 + 1000 - 1,
  floats: 12.5,
  math: 500 + 1024 + 5 + 1 + 2 + 3 + 1,
  specials: 111,
  words: '4 3 1 -1 true',
  // Keys 0..199 but the multiples of 3: their sum, and how many.
  removals: (19900 - 3 * (66 * 67) / 2) * 1000 + 133,
  dice: 116,
  logged: 1,
};

const built = await compileFile(await loadNodeCompiler(), file, { optimize: 'size' });
assert.ok(built.wasm, built.diagnostics.map(d => d.message).join('\n'));
const selfhost = (await instantiateNode(built.wasm, built.spec)).exports;

const log = console.log;
const printed = [];
console.log = (...args) => printed.push(args.join(' '));
try {
  for (const [name, value] of Object.entries(expected)) {
    assert.equal(selfhost[name](), value, `self-hosted: ${name}`);
  }
} finally {
  console.log = log;
}
assert.deepEqual(printed, ['to stdout']);
// examples/collections.utu: IntMap, Map, Set, and a key of one's own, at every level.
for (const optimize of ['none', 'size', 'speed']) {
  const maps = await compileFile(await loadNodeCompiler(), path.join(ROOT, 'examples', 'collections.utu'), { optimize });
  assert.ok(maps.wasm, maps.diagnostics.map(d => d.message).join('\n'));
  const run = (await instantiateNode(maps.wasm, maps.spec)).exports;
  assert.equal(run.int_map(), '1 SEVEN ? true false');
  // 0 to 999 but the multiples of 3: how many, their sum, and no wrong answer.
  assert.equal(run.int_map_removals(), '666 332667 0');
  assert.equal(run.map_removals(), '666 332667 0');
  assert.equal(run.own_key(), 'rook empty 1');
  assert.equal(run.set(), '3 true false true 2 0');
}
console.log(`stdlib: ${Object.keys(expected).length} uses of text, math, maps, random numbers, the console and clocks, with the self-hosted compiler`);
