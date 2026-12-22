// The utu CLI (on the self-hosted compiler): check, run, test, bench, build, and
// build-exe when bun is installed.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const cli = path.resolve('cli/utu.mjs');
const dir = await fs.mkdtemp(path.resolve('.tmp-utu-cli-'));
const utu = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', cwd: dir });
const write = (name, text) => fs.writeFile(path.join(dir, name), text);
// What main prints while `run` runs.
const printed = async run => {
  const lines = [];
  const log = console.log;
  console.log = (...args) => lines.push(args.join(' '));
  try { await run(); } finally { console.log = log; }
  return lines.join('\n');
};

try {
  await write('good.utu', `let twice: fun(I32) I32 = @es/\\ (n) => n * 2 \\/;
fn add(a: I32, b: I32) I32 { return a + b; }
main { console.log(twice(add(1, 2))); }
test "adds" { assert add(1, 2) == 3; }
test "fails" { assert add(1, 2) == 4; }
using console from std:console
`);
  await write('bad.utu', `fn add(a: I32, b: I32) I32 { return a + b; }
main {
    let x: I32 = add(1, "two");
    console.log(x + missing);
}
using console from std:console
`);

  let r = utu('check', 'good.utu');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), 'ok');

  // Each problem where it is, in source order: the problem, its kind and
  // place, and about five lines of the code, the mistake marked (a rule
  // under it, without color).
  r = utu('check', 'bad.utu');
  assert.equal(r.status, 1);
  assert.equal(r.stderr.trim(), `ERROR  add takes I32, got Str
        type-mismatch · bad.utu:3:25

 1 │ fn add(a: I32, b: I32) I32 { return a + b; }
   │                ──────
   │                ╰─ I32
 2 │ main {
 3 │     let x: I32 = add(1, "two");
   │                         ━━━━━
   │                         ╰─ Str
 4 │     console.log(x + missing);
 5 │ }

 ERROR  Unknown variable missing
        unknown-variable · bad.utu:4:21

 2 │ main {
 3 │     let x: I32 = add(1, "two");
 4 │     console.log(x + missing);
   │                     ━━━━━━━
   │                     ╰─ not defined
 5 │ }
 6 │ using console from std:console`);
  // On a terminal, colored as the compiler reads it: \`add\` a function, \`I32\` a type, the string a string.
  const colored = spawnSync(process.execPath, [cli, 'check', 'bad.utu'], { cwd: dir, encoding: 'utf8', env: { ...process.env, NO_COLOR: '', FORCE_COLOR: '1', COLORTERM: 'truecolor', UTU_THEME: 'dark' } }).stderr;
  assert.match(colored, /\x1b\[38;2;130;170;255madd/);
  assert.match(colored, /\x1b\[38;2;125;207;255mI32/);
  assert.match(colored, /\x1b\[38;2;158;206;106m"two"/);
  // Without 24-bit color, the nearest of the 256.
  const fewer = spawnSync(process.execPath, [cli, 'check', 'bad.utu'], { cwd: dir, encoding: 'utf8', env: { ...process.env, NO_COLOR: '', FORCE_COLOR: '1', COLORTERM: '', TERM_PROGRAM: '', UTU_THEME: 'dark' } }).stderr;
  assert.match(fewer, /\x1b\[38;5;\d+madd/);
  // NO_COLOR wins; FORCE_COLOR=0 is no.
  for (const env of [{ NO_COLOR: '1', FORCE_COLOR: '1' }, { NO_COLOR: '', FORCE_COLOR: '0' }]) {
    const plain = spawnSync(process.execPath, [cli, 'check', 'bad.utu'], { cwd: dir, encoding: 'utf8', env: { ...process.env, ...env } }).stderr;
    assert.ok(!plain.includes('\x1b['), JSON.stringify(env));
  }
  // The mark is under the code, past wide characters.
  await fs.writeFile(path.join(dir, 'wide.utu'), 'main {\n    let s: Str = "漢字"; console.log(nope);\n}\nusing console from std:console\n');
  assert.match(utu('check', 'wide.utu').stderr, /^ {3}│ {38}━{4}$/m);
  // A file that ends early says so, and which brace is left open.
  await fs.writeFile(path.join(dir, 'short.utu'), 'main {\n');
  assert.match(utu('check', 'short.utu').stderr, /Unclosed \{[^]*╰─ never closed/);

  r = utu('run', 'good.utu');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), '6');

  r = utu('test', 'good.utu');
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^pass adds /m);
  assert.match(r.stdout, /^FAIL fails: /m);
  assert.match(r.stdout, /1 passed, 1 failed/);

  // utu bench: a row per bench, its median time per iteration and how many
  // runs of how many iterations; a bench that traps is a FAIL row.
  await write('benches.utu', `fn add(a: I32, b: I32) I32 { return a + b; }
bench "adding" {
    let total = 0;
    measure { total = add(total, 1); }
}
bench "trapping" {
    measure { assert false; }
}
`);
  r = utu('bench', 'benches.utu');
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stdout, /^bench +median +iterations$/m);
  assert.match(r.stdout, /^adding +[0-9.]+ (ns|µs|ms|s) +11 × \d+$/m);
  assert.match(r.stdout, /^trapping +FAIL: /m);
  r = utu('bench', 'good.utu');
  assert.equal(r.stdout.trim(), 'No benches');

  // A mod's tests and benches run, named by the mod (they were dropped).
  await write('mods.utu', `mod geo {
    fn two() I32 { return 2; }
    test "two" { assert two() == 3; }
    bench "two" { let s = 0; measure { s += two(); } }
}
test "top" { assert true; }
`);
  r = utu('test', 'mods.utu');
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^FAIL geo: two: /m);
  assert.match(r.stdout, /1 passed, 1 failed/);
  assert.match(utu('bench', 'mods.utu').stdout, /^geo: two +[0-9.]+ /m);

  // A test that waits on nothing fails, and the rest run; one that leaves
  // an interval ends the run all the same; what a callback throws after
  // the tests is a failure after them; the summary is always there.
  await write('waits.utu', `let never: fun() Promise[I32] = @es/\\ () => new Promise(() => {}) \\/;
let tick: fun() Void = @es/\\ () => { setInterval(() => {}, 1000); } \\/;
let later: fun() Void = @es/\\ () => { setTimeout(() => { throw new Error("boom"); }, 5); } \\/;
test "first" { assert true; }
test "hangs" { let a = await never(); assert a == 1; }
test "ticks" { tick(); assert true; }
test "last" { later(); assert true; }
`);
  r = spawnSync(process.execPath, [cli, 'test', 'waits.utu'], { encoding: 'utf8', cwd: dir, timeout: 30000 });
  assert.equal(r.status, 1, r.stderr);
  // The 5 ms timer lands after the last test, or (on a loaded machine) during it.
  const waits = r.stdout.replace(/ \([0-9.]+ ms\)/g, '');
  const late = `pass last
FAIL after tests: boom
3 passed, 1 failed, 1 uncaught error
`, during = `FAIL last: boom
2 passed, 2 failed
`;
  assert.ok([late, during].some(end => waits === `pass first
FAIL hangs: Never settled: nothing left to wait for
pass ticks
` + end), waits);
  assert.equal(r.stderr, '');

  // A callback a test scheduled for now fails that test, not the next.
  await write('soon.utu', `let soon: fun() Void = @es/\\ () => { setTimeout(() => { throw new Error("soon"); }, 0); } \\/;
let wait: fun() Promise[I32] = @es/\\ () => new Promise(r => setTimeout(() => r(1), 20)) \\/;
test "schedules" { soon(); }
test "waits" { let x = await wait(); assert x == 1; }
`);
  // Benches as tests: one that waits on nothing fails (the rows before it
  // print); a callback's error fails its bench, once however often setup ran.
  await write('benchwaits.utu', `let never: fun() Promise[I32] = @es/\\ () => new Promise(() => {}) \\/;
let later: fun() Void = @es/\\ () => { setTimeout(() => { throw new Error("late"); }, 0); } \\/;
bench "ok first" { let s = 0; measure { s = s + 1; } }
bench "never later" { let s = 0; let x = await never(); measure { s = s + x; } }
bench "throws later" { let s = 0; later(); measure { s = s + 1; } }
bench "ok last" { let s = 0; measure { s = s + 1; } }
`);
  const hasBun = spawnSync('bun', ['--version']).status === 0;
  for (const runtime of [process.execPath, ...(hasBun ? ['bun'] : [])]) {
    r = spawnSync(runtime, [cli, 'test', 'soon.utu'], { encoding: 'utf8', cwd: dir, timeout: 30000, env: { ...process.env, UTU_NO_NODE: '1' } });
    assert.equal(r.stdout.replace(/ \([0-9.]+ ms\)/g, ''), 'FAIL schedules: soon\npass waits\n1 passed, 1 failed\n', runtime);
    r = spawnSync(runtime, [cli, 'bench', 'benchwaits.utu'], { encoding: 'utf8', cwd: dir, timeout: 30000 });
    assert.equal(r.status, 1, `${runtime}: ${r.stderr}`);
    const rows = r.stdout.split('\n').slice(1, -1).map(row => row.replace(/ {2,}/g, '  ').trim());
    assert.equal(rows.length, 4, `${runtime}: ${r.stdout}`);
    assert.match(rows[0], /^ok first  [0-9.]+ (ns|µs|ms|s) /, runtime);
    assert.equal(rows[1], 'never later  FAIL: Never settled: nothing left to wait for', runtime);
    assert.match(rows[2], /^throws later  FAIL: late( \([0-9]+ times\))?$/, runtime);
    assert.match(rows[3], /^ok last  [0-9.]+ (ns|µs|ms|s) /, runtime);
  }

  // A thrown value with no text (no prototype, a throwing toString) fails its test, and the rest run;
  // a callback 300 ms after the last test is still a failure after them; a stray error thrown
  // thousands of times is one line, and past 20 distinct ones the rest are a count.
  await write('strange.utu', `let rej: fun(I32) Void = @es/\\ (k) => { Promise.reject(k ? {toString() { throw new Error("ts"); }} : Object.create(null)); } \\/;
let thr: fun() Void = @es/\\ () => { throw {toString() { throw new Error("ts"); }}; } \\/;
let many: fun() Void = @es/\\ () => {
    for (let i = 0; i < 3000; i++) setTimeout(() => { throw new Error("same"); }, 0);
    for (let i = 0; i < 25; i++) setTimeout(() => { throw new Error("e" + i); }, 0);
} \\/;
let later: fun() Void = @es/\\ () => { setTimeout(() => { throw new Error("late"); }, 300); } \\/;
test "no prototype" { rej(0); }
test "throwing toString" { rej(1); }
test "throws it" { thr(); }
test "many" { many(); }
test "last" { later(); }
bench "many" { many(); measure { } }
`);
  for (const runtime of [process.execPath, ...(hasBun ? ['bun'] : [])]) {
    r = spawnSync(runtime, [cli, 'test', 'strange.utu'], { encoding: 'utf8', cwd: dir, timeout: 30000, env: { ...process.env, UTU_NO_NODE: '1' } });
    assert.equal(r.status, 1, `${runtime}: ${r.stderr}`);
    assert.equal(r.stderr, '', runtime);
    assert.equal(r.stdout.replace(/ \([0-9.]+ ms\)/g, ''), `FAIL no prototype: [object Object]
FAIL throwing toString: [object Object]
FAIL throws it: [object Object]
FAIL many: same (3000 times)
${Array.from({ length: 19 }, (_, i) => `FAIL many: e${i}\n`).join('')}FAIL many: and 6 more
pass last
FAIL after tests: late
1 passed, 4 failed, 3025 uncaught errors
`, runtime);
    r = spawnSync(runtime, [cli, 'bench', 'strange.utu'], { encoding: 'utf8', cwd: dir, timeout: 60000 });
    assert.equal(r.status, 1, `${runtime}: ${r.stderr}`);
    const rows = r.stdout.split('\n').slice(1, -1).map(row => row.replace(/ {2,}/g, '  ').trim());
    assert.match(rows[0], /^many  FAIL: same \([0-9]+ times\)$/, runtime);
    assert.match(rows[19], /^many  FAIL: e18 \([0-9]+ times\)$/, runtime);
    assert.match(rows[20], /^many  FAIL: and [0-9]+ more$/, runtime);
    assert.equal(rows.length, 21, runtime);
  }

  // The build modes: small (the default) and fast keep the checks Wasm does
  // not make itself, so past a Buffer's length is a trap; the unsafe ones
  // leave them out, and it reaches the capacity beyond.
  await write('past.utu', `using Buffer from std:Buffer;
main { let b = Buffer[I32].new(); b.push(7); console.log(b[3]); }
using console from std:console
`);
  for (const mode of [[], ['-O', 'fast']]) {
    r = utu('run', 'past.utu', ...mode);
    assert.notEqual(r.status, 0);
    // The standard library's check, shown where the program used it.
    assert.match(r.stderr, /TRAP  Buffer index out of range\n {7}trap · past\.utu:2:58/);
    assert.match(r.stderr, /in main  past\.utu:2:58/);
  }
  for (const mode of ['smallUnsafe', 'fastUnsafe']) {
    r = utu('run', 'past.utu', '-O', mode);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout.trim(), '7');
  }
  // One mode at a time, by name.
  assert.match(utu('run', 'past.utu', '-O', 'fast', '-O', 'small').stderr, /Two build modes/);
  assert.match(utu('run', 'past.utu', '-O', 'fastUnsfe').stderr, /did you mean fastUnsafe/);
  assert.match(utu('run', 'past.utu', '-O3').stderr, /Unknown option -O3/);

  // A trap at its line, with the functions it was in, by a source map:
  // each kind of trap, in debug (exact), small and fast (best effort).
  const traps = {
    assert: ['fn boom(x: I32) I32 {\n    assert x > 5;\n    return x * 2;\n}\nmain { console.log(boom(10) + boom(1)); }\nusing console from std:console\n', 'Failed assert', '2:5', 'boom'],
    fatal: ['fn check(x: I32) I32 {\n    if x < 0 { fatal; };\n    return x;\n}\nmain { console.log(check(-1)); }\nusing console from std:console\n', 'Reached fatal', '2:16', 'check'],
    divide: ['fn div(a: I32, b: I32) I32 {\n    return a / b;\n}\nmain { console.log(div(7, 0)); }\nusing console from std:console\n', 'Integer division by zero', '2:12', 'div'],
    bounds: ['fn at(xs: Array[I32], i: I32) I32 {\n    return xs[i];\n}\nmain { console.log(at([1, 2, 3], 5)); }\nusing console from std:console\n', 'Index out of bounds', '2:12', 'at'],
    // A mem's or vec's index past its length (within its capacity), as an array's.
    mem_bounds: ['mem b: U8;\nfn put(i: I32) Void {\n    b[i] = 77;\n}\nmain { b.push(9); put(1); put(4); console.log(b.len()); }\nusing console from std:console\n', 'Index out of bounds', '3:5', 'put'],
    vec_bounds: ['vec b: I32;\nfn at(i: I32) I32 {\n    return b[i] + 1;\n}\nmain { b.reserve(8); b.push(9); console.log(at(0) + at(3)); }\nusing console from std:console\n', 'Index out of bounds', '3:12', 'at'],
    // `orelse fatal` is fatal's trap, not a null's.
    null: ['fn pick(x: ?Str) Str {\n    return x orelse fatal;\n}\nmain { console.log(pick(null)); }\nusing console from std:console\n', 'Reached fatal', '2:21', 'pick'],
    slice: ['fn cut(xs: Array[I32]) I32 {\n    return xs[2, 1].len();\n}\nmain { console.log(cut([1, 2, 3])); }\nusing console from std:console\n', 'Slice ends before it starts', '2:12', 'cut'],
    // In the slice helper every use shares: at this use, not the first.
    slice2: ['fn n(x: I32) I32 { return x; }\nfn ok(xs: Array[I32]) I32 { return xs[0, 1].len(); }\nfn cut(xs: Array[I32]) I32 {\n    return xs[2, n(1)].len();\n}\nmain { let xs = [1, 2, 3]; console.log(ok(xs) + cut(xs)); }\nusing console from std:console\n', 'Slice ends before it starts', '4:12', 'cut'],
    // (A safe build stops at Color(9), before the match could miss.)
    // A column counts characters, as check's do (an emoji is one, not two UTF-16 units).
    emoji: ['fn at(xs: Array[I32], i: I32) I32 {\n    let s = "😀😀"; return xs[i];\n}\nmain { console.log(at([1, 2, 3], 5)); }\nusing console from std:console\n', 'Index out of bounds', '2:26', 'at'],
    // A lone \r ends a line, as \n and \r\n do.
    cr: ['fn at(xs: Array[I32], i: I32) I32 {\r    return xs[i];\r}\rmain { console.log(at([1, 2, 3], 5)); }\r\nusing console from std:console\n', 'Index out of bounds', '2:12', 'at'],
    range: ['enum(U8) Color:\n    | Red\n    | Green\nfn name(c: Color) I32 {\n    return match c { Color.Red => 1, Color.Green => 2, };\n}\nmain { console.log(name(Color(9))); }\nusing console from std:console\n', 'Color: no variant has this value', '7:25', 'main'],
  };
  for (const [name, [source, title, at, fn]] of Object.entries(traps)) {
    await write(`${name}.utu`, source);
    for (const mode of ['debug', 'small', 'fast']) {
      r = utu('run', `${name}.utu`, '-O', mode);
      assert.equal(r.status, 1, `${name} ${mode}: ${r.stdout}`);
      assert.ok(r.stderr.startsWith(` TRAP  ${title}\n       trap · ${name}.utu:${at}\n`), `${name} ${mode}:\n${r.stderr}`);
      assert.match(r.stderr, /╰─ here/, `${name} ${mode}`);
      // The function, at its line: inlined into main in fast, a frame of its own else.
      assert.ok(r.stderr.includes(`in ${fn}  ${name}.utu:${at}`), `${name} ${mode}:\n${r.stderr}`);
      assert.match(r.stderr, /in main  \S+\.utu:\d+:\d+/, `${name} ${mode}`);
    }
  }
  assert.match(utu('run', 'assert.utu', '-O', 'fast').stderr, /in boom  assert\.utu:2:5  \(inlined into main\)/);
  // A trap in a global's initializer, as any other (it showed JavaScript's stack).
  await write('global.utu', 'fn n(x: I32) I32 { return x; }\nlet xs: Array[I32] = [1, 2];\nlet g: I32 = xs[n(5)];\nmain { console.log(g); }\ntest "g" { assert g == 1; }\nusing console from std:console\n');
  for (const command of ['run', 'test']) {
    r = utu(command, 'global.utu');
    assert.equal(r.status, 1, r.stdout);
    assert.ok(r.stderr.startsWith(' TRAP  Index out of bounds\n       trap · global.utu:3:14\n'), `${command}:\n${r.stderr}`);
  }
  // A callback's trap after main returned (a `.then`'s), placed as main's are.
  await write('later.utu', 'let delay: fun(I32) Promise[I32] = @es/\\ (v) => new Promise(r => setTimeout(() => r(v), 1)) \\/;\nmain {\n    delay(0).then(cl(v) { let n = 10 / v; });\n}\n');
  r = utu('run', 'later.utu');
  assert.equal(r.status, 1, r.stdout);
  assert.ok(r.stderr.startsWith(' TRAP  Integer division by zero\n       trap · later.utu:3:35\n'), r.stderr);
  // @json's place in the text counts characters, and a lone \r ends a line.
  await write('json.utu', 'struct P:\n    | s: Str\n    | x: I32\nmain {\n    console.log(@json/\\ error P "{\\"s\\": \\"😀\\",\\r\\"x\\": q}" \\/);\n}\nusing console from std:console\n');
  assert.match(utu('run', 'json.utu').stdout, /at line 2, column 6$/m);
  // An @es body that is not JavaScript: at its block, when checked.
  await write('es.utu', 'let f: fun(I32) I32 = @es/\\ (a) => a +* 1 \\/;\nmain { console.log(f(1)); }\nusing console from std:console\n');
  r = utu('check', 'es.utu');
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /^ ERROR  @es body is not JavaScript: .+\n {8}es-syntax · es\.utu:1:23\n/);
  // The unsafe modes keep no map: what, not where.
  r = utu('run', 'assert.utu', '-O', 'smallUnsafe');
  assert.match(r.stderr, /^ TRAP  fatal, failed assert, or failed check\n {7}trap · assert\.utu\n/);
  // A failed test says where.
  assert.match(utu('test', 'good.utu').stdout, /^FAIL fails: Failed assert: 3 == 4 {2}at good\.utu:5:16/m);

  // A failed comparison says both sides, at every level; what is none, or of structs, does not.
  await write('sides.utu', `enum(U8) Dir:
    | North
    | East
type Id = distinct I32
struct P:
    | x: I32
fn P:eq |a, b| Bool => a.x == b.x
fn two() I32 => 2
fn boom(xs: Array[I32]) I32 => xs[9]
test "i32" { assert two() == 3 }
test "literal left" { assert 3 <= two() }
test "f64" { assert 0.1 + 0.2 == 0.3 }
test "f32" { let x: F32 = 0.5
    assert (x > 1.0) }
test "u32" { let x: U32 = 4000000000
    assert x < 5 }
test "i64" { let x: I64 = 9007199254740993
    assert x != 9007199254740993 }
test "u64" { let x: U64 = 18446744073709551615
    assert x == 1 }
test "bool" { assert (two() == 2) == false }
test "str" { assert "a\\"b".trim() == "ab" }
test "long" { assert "x".repeat(200) + "left" == "x".repeat(200) + "right" }
test "enum" { assert Dir.North == Dir.East }
test "distinct" { assert Id(3) == Id(4) }
test "struct" { assert P { x: 1 } == P { x: 2 } }
test "bare" { assert not true }
test "and" { assert two() == 2 and two() == 3 }
test "null" { let s: ?Str = null
    assert s != null }
test "fatal" { fatal }
test "bounds" { assert boom([1]) == 2 }
test "closure" { let f = cl(x: I32) Void { assert x == 7 }
    f(8) }
test "once" { let n = 0
    let next = cl() I32 { n += 1
        return n }
    assert next() == 1
    assert next() == 1 }
test "ok" { assert two() == 2 }
`);
  const sides = [
    ['i32', ': 2 == 3'], ['literal left', ': 3 <= 2'], ['f64', ': 0.30000000000000004 == 0.3'], ['f32', ': 0.5 > 1'],
    ['u32', ': 4000000000 < 5'], ['i64', ': 9007199254740993 != 9007199254740993'], ['u64', ': 18446744073709551615 == 1'],
    ['bool', ': true == false'], ['str', ': "a\\"b" == "ab"'],
    ['long', `: …"${'x'.repeat(30)}left" == …"${'x'.repeat(30)}right"`],
    ['enum', ': North == East'], ['distinct', ': 3 == 4'], ['struct', ': `P { x: 1 } == P { x: 2 }` is false'], ['bare', ': `not true` is false'], ['and', ': 2 == 3, in `two() == 3`'], ['null', ': `s != null` is false'],
    ['fatal', null], ['bounds', null], ['closure', ': 8 == 7'], ['once', ': 2 == 1'],
  ];
  for (const mode of ['debug', 'small', 'fast']) {
    const lines = utu('test', 'sides.utu', '-O', mode).stdout.split('\n');
    for (const [i, [name, said]] of sides.entries()) {
      const what = said === null ? { fatal: 'Reached fatal', bounds: 'Index out of bounds' }[name] : `Failed assert${said}`;
      assert.ok(lines[i].startsWith(`FAIL ${name}: ${what}  at sides.utu:`), `${mode}: ${lines[i]}`);
    }
    assert.match(lines[sides.length], /^pass ok /);
  }
  // Of `assert a and b`, the half that failed.
  await write('halves.utu', `fn two() I32 => 2
fn yes(b: Bool) Bool => b
test "first" { assert two() == 3 and two() == 2 }
test "second" { assert two() == 2 and two() == 3 }
test "call" { assert two() == 2 and yes(false) }
test "three" { assert two() == 2 and (yes(true) and "a" == "b") and yes(false) }
test "or half" { assert yes(true) and (two() == 1 or two() == 3) }
test "not" { assert yes(true) and not yes(true) }
test "null" { let s: ?Str = null
    assert two() == 2 and s != null }
test "lines" { assert two() == 2
        and two() ==
          4 }
test "literal" { let n = 2
    assert n > 0 and 1 == 2 }
test "or" { assert two() == 1 or two() == 3 }
test "plain" { assert yes(false) }
test "named" { let on = false
    let s = "abc"
    assert yes(on) or s.starts_with("q") }
test "mixed" { assert (two() == 2 and two() > 5) or false }
test "many" { let n = two()
    assert n == 3 or n == 4 or n == 5 or n == 6 or n == 7 }
test "bare" { assert false }
test "inner" { let f = cl(x: I32) Bool { assert x == 1 and x == 1
        return false }
    assert f(1) and two() == 2 }
test "ok" { assert two() == 2 and yes(true) and two() != 3 }
`);
  for (const mode of ['debug', 'small', 'fast']) {
    const said = utu('test', 'halves.utu', '-O', mode).stdout.split('\n').map(line => line.replace(/ {2}(at|in) .*| \([0-9.]+ ms\)/g, ''));
    assert.deepEqual(said.slice(0, 17), [
      'FAIL first: Failed assert: 2 == 3, in `two() == 3`', 'FAIL second: Failed assert: 2 == 3, in `two() == 3`',
      'FAIL call: Failed assert: `yes(false)` is false', 'FAIL three: Failed assert: "a" == "b"',
      'FAIL or half: Failed assert: 2 == 1, in `two() == 1`; 2 == 3, in `two() == 3`', 'FAIL not: Failed assert: `not yes(true)` is false',
      'FAIL null: Failed assert: `s != null` is false', 'FAIL lines: Failed assert: 2 == 4, in `two() == 4`',
      'FAIL literal: Failed assert: 1 == 2', 'FAIL or: Failed assert: 2 == 1, in `two() == 1`; 2 == 3, in `two() == 3`', 'FAIL plain: Failed assert: `yes(false)` is false',
      'FAIL named: Failed assert: `yes(on)` is false, on = false; `s.starts_with("q")` is false, s = "abc"',
      'FAIL mixed: Failed assert: 2 > 5, in `two() > 5`',
      'FAIL many: Failed assert: 2 == 3, in `n == 3`; 2 == 4, in `n == 4`; 2 == 5, in `n == 5`; 2 == 6, in `n == 6`; and 1 more',
      'FAIL bare: Failed assert',
      'FAIL inner: Failed assert: `f(1)` is false', 'pass ok',
    ], mode);
  }
  // Two that fail at once: whose the values are is not known, so neither has any.
  await write('both.utu', `let tick: fun() Promise[I32] = @es/\\ () => Promise.resolve(1) \\/
fn late(n: I32) Void { let x = await tick(); assert x == n }
test "both" {
    let f: cl(I32) Void = late
    f(5)
    f(6)
}
`);
  r = utu('test', 'both.utu');
  assert.match(r.stdout, /^FAIL both: Failed assert/m);
  assert.doesNotMatch(r.stdout, /1 == [56] .*\n.*1 == [56] /);
  // Under Bun, tests run in Node, for the lines: but not a Bun program's, nor with no Node that can.
  if (hasBun) {
    const bun = (file, env = {}) => spawnSync('bun', [cli, 'test', file], { encoding: 'utf8', cwd: dir, timeout: 30000, env: { ...process.env, ...env } });
    const where = spawnSync('bun', ['-e', 'console.log(process.execPath)'], { encoding: 'utf8' }).stdout.trim();
    const able = typeof WebAssembly.promising === 'function';
    r = bun('good.utu');
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.stdout, able ? /^FAIL fails: Failed assert: 3 == 4 {2}at good\.utu:5:16$/m : /^FAIL fails: Failed assert: 3 == 4$/m);
    await write('usesbun.utu', 'let v: fun() Str = @es/\\ () => Bun.version \\/\ntest "bun" { assert v().len() > 0 }\n');
    r = bun('usesbun.utu');
    assert.match(r.stdout, /^pass bun .*\n1 passed, 0 failed\n$/, r.stderr);
    await write('dep.js', 'import { v } from "./dep2.js"; export const get = v;\n');
    await write('dep2.js', 'export const v = () => Bun.version;\n');
    await write('importsbun.utu', 'let v: fun() Str = @es/\\ (await import("./dep.js")).get \\/\ntest "bun" { assert v().len() > 0 }\n');
    r = bun('importsbun.utu');
    assert.match(r.stdout, /^pass bun .*\n1 passed, 0 failed\n$/, r.stdout + r.stderr);
    // `node` that is Bun (as `bun --bun` makes it), and none.
    await fs.mkdir(path.join(dir, 'fake'));
    await fs.symlink(where, path.join(dir, 'fake', 'node'));
    for (const PATH of [path.join(dir, 'fake'), path.join(dir, 'none')]) {
      r = spawnSync(where, [cli, 'test', 'good.utu'], { encoding: 'utf8', cwd: dir, env: { ...process.env, PATH } });
      assert.equal(r.status, 1, r.stderr);
      assert.match(r.stdout, /^FAIL fails: Failed assert: 3 == 4$/m, PATH);
      assert.match(r.stdout, /1 passed, 1 failed\nnote: no line/, PATH);
    }
  }
  // Which utu: its version, and its commit.
  assert.match(utu('--version').stdout, /^utu \d+\.\d+\.\d+( \([0-9a-f]{8,}(\+changes)?\))?\n$/);

  // build writes a source map in debug, and in small or fast when asked.
  r = utu('build', 'assert.utu', '-O', 'debug', '-o', 'mapped');
  assert.equal(r.status, 0, r.stderr);
  const map = JSON.parse(await fs.readFile(path.join(dir, 'mapped', 'assert.wasm.map'), 'utf8'));
  assert.equal(map.version, 3);
  assert.deepEqual(map.sources, ['../assert.utu', 'std:console', 'std:I32']);
  assert.match(map.mappings, /^[A-Za-z0-9+/,]+$/);
  const mapped = await fs.readFile(path.join(dir, 'mapped', 'assert.wasm'));
  const custom = WebAssembly.Module.customSections(new WebAssembly.Module(mapped), 'sourceMappingURL');
  assert.equal(new TextDecoder().decode(custom[0]).slice(1), 'assert.wasm.map');
  r = utu('build', 'assert.utu', '-o', 'plain');
  assert.equal(r.status, 0, r.stderr);
  await assert.rejects(fs.access(path.join(dir, 'plain', 'assert.wasm.map')));
  r = utu('build', 'assert.utu', '-O', 'fast', '--source-map', '-o', 'fastmap');
  assert.equal(r.status, 0, r.stderr);
  await fs.access(path.join(dir, 'fastmap', 'assert.wasm.map'));
  assert.match(utu('build', 'assert.utu', '-O', 'fastUnsafe', '--source-map').stderr, /No source map in fastUnsafe/);
  assert.match(utu('run', 'assert.utu', '--source-map').stderr, /--source-map is only for build/);

  // A program nested past the main thread's stack builds in a worker with a deeper one (Node).
  await write('deep.utu', `main { console.log(${'('.repeat(100000)}1${')'.repeat(100000)}); }
using console from std:console
`);
  r = utu('run', 'deep.utu');
  assert.equal(r.status, 0, r.stderr.slice(0, 300));
  assert.equal(r.stdout.trim(), '1');

  // Arguments after -- reach the program as process.argv.slice(2); -- is only run's.
  await write('args.utu', 'let count: fun() I32 = @es/\\ () => process.argv.length - 2 \\/;\nlet arg: fun(I32) Str = @es/\\ (i) => process.argv[i + 2] \\/;\nmain { console.log(`${count()} ${arg(1)}`); }\nusing console from std:console\n');
  r = utu('run', 'args.utu', '--', 'a', 'b c');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), '2 b c');
  assert.match(utu('build', 'args.utu', '--', 'a').stderr, /-- is only for running a file/);

  // console.log of an array prints its elements' str: nested, empty, of strings,
  // of U32; a trap is still main's.
  await write('arrays.utu', 'main { console.log([[1, 2, 3], [], [4]]); }\nusing console from std:console\n');
  await write('empty.utu', 'main { let e: Array[I32] = []; console.log(e); }\nusing console from std:console\n');
  await write('strs.utu', 'main { console.log(["a", "b\\"c", ""]); }\nusing console from std:console\n');
  await write('u32s.utu', 'main { console.log([4000000000, 0]); }\nusing console from std:console\n');
  await write('arraytrap.utu', 'fn at(xs: Array[I32], i: I32) I32 { return xs[i]; }\nmain { console.log([at([1], 3)]); }\nusing console from std:console\n');
  for (const mode of ['debug', 'small', 'fast', 'smallUnsafe', 'fastUnsafe']) {
    assert.equal(utu('run', 'arrays.utu', '-O', mode).stdout, '[[1, 2, 3], [], [4]]\n', mode);
    assert.equal(utu('run', 'empty.utu', '-O', mode).stdout, '[]\n', mode);
    assert.equal(utu('run', 'strs.utu', '-O', mode).stdout, '[a, b"c, ]\n', mode);
    assert.equal(utu('run', 'u32s.utu', '-O', mode).stdout, '[4000000000, 0]\n', mode);
  }
  for (const mode of ['debug', 'fast']) {
    r = utu('run', 'arraytrap.utu', '-O', mode);
    assert.ok(r.stderr.startsWith(' TRAP  Index out of bounds\n       trap · arraytrap.utu:1:44\n'), `${mode}:\n${r.stderr}`);
    assert.match(r.stderr, /in main  arraytrap\.utu:2:/, `${mode}:\n${r.stderr}`);
  }
  // A build has no readers.
  r = utu('build', 'arrays.utu', '-o', 'arrays');
  assert.equal(r.status, 0, r.stderr);
  const arrayExports = WebAssembly.Module.exports(new WebAssembly.Module(await fs.readFile(path.join(dir, 'arrays', 'arrays.wasm'))));
  assert.deepEqual(arrayExports.map(e => e.name).filter(n => n.startsWith('run:')), []);

  // A declaration file linked by tools/dts/cli.mjs (`using Api from "./bindings/Api.abi.json"`):
  // checked, run and built; its relative module is from the program's directory.
  await write('api.d.ts', 'export declare function twice(n: number): number;\n');
  await write('api.js', 'export function twice(n) { return n * 2; }\n');
  r = spawnSync(process.execPath, [path.resolve('tools/dts/cli.mjs'), '--input', 'api.d.ts', '--module', './api.js', '--prefix', 'Api', '--out', 'bindings'], { encoding: 'utf8', cwd: dir });
  assert.equal(r.status, 0, r.stderr);
  await write('abi.utu', 'using Api from "./bindings/Api.abi.json";\nmain { console.log(Api.twice(21.0)); }\nusing console from std:console\n');
  r = utu('check', 'abi.utu');
  assert.equal(r.status, 0, r.stderr);
  r = utu('run', 'abi.utu');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), '42');
  r = utu('build', 'abi.utu');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(await printed(() => import(pathToFileURL(path.join(dir, 'abi.mjs')).href).then(m => m.exports.main())), '42');

  // A site and an executable too, wherever their output goes (the glue is written there).
  await write('abi-page.utu', 'using Api from "./bindings/Api.abi.json"\nhtml { body { p { | Api.twice(21.0) } } }\n');
  r = utu('build', 'abi-page.utu', '-o', 'site/deep', '--no-prerender');
  assert.equal(r.status, 0, r.stderr);
  r = utu('build-exe', 'abi.utu', '-o', 'abi-exe');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(spawnSync(path.join(dir, 'abi-exe'), { encoding: 'utf8' }).stdout.trim(), '42');

  // A module and the least JavaScript that loads it.
  r = utu('build', 'good.utu', '-o', 'out');
  assert.equal(r.status, 0, r.stderr);
  const loaded = await import(pathToFileURL(path.join(dir, 'out', 'good.mjs')).href);
  assert.equal(await printed(() => loaded.exports.main()), '6');
  // Beside its source, the default.
  r = utu('build', 'good.utu');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(await printed(() => import(pathToFileURL(path.join(dir, 'good.mjs')).href).then(m => m.exports.main())), '6');

  // An npm package's browser build, which Node runs too (nanoid's Node build needs
  // Buffer, which a browser lacks); --target node, its Node build.
  await write('nano.utu', 'using Nano from "npm:nanoid";\nmain { console.log(Nano.nanoid(8).len()); }\nusing console from std:console\n');
  for (const [target, buffer] of [[[], false], [['--target', 'browser'], false], [['--target', 'node'], true]]) {
    const where = `nano-${target[1] ?? 'default'}`;
    r = utu('build', 'nano.utu', '-o', where, ...target);
    assert.equal(r.status, 0, r.stderr);
    assert.equal((await fs.readFile(path.join(dir, where, 'nano.mjs'), 'utf8')).includes('Buffer.'), buffer, where);
    assert.equal(await printed(() => import(pathToFileURL(path.join(dir, where, 'nano.mjs')).href).then(m => m.exports.main())), '8', where);
  }
  assert.match(utu('build', 'nano.utu', '--target', 'deno').stderr, /--target needs browser or node, got deno/);
  assert.match(utu('run', 'nano.utu', '--target', 'node').stderr, /--target is only for build/);

  // How utu was run: said, exit 2 (a program's problem is 1); names of Object.prototype are no command or mode.
  for (const [args, said] of [
    [['__proto__', 'good.utu'], /Unknown command __proto__/],
    [['constructor', 'good.utu'], /Unknown command constructor/],
    [['toString'], /Unknown command toString/],
    [['run', 'good.utu', '-O', 'constructor'], /Unknown build mode constructor/],
    [['build', 'good.utu', '-O', '__proto__'], /Unknown build mode __proto__/],
    [['build', 'good.utu', '--target', 'node', '--target', 'browser'], /Two targets: node, browser/],
    [['build', 'good.utu', '-o', 'a', '-o', 'b'], /Two outputs: a, b/],
    [['run', 'good.utu', 'more.utu'], /Extra argument more\.utu/],
    [['run', 'good.utu', '--bogus'], /Unknown option --bogus/],
    [['lsp', 'extra'], /Extra argument extra/],
    [['check'], /No file/],
  ]) {
    r = utu(...args);
    assert.equal(r.status, 2, `${args.join(' ')}: ${r.stderr}`);
    assert.match(r.stderr, said, args.join(' '));
    assert.doesNotMatch(r.stderr, /\n\s+at /, `${args.join(' ')}: no stack`);
  }
  // What follows -- is the program's, --source-map and --blame too.
  r = utu('run', 'args.utu', '-O', 'smallUnsafe', '--', '--source-map', '--blame');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), '2 --blame');
  // A file that cannot be read is a read error; a place that cannot be written, a write error, without esbuild's stack.
  if (process.getuid?.() !== 0) {
    await write('unread.utu', 'main { console.log(1); }\nusing console from std:console\n');
    await fs.chmod(path.join(dir, 'unread.utu'), 0o000);
    r = utu('check', 'unread.utu');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /cannot read unread\.utu: permission denied/);
    await fs.mkdir(path.join(dir, 'ro'));
    await fs.chmod(path.join(dir, 'ro'), 0o555);
    r = utu('build', 'good.utu', '-o', 'ro');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /cannot write ro\/good\.\w+: permission denied/);
    assert.doesNotMatch(r.stderr, /\n\s+at /);
    // build-exe does not replace a file that is not to be written.
    await write('roexe', 'keep');
    await fs.chmod(path.join(dir, 'roexe'), 0o444);
    r = utu('build-exe', 'good.utu', '-o', 'roexe');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /cannot write roexe: permission denied/);
    assert.equal(await fs.readFile(path.join(dir, 'roexe'), 'utf8'), 'keep');
  }
  // All of a build or none: NAME.mjs a directory, so no map, no module, and what was there stays.
  await fs.mkdir(path.join(dir, 'half', 'good.mjs'), { recursive: true });
  await write('half/good.wasm', 'old');
  r = utu('build', 'good.utu', '-O', 'debug', '-o', 'half');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /cannot write half\/good\.mjs: it is a directory/);
  assert.doesNotMatch(r.stderr, /\n\s+at /);
  assert.deepEqual((await fs.readdir(path.join(dir, 'half'))).sort(), ['good.mjs', 'good.wasm']);
  assert.equal(await fs.readFile(path.join(dir, 'half', 'good.wasm'), 'utf8'), 'old');
  // Without bun, build-exe says so.
  r = spawnSync(process.execPath, [cli, 'build-exe', 'good.utu', '-o', 'nobun'], { encoding: 'utf8', cwd: dir, env: { ...process.env, PATH: '/usr/bin:/bin' } });
  if (spawnSync('bun', ['--version'], { env: { PATH: '/usr/bin:/bin' } }).error) {
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.stderr, /bun was not found/);
  }

  // The views: source, declarations, syntax, WAT and graphs, from the self-hosted compiler.
  await write('views.utu', 'fn twice(x: I32) I32 { return x * 2; }\nmain { console.log(twice(3)); }\ntest "twice" { assert twice(2) == 4; }\nusing console from std:console\n');
  r = utu('display', 'views.utu');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^fn twice\(x: I32\) I32 \{ return x \* 2; \}$/m);
  r = utu('display:tests', 'views.utu');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^3 │ test "twice"/m);
  assert.doesNotMatch(r.stdout, /fn twice/);
  r = utu('display:tests', 'views.utu', '--noln');
  assert.match(r.stdout, /^test "twice"/m);
  r = utu('syntax', 'views.utu');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /\(source_file[^]*fn_decl/);
  r = utu('wat', 'views.utu');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^\(module/);
  assert.match(r.stdout, /\(export "main"/);
  r = utu('graph', 'views.utu', '-o', 'views.html');
  assert.equal(r.status, 0, r.stderr);
  assert.match(await fs.readFile(path.join(dir, 'views.html'), 'utf8'), /twice/);

  // The views: a mistake in the command is said, not thrown.
  await write('lost.utu', 'using nothere from "./nothere.utu";\nmain { console.log(1); }\nusing console from std:console\n');
  // A byte that is not UTF-8, in the file or in one it imports: the self-hosted compiler's error, at the byte.
  await fs.writeFile(path.join(dir, 'latin1.utu'), Buffer.concat([Buffer.from('main {\n    // caf'), Buffer.from([0xe9]), Buffer.from('\n    1;\n}\n')]));
  await write('uses-latin1.utu', 'using l from "./latin1.utu";\nmain { console.log(1); }\nusing console from std:console\n');
  // A module that does not exist: said, not a stack.
  await write('unknown-module.utu', 'using geometri |Point|;\nmain { console.log(1); }\nusing console from std:console\n');
  // A @comptime loop that never ends: stopped, as the self-hosted compiler stops it.
  await write('forever.utu', 'fn f() Array[I32] { while (true) { }; return [1]; }\nconst mem t: I32 = @comptime/\\ f() \\/;\nmain { console.log(t.len()); }\nusing console from std:console\n');
  // How it was run (2), or the program (1).
  for (const [args, said, status = 1] of [
    [['display'], /No file/, 2],
    [['display', 'nope.utu'], /No file nope\.utu/, 2],
    [['display', '.'], /\. is a directory/, 2],
    [['graph', 'good.utu', '-o'], /-o needs a file/, 2],
    // Options before the file; nothing extra.
    [['display', '-O', 'bogus', 'good.utu'], /Unknown option -O/, 2],
    [['display', 'good.utu', 'extra'], /Extra argument extra/, 2],
    [['graph', 'good.utu', '--noln'], /Unknown option --noln/, 2],
    [['graph', 'good.utu', '-o', 'a.html', '-o', 'b.html'], /Two outputs: a\.html, b\.html/, 2],
    [['display:modules', 'lost.utu'], /No file \.\/nothere\.utu/],
    [['display', 'latin1.utu'], /Not UTF-8[^]*latin1\.utu:2:11/],
    [['graph', 'latin1.utu', '-o', 'l.html'], /Not UTF-8[^]*latin1\.utu:2:11/],
    [['display:debug', 'uses-latin1.utu'], /Not UTF-8[^]*latin1\.utu:2:11/],
    [['display', 'unknown-module.utu'], /geometri/],
    [['display', 'forever.utu'], /ran too long/],
    [['graph', 'forever.utu', '-o', 'f.html'], /ran too long/],
  ]) {
    r = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', cwd: dir, timeout: 60000 });
    assert.equal(r.status, status, args.join(' '));
    assert.match(r.stderr, said, args.join(' '));
    assert.doesNotMatch(r.stderr, /\n\s+at /, `${args.join(' ')}: no stack`);
  }

  if (spawnSync('bun', ['--version']).status === 0) {
    r = utu('build-exe', 'good.utu', '-o', 'good');
    assert.equal(r.status, 0, r.stderr);
    // It runs main.
    const ran = spawnSync(path.join(dir, 'good'), { encoding: 'utf8' });
    assert.equal(ran.status, 0);
    assert.equal(ran.stdout.trim(), '6');
    // No main, no executable: it would do nothing.
    await write('lib.utu', 'lib {\n    fn inc(x: I32) I32 { return x + 1; }\n}\n');
    r = utu('build-exe', 'lib.utu', '-o', 'lib');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /No main in lib\.utu/);
    await assert.rejects(fs.access(path.join(dir, 'lib')));
  }
  // display:host: what a host type binds, in utu's types (a file's mistakes or not).
  {
    await write('host.utu', `using Browser from std:Browser
main { let c = Browser.document.createElement("canvas"); c.nope() }
`);
    let r = utu('display:host', 'host.utu', 'Browser.HTMLCanvasElement');
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^width: F64$/m);
    assert.match(r.stdout, /^getContext\(contextId: "2d", options\?: \?Browser\.CanvasRenderingContext2DSettings\) \?Browser\.CanvasRenderingContext2D$/m);
    assert.doesNotMatch(r.stdout + r.stderr, /nope/);
    r = utu('display:host', 'host.utu', 'Browser');
    assert.match(r.stdout, /^encodeURIComponent\(uriComponent: \?Browser\.\(Str \| F64 \| Bool\)\) Str$|^encodeURIComponent\(/m);
    r = utu('display:host', 'host.utu', 'Browser.Nope');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /No host type or module Browser\.Nope/);
    r = utu('display:host', 'host.utu');
    assert.equal(r.status, 2);
    assert.match(r.stderr, /No host type/);
  }
  // display:host-calls: each host call's place and JS glue, the boundary's cost model:
  // numbers and strings pass as they are; a Bool is converted, a nullable result
  // made null; a call in a loop's body is marked, one in its source is not.
  {
    await write('calls.utu', `using Browser from std:Browser

main {
    let c = Browser.document.createElement("canvas")
    promote c.getContext("2d") {
        |g| => {
            for (0 ..< c.width.i32()) |i| {
                g.fillRect(i.f64(), 0.0, 1.0, 1.0)
            }
        },
        ~> { },
    }
    c.hidden = true
    let s = Browser.encodeURIComponent("a b")
}
`);
    const r = utu('display:host-calls', 'calls.utu');
    assert.equal(r.status, 0, r.stderr);
    const lines = r.stdout.trim().split('\n').map(line => line.replace(/^.*calls\.utu:/, ''));
    assert.deepEqual(lines, [
      '4:13  () => globalThis["document"]',
      '4:13  (self,p0) => self["createElement"](p0)',
      '5:13  (self,p0) => (self["getContext"](p0)) ?? null',
      '7:24  (self) => self["width"]',
      '8:17  in a loop  (self,p0,p1,p2,p3) => self["fillRect"](p0,p1,p2,p3)',
      '13:5  (self,value) => { self["hidden"] = !!value; }',
      '14:13  (p0) => globalThis["encodeURIComponent"](p0)',
    ]);
  }
  console.log('utu cli: check, run, test, bench, build, build-exe, views and their mistakes pass');
} finally {
  await fs.rm(dir, { recursive: true, force: true });
}
