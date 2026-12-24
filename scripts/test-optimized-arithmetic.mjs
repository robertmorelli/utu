// Random integer arithmetic over fields, elements, locals and captures gives
// the same numbers at every optimization level.
//
//   node scripts/test-optimized-arithmetic.mjs [programs] [seed]
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { compileFile, instantiateNode, loadNodeCompiler } from '../src/selfhost/node.js';

const PROGRAMS = Number(process.argv[2] ?? 500);
let state = Number(process.argv[3] ?? 7);
const random = n => {
  state = (state * 1103515245 + 12345) & 0x7fffffff;
  return (state >> 8) % n;
};
const one = list => list[random(list.length)];
const constant = () => one([2, 4, 8, 3, 16, -1, 0, 1, 7]);
const value = () => one(['p.x', 'p.y', 'a', 'b', 'n', 'q.x', 'xs[1]', 'xs.len()', 'f1(a)']);
const expr = depth => depth <= 0 ? value() : one([
  () => `${constant()} * ${expr(depth - 1)}`,
  () => `(${expr(depth - 1)} + ${expr(depth - 1)})`,
  () => `(${constant()} - ${expr(depth - 1)})`,
  () => `(${expr(depth - 1)} * ${constant()})`,
  () => `(${expr(depth - 1)} & ${constant()})`,
  () => `(${expr(depth - 1)} >> 1)`,
  () => `(${constant()} | ${expr(depth - 1)})`,
])();

function program() {
  const lets = Array.from({ length: 1 + random(4) }, (_, i) => `    let v${i} = ${i ? `v${i - 1} + ` : ''}${expr(random(3))}`);
  const use = () => `v${random(lets.length)}`;
  return `struct P:
    | x: I32
    | y: I32
fn f1(n: I32) I32 => n * 3 + 1
fn g(p: P, q: P, xs: Array[I32], n: I32) I32 {
    let a = p.y
    let b = q.x
${lets.join('\n')}
    let c: cl(I32) I32 = cl(x) { return ${constant()} * ${use()} + x }
    return ${constant()} * ${use()} + ${constant()} * ${use()} - ${constant()} * a${random(2) ? ' + c(b)' : ''}
}
lib { fn r(n: I32) I32 => g(P { x: n, y: n + 5 }, P { x: 11, y: 2 }, [n, 9, 4], n) }
`;
}

const utu = await loadNodeCompiler();
const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'utu-arithmetic-'));
const file = path.join(dir, 'program.utu');
try {
  for (let i = 0; i < PROGRAMS; i++) {
    const text = program();
    await fs.writeFile(file, text);
    const got = [];
    for (const mode of ['debug', 'small', 'fast']) {
      const { wasm, spec, diagnostics } = await compileFile(utu, file, { mode });
      assert.ok(wasm, `${diagnostics[0]?.message}\n${text}`);
      const { exports } = await instantiateNode(wasm, spec).catch(error => assert.fail(`${mode}: ${error.message}\n${text}`));
      got.push([3, -7, 100].map(n => exports.r(n)));
    }
    assert.deepEqual(got, [got[0], got[0], got[0]], text);
  }
} finally {
  await fs.rm(dir, { recursive: true, force: true });
}
console.log(`optimized arithmetic: ${PROGRAMS} programs, the same numbers at every level`);
