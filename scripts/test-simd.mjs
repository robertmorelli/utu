// std:Simd and a mem's vectors: each function of std/Simd.utu against its
// instruction written in @wat, on the same values; a mem's load_v128,
// store_v128, load_splat, copy_from and copy_to in every build mode; the
// lane mistakes; and a safe build's traps past a mem's length.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileFile, instantiateNode, loadNodeCompiler } from '../src/selfhost/node.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const utu = await loadNodeCompiler();
const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'utu-simd-'));
let n = 0;
const write = async text => { const file = path.join(dir, `case${n++}.utu`); await fs.writeFile(file, text); return file; };
const build = async (text, options = {}) => {
  const built = await compileFile(utu, await write(text), options);
  assert.ok(built.wasm, built.diagnostics.map(d => d.message).join('\n'));
  return (await instantiateNode(built.wasm, built.spec)).exports;
};

try {
  // ── Each function against its instruction ──────────────────────────────
  // Two vectors of bytes but 0x7f and 0xff: negative and positive lanes of
  // every width, and no NaN in a float lane (its exponent is never all ones).
  const bytes = seed => Array.from({ length: 16 }, (_, i) => { let b = (seed * 97 + i * 61 + 13) % 256; return b === 0x7f || b === 0xff ? b - 1 : b; });
  const va = `I8x16.of(${bytes(1).join(', ')}).bits()`;
  const vb = `I8x16.of(${bytes(2).join(', ')}).bits()`;
  const scalar = { I32: '-123456789', U32: '4000000000', I64: '-5000000000', F32: '1.5', F64: '-2.25' };
  const vectors = new Set(['&', 'V128', 'M128', 'I8x16', 'U8x16', 'I16x8', 'U16x8', 'I32x4', 'U32x4', 'I64x2', 'F32x4', 'F64x2']);
  const symbol = { add: '+', sub: '-', mul: '*', div: '/', band: '&', bor: '|', bxor: '^' };
  const source = await fs.readFile(path.join(ROOT, 'std', 'Simd.utu'), 'utf8');
  const refs = [];
  const cases = [];
  let mod = null;
  for (const line of source.split('\n')) {
    const opened = line.match(/^mod (\w+) \{/);
    if (opened) { mod = opened[1]; continue; }
    const m = line.match(/^    fn (&[.:])?(\w+) *(?:\|([\w, ]+)\| )?(?:\(([^)]*)\) )?(\S+) => @ir\/\\ <ir-([\w-]+)>(.*)<\/ir-[\w-]+> \\\/$/);
    if (!m || m[6] === 'lanes' || m[6] === 'shuffle') continue;
    const [, form, name, captures, list, result, tag] = m;
    const params = [
      ...(captures ? captures.split(', ').map(p => [p, '&']) : []),
      ...(list ? list.split(', ').map(p => p.split(': ')) : []),
    ];
    const k = cases.length;
    // The instruction: `i32x4-extract-lane` is i32x4.extract_lane, its lane 1.
    const instr = tag.replace('-', '.').replaceAll('-', '_');
    // (An M128 is a parameter as itself; a comparison's is read as bits.)
    const wat = (t, param) => t === 'M128' && param ? 'M128' : vectors.has(t) ? 'V128' : t;
    const typeOf = t => t === '&' ? mod : t;
    const operand = ([p, t], i) => {
      if (p === 'lane') return null;
      if (t === 'M128') return `I32x4.lt(I32x4.from_bits(${va}), I32x4.from_bits(${vb}))`;
      if (vectors.has(t)) return `${typeOf(t) === 'V128' ? '' : `${typeOf(t)}.from_bits(`}${i % 2 ? vb : va}${typeOf(t) === 'V128' ? '' : ')'}`;
      return p === 'n' ? '3' : scalar[t];
    };
    const args = params.map(operand);
    const lane = params.some(([p]) => p === 'lane');
    const refParams = params.filter(([p]) => p !== 'lane').map(([p, t]) => `${p}: ${wat(t, true)}`).join(', ');
    // (The instruction's operands in its order: bitselect takes the mask last.)
    const operands = name === 'select' ? ['a', 'b', 'm'] : params.map(([p]) => p).filter(p => p !== 'lane');
    const body = `(${instr}${lane ? ' 1' : ''} ${operands.map(p => `(local.get $${p})`).join(' ')})`;
    refs.push(`fn ref${k}(${refParams}) ${wat(result)} => @wat/\\ ${body} \\/`);
    // The call through std: an operator, a method, or the module's function.
    const given = params.map((p, i) => p[0] === 'lane' ? '1' : args[i]);
    let call;
    if (form === '&:') call = given.length === 1 ? (name === 'neg' ? `-(${given[0]})` : `~(${given[0]})`) : `(${given[0]}) ${symbol[name]} (${given[1]})`;
    else if (form === '&.') call = `(${given[0]}).${name}(${given.slice(1).join(', ')})`;
    else call = `${mod}.${name}(${given.join(', ')})`;
    const refArgs = params.map(([p, t], i) => p === 'lane' ? null
      : t === 'M128' || !vectors.has(t) || typeOf(t) === 'V128' ? args[i] : `${args[i]}.bits()`).filter(a => a !== null);
    const refCall = `ref${k}(${refArgs.join(', ')})`;
    const same = result === 'M128' ? `same(${refCall}, I32x4.select(${call}, I32x4.splat(-1), I32x4.splat(0)).bits())`
      : vectors.has(result) ? `same(${refCall}, (${call})${typeOf(result) === 'V128' ? '' : '.bits()'})`
      : `${refCall} == ${call}`;
    cases.push({ name: `${mod}.${name}`, test: `    fn c${k}() Bool => ${same}` });
  }
  assert.ok(cases.length >= 247, `only ${cases.length} functions read from std/Simd.utu`);
  const program = `fn same(a: V128, b: V128) Bool => I32x4.all_true(I32x4.eq(I32x4.from_bits(a), I32x4.from_bits(b)))
${refs.join('\n')}
lib {
${cases.map(c => c.test).join('\n')}
}
`;
  for (const optimize of ['size', 'speed']) {
    const exports = await build(program, { optimize });
    const wrong = cases.filter((_, k) => exports[`c${k}`]() !== 1 && exports[`c${k}`]() !== true).map(c => c.name);
    assert.deepEqual(wrong, [], `${optimize}: these differ from their instruction`);
  }
  console.log(`std:Simd: ${cases.length} functions each give what their instruction gives`);

  // ── A mem's vectors, in every build mode ────────────────────────────────
  const mems = `mem buf: I32
mem perm: U8
mem wide: F64
lib {
    fn run() I32 {
        buf.copy_from(0, [5, -3, 9, 1, 7, 2, 8, 0], 0, 8)
        let x = buf.load_v128(0)
        let m = I32x4.bitmask(I32x4.lt(x, I32x4.splat(4)))
        for (0 ..< 16) |i| perm.push(15 - i)
        let r = x.swizzle(perm.load_v128(0))
        buf.store_v128(4, I32x4.of(10, 20, 30, 40) + buf.load_splat(1))
        let out = Array[I32].new(10, 0)
        buf.copy_to(2, out, 1, 6)
        wide.resize(2)
        wide.store_v128(0, F64x2.of(1.5, -0.25))
        let s = I32x4.shuffle(x, r, [3, 2, 5, 0])
        return m * 1000000 + (r.extract(3) >> 24) * 10000 + out[1] + out[2] + out[5] * 10 + out[6] * 100 + wide[1].i32() + s.extract(0) + s.extract(1) * 100
    }
}
`;
  // m: lanes 1 and 3 are below 4 (10); r's lane 3 is x's lane 0 byte-reversed (5);
  // out[1..7) = buf[2..8) = 9, 1, 7, 17, 27, 37; wide[1] is -0.25 (0); s = x3, x2.
  const want = 10 * 1000000 + 5 * 10000 + 9 + 1 + 27 * 10 + 37 * 100 + 0 + 1 + 9 * 100;
  for (const mode of ['debug', 'small', 'fast', 'smallUnsafe', 'fastUnsafe']) {
    assert.equal((await build(mems, { mode })).run(), want, mode);
  }
  console.log('mem vectors: load_v128, store_v128, load_splat, copy_from and copy_to in every build mode');

  // ── Mistakes ────────────────────────────────────────────────────────────
  for (const [text, message] of [
    ['main {\n    let i = 2\n    let x = I32x4.splat(1).extract(i)\n}\n', 'A lane is a constant, 0 to 3'],
    ['main {\n    let x = I8x16.splat(1).replace(16, 0)\n}\n', 'A lane is a constant, 0 to 15'],
    ['main {\n    let v = F64x2.splat(1.0)\n    let x = F64x2.shuffle(v, v, [0, 4])\n}\n', 'A shuffle takes [2 constants], each 0 to 3'],
    ['main {\n    let v = I16x8.splat(1)\n    let x = I16x8.shuffle(v, v, [0, 1])\n}\n', 'A shuffle takes [8 constants], each 0 to 15'],
    ['vec v: I32\nmain {\n    let x = v.load_v128(0)\n}\n', 'vec v has no method load_v128'],
    ['mem m: I32\nmain {\n    m.store_v128(0, 5)\n}\n', 'Expected I32x4, got I32'],
    ['const mem m: I32 = [1, 2, 3, 4]\nmain {\n    m.store_v128(0, I32x4.splat(1))\n}\n', 'mem m is const: no store_v128'],
    ['const mem m: I32 = [1, 2, 3, 4]\nmain {\n    m.copy_from(0, [1], 0, 1)\n}\n', 'mem m is const: no copy_from'],
    // (A wrong `using` of std:Simd is one mistake: the types are still imported.)
    ['using Simd from std:Simd\nmain {\n    let x = I32x4.bitmask(I32x4.lt(I32x4.splat(1), I32x4.splat(2)))\n}\n',
      "Unknown module Simd; the file defines 'I8x16', 'U8x16', 'I16x8', 'U16x8', 'I32x4', 'U32x4', 'I64x2', 'F32x4', 'F64x2'"],
  ]) {
    const built = await compileFile(utu, await write(text), {});
    assert.deepEqual(built.diagnostics.map(d => d.message), [message], text);
  }
  console.log('mistakes: a lane or shuffle not constant or out of range, vectors of a vec, a store of no vector, a const mem written, a wrong using');

  // A file's own I32x4 is its own: std:Simd is not imported over it.
  assert.equal((await build('mod I32x4 {\n    fn hi() I32 => 7\n}\nlib {\n    fn run() I32 => I32x4.hi()\n}\n')).run(), 7);
  console.log('a file\'s own I32x4 is not std:Simd\'s');

  // ── A safe build traps past the length ──────────────────────────────────
  // A vector's elements are checked to its last: 16 bytes past a length of 15 trap.
  for (const [name, size, body] of [['read', 15, 'bytes.load_v128(0)'], ['write', 15, 'bytes.store_v128(0, U8x16.splat(1))'],
    ['splat', 1, 'let x = bytes.load_splat(1)'], ['copy', 4, 'bytes.copy_to(1, Array[I32].new(9, 0), 0, 4)']]) {
    const file = await write(`mem bytes: U8\nmain {\n    bytes.resize(${size})\n    ${body}\n}\n`);
    for (const mode of ['small', 'fast']) {
      const run = spawnSync(process.execPath, ['cli/utu.mjs', 'run', file, '-O', mode], { cwd: ROOT, encoding: 'utf8', timeout: 600_000 });
      assert.equal(run.status, 1, `${name} ${mode}: ${run.stderr}`);
      assert.match(run.stderr, /TRAP  Index out of bounds/, `${name} ${mode}`);
    }
  }
  console.log('traps: vector reads, writes, splats and copies past a mem\'s length, in safe builds');
} finally {
  await fs.rm(dir, { recursive: true, force: true });
}
