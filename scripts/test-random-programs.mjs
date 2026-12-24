// Random programs (loops, breaks, arrays, closures, pipelines, matches) give
// at every optimization level what the same program gives as JavaScript.
//
//   node scripts/test-random-programs.mjs [programs] [seed]
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { compileFile, instantiateNode, loadNodeCompiler } from '../src/selfhost/node.js';

const PROGRAMS = Number(process.argv[2] ?? 1200);
let state = Number(process.argv[3] ?? 1) * 7919 + 1;
const random = n => {
  state = (state * 1103515245 + 12345) & 0x7fffffff;
  return (state >> 8) % n;
};
const one = list => list[random(list.length)];
let names = 0;
const fresh = prefix => prefix + names++;

// Each part of a program is { utu, js }. A scope lists the names in reach:
// { name, type: 'int' | 'array', set: whether it can be assigned }.
const part = (utu, js) => ({ utu, js });
const ints = scope => scope.filter(v => v.type === 'int');
const arrays = scope => scope.filter(v => v.type === 'array');
const withInt = (scope, ...added) => [...scope, ...added.map(name => ({ name, type: 'int' }))];

function int(scope, depth) {
  if (depth <= 0 || random(5) === 0) {
    const known = ints(scope);
    if (known.length && random(3)) { const { name } = one(known); return part(name, name); }
    const k = one([0, 1, 2, 3, 4, 5, 7, 8, 16, 31, 100, -1, -8, 65535]);
    return part(`(${k})`, `(${k})`);
  }
  const a = int(scope, depth - 1), b = int(scope, depth - 1);
  return one([
    () => part(`(${a.utu} + ${b.utu})`, `(${a.js} + ${b.js} | 0)`),
    () => part(`(${a.utu} - ${b.utu})`, `(${a.js} - ${b.js} | 0)`),
    () => part(`(${a.utu} * ${b.utu})`, `Math.imul(${a.js}, ${b.js})`),
    () => { const k = one([2, 4, 8, 16, 3]); return part(`(${k} * ${a.utu})`, `Math.imul(${k}, ${a.js})`); },
    () => { const k = one([2, 3, 4, 7, 8, 16]); return part(`(${a.utu} / ${k})`, `(${a.js} / ${k} | 0)`); },
    () => { const k = one([2, 3, 4, 7, 8, 16]); return part(`(${a.utu} % ${k})`, `(${a.js} % ${k} | 0)`); },
    () => { const op = one(['&', '|', '^']); return part(`(${a.utu} ${op} ${b.utu})`, `(${a.js} ${op} ${b.js})`); },
    () => { const op = one(['<<', '>>']), k = random(32); return part(`(${a.utu} ${op} ${k})`, `(${a.js} ${op} ${k})`); },
    () => { const c = bool(scope, depth - 1); return part(`(if ${c.utu} { ${a.utu} } else { ${b.utu} })`, `(${c.js} ? ${a.js} : ${b.js})`); },
    () => {
      const k = random(3), c = int(scope, depth - 1);
      return part(`(match (${c.utu}) & 3 { ${k} => ${a.utu}, ~> ${b.utu}, })`, `(((${c.js}) & 3) === ${k} ? ${a.js} : ${b.js})`);
    },
    () => {
      const known = arrays(scope);
      if (!known.length) return a;
      const { name } = one(known);
      return part(`${name}[(${a.utu}) & 3]`, `${name}[(${a.js}) & 3]`);
    },
    () => pipeline(scope, depth - 1),
  ])();
}

function bool(scope, depth) {
  if (depth > 0 && random(3) === 0) {
    const a = bool(scope, depth - 1), b = bool(scope, depth - 1);
    return one([
      () => part(`(${a.utu} and ${b.utu})`, `(${a.js} && ${b.js})`),
      () => part(`(${a.utu} or ${b.utu})`, `(${a.js} || ${b.js})`),
      () => part(`(not ${a.utu})`, `(!${a.js})`),
    ])();
  }
  const a = int(scope, depth - 1), b = int(scope, depth - 1), op = one(['<', '<=', '>', '>=', '==', '!=']);
  return part(`(${a.utu} ${op} ${b.utu})`, `(${a.js} ${op} ${b.js})`);
}

function pipeline(scope, depth) {
  const known = arrays(scope);
  let { utu, js } = known.length && random(3) ? (({ name }) => part(name, `[...${name}]`))(one(known))
    : (n => part(`(0 ..< ${n})`, `[...Array(${n}).keys()]`))(random(7));
  for (let k = random(3); k > 0; k--) {
    const x = fresh('x'), inner = withInt(scope, x), n = random(5);
    const value = int(inner, depth - 1), test = bool(inner, depth - 1);
    [utu, js] = one([
      [`${utu} map |${x}| { ${value.utu} }`, `${js}.map(${x} => ${value.js})`],
      [`${utu} filter |${x}| { ${test.utu} }`, `${js}.filter(${x} => ${test.js})`],
      [`${utu} take(${n})`, `${js}.slice(0, ${n})`],
      [`${utu} skip(${n})`, `${js}.slice(${n})`],
      [`${utu} take_while |${x}| { ${test.utu} }`, `takeWhile(${js}, ${x} => ${test.js})`],
      [`${utu} skip_while |${x}| { ${test.utu} }`, `skipWhile(${js}, ${x} => ${test.js})`],
    ]);
  }
  const x = fresh('x'), acc = fresh('acc'), test = bool(withInt(scope, x), depth - 1), step = int(withInt(scope, x, acc), depth - 1);
  return one([
    part(`(${utu} sum)`, `${js}.reduce((a, b) => a + b | 0, 0)`),
    part(`(${utu} count)`, `${js}.length`),
    part(`(${utu} fold (1) |${acc}, ${x}| { ${step.utu} })`, `${js}.reduce((${acc}, ${x}) => ${step.js}, 1)`),
    part(`(if (${utu} any |${x}| { ${test.utu} }) { 1 } else { 0 })`, `(${js}.some(${x} => ${test.js}) ? 1 : 0)`),
    part(`(${utu} first_where |${x}| { ${test.utu} } orelse -9)`, `(${js}.find(${x} => ${test.js}) ?? -9)`),
    part(`((${utu} sort(I32) |p, q| { p < q }) fold (1) |p, q| { p * 31 + q })`,
      `${js}.sort((p, q) => p - q).reduce((p, q) => Math.imul(p, 31) + q | 0, 1)`),
  ]);
}

/** Statements at `indent`; at 1, a function's body, which returns a mix of its names. */
function block(outer, depth, inLoop, indent) {
  const pad = '    '.repeat(indent), scope = [...outer], utu = [], js = [];
  const add = (a, b) => { utu.push(pad + a); js.push(b); };
  const nested = (added, loop) => block([...scope, ...added], depth - 1, loop, indent + 1);
  for (let k = 1 + random(4); k > 0; k--) {
    const settable = scope.filter(v => v.set), a = int(scope, 2), b = int(scope, 1), test = bool(scope, 1);
    one([
      () => {
        const v = fresh('v');
        add(`let ${v}: I32 = ${a.utu}`, `let ${v} = ${a.js};`);
        scope.push({ name: v, type: 'int', set: true });
      },
      () => {
        if (!settable.length) return;
        const { name } = one(settable), op = one(['+', '-', '^', '&', '|']);
        add(`${name} ${op}= ${a.utu}`, `${name} = ${name} ${op} (${a.js}) | 0;`);
      },
      () => {
        if (depth <= 0) return;
        const yes = nested([], inLoop), no = nested([], inLoop);
        add(`if ${test.utu} {\n${yes.utu}\n${pad}} else {\n${no.utu}\n${pad}}`, `if (${test.js}) { ${yes.js} } else { ${no.js} }`);
      },
      () => {
        if (depth <= 0) return;
        const i = fresh('i'), body = nested([{ name: i, type: 'int' }], true);
        add(`for (0 ..< ((${b.utu}) & 7)) |${i}| {\n${body.utu}\n${pad}}`,
          `for (let ${i} = 0, end = (${b.js}) & 7; ${i} < end; ${i}++) { ${body.js} }`);
      },
      () => {
        if (depth <= 0) return;
        const w = fresh('w'), n = 1 + random(6), body = nested([{ name: w, type: 'int' }], true);
        add(`let ${w} = 0\n${pad}while (${w} < ${n} and ${test.utu}) {\n${pad}    ${w} += 1\n${body.utu}\n${pad}}`,
          `let ${w} = 0; while (${w} < ${n} && ${test.js}) { ${w}++; ${body.js} }`);
      },
      () => {
        if (!inLoop) return;
        const leave = one(['break', 'continue']);
        add(`if ${test.utu} { ${leave} }`, `if (${test.js}) ${leave};`);
      },
      () => {
        const name = fresh('r'), items = [0, 1, 2, 3].map(() => int(scope, 1));
        add(`let ${name}: Array[I32] = [${items.map(x => x.utu).join(', ')}]`, `let ${name} = [${items.map(x => x.js).join(', ')}];`);
        scope.push({ name, type: 'array' });
      },
      () => {
        const known = arrays(scope);
        if (!known.length) return;
        const { name } = one(known);
        add(`${name}[(${b.utu}) & 3] = ${a.utu}`, `${name}[(${b.js}) & 3] = ${a.js};`);
      },
      () => {
        if (!settable.length) return;
        const { name } = one(settable), c = fresh('c'), x = fresh('x');
        add(`let ${c}: cl(I32) Void = cl(${x}) Void { ${name} += ${x} + ${b.utu} }\n${pad}${c}(3)\n${pad}${c}(${name})`,
          `{ const ${c} = ${x} => { ${name} = ${name} + (${x} + ${b.js} | 0) | 0; }; ${c}(3); ${c}(${name}); }`);
      },
      () => {
        const c = fresh('c'), x = fresh('x'), v = fresh('v'), body = int(withInt(scope, x), 2);
        add(`let ${c}: cl(I32) I32 = cl(${x}) I32 { return ${body.utu} }\n${pad}let ${v}: I32 = ${c}(${b.utu})`,
          `const ${c} = ${x} => ${body.js}; let ${v} = ${c}(${b.js});`);
        scope.push({ name: v, type: 'int', set: true });
      },
    ])();
  }
  if (indent === 1) {
    const all = ints(scope).map(v => v.name);
    add(`return ${all.map((name, i) => `${name} * ${2 * i + 1}`).join(' + ')}`,
      `return ${all.map((name, i) => `Math.imul(${name}, ${2 * i + 1})`).join(' + ')} | 0;`);
  }
  return part(utu.join('\n'), js.join('\n'));
}

const HELPERS = `
const takeWhile = (list, test) => { const end = list.findIndex(x => !test(x)); return end < 0 ? list : list.slice(0, end); };
const skipWhile = (list, test) => { const start = list.findIndex(x => !test(x)); return start < 0 ? [] : list.slice(start); };`;
const INPUTS = [[0, 0], [3, -7], [123456, 99], [-1, 2147483647]];

const compiler = await loadNodeCompiler();
const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'utu-random-'));
const file = path.join(dir, 'program.utu');
try {
  for (let i = 0; i < PROGRAMS; i++) {
    names = 0;
    const body = block([{ name: 'a', type: 'int' }, { name: 'b', type: 'int' }], 3, false, 1);
    const text = `lib { fn go(a: I32, b: I32) I32 => run(a, b) }\nfn run(a: I32, b: I32) I32 {\n${body.utu}\n}\n`;
    const reference = new Function(`${HELPERS}\nreturn (a, b) => {\n${body.js}\n};`)();
    const expected = INPUTS.map(([a, b]) => reference(a, b));
    await fs.writeFile(file, text);
    for (const mode of ['debug', 'small', 'fast']) {
      const { wasm, spec, diagnostics } = await compileFile(compiler, file, { mode });
      assert.ok(wasm, `${mode}: ${diagnostics[0]?.message}\n${text}`);
      const { exports } = await instantiateNode(wasm, spec).catch(error => assert.fail(`${mode}: ${error.message}\n${text}`));
      assert.deepEqual(INPUTS.map(([a, b]) => exports.go(a, b)), expected, `${mode}\n${text}`);
    }
  }
} finally {
  await fs.rm(dir, { recursive: true, force: true });
}
console.log(`random programs: ${PROGRAMS}, each as in JavaScript at every level`);
