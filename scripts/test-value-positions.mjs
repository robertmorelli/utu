// Every type of value in every place a value can be (a field, an array, a
// closure's parameter, a generic's argument, …), at each optimization level:
// the program builds and prints the value, or is refused as listed (REFUSED).
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { compileFile, instantiateNode, loadNodeCompiler } from '../src/selfhost/node.js';

/** A type, a value V of it, another Z, `@` of the type as text, and what V is then. */
const TYPES = [
  ['I32', '7', 'I32(0)', '`${@}`', '7'],
  ['U32', 'U32(4000000000)', 'U32(0)', '`${@}`', '4000000000'],
  ['I64', 'I64(-9007199254740993)', 'I64(0)', '`${@}`', '-9007199254740993'],
  ['U64', 'U64(18446744073709551615)', 'U64(0)', '`${@}`', '18446744073709551615'],
  ['F64', 'F64(1.5)', 'F64(0.0)', '`${@}`', '1.5'],
  ['F32', 'F32(0.5)', 'F32(0.0)', '`${@}`', '0.5'],
  ['Bool', 'true', 'false', '`${@}`', 'true'],
  ['Str', '"s"', '""', '@', 's'],
  ['?I32', 'oi(7)', 'oi(0)', '`${@ orelse -1}`', '7'],
  ['?Str', 'os("s")', 'os("")', '(@ orelse "n")', 's'],
  ['?F64', 'of(1.5)', 'of(0.0)', '`${@ orelse 0.0}`', '1.5'],
  ['?I64', 'ol(5)', 'ol(0)', '`${@ orelse 0}`', '5'],
  ['?Bool', 'ob(true)', 'ob(false)', '`${@ orelse false}`', 'true'],
  ['P', 'P { x: 3 }', 'P { x: 0 }', '`${@.x}`', '3'],
  ['?P', 'op(3)', 'op(0)', '`${@?.x orelse 0}`', '3'],
  ['K', 'K.b', 'K.a', 'K.name(@)', 'b'],
  ['E', 'mkE(4)', 'mkE(0)', 'showE(@)', '4'],
  ['Array[I32]', '[1, 2]', '[0]', '`${@.len()}`', '2'],
  ['Array[?I32]', 'ai()', 'ai()', '`${@.len()}`', '2'],
  ['cl(I32) I32', 'mkc()', 'mkc()', '`${callc(@)}`', '8'],
  ['fun(I32) I32', 'inc', 'inc', '`${callf(@)}`', '8'],
  ['Result[I32, Str]', 'Result[I32, Str].ok(6)', 'Result[I32, Str].ok(0)', '`${@.value()}`', '6'],
  ['Array[Array[Str]]', '[["q"]]', '[[""]]', '@[0][0]', 'q'],
  ['Box[I32]', 'Box[I32].new(9)', 'Box[I32].new(0)', '`${@.v}`', '9'],
  ['Sh', 'mkS(2)', 'mkS(0)', '`${@.area()}`', '2'],
];

const PRELUDE = `using console from std:console
using StrMap from std:StrMap
using Buffer from std:Buffer
using List from std:List
struct P:
    | x: I32
enum(U8) K:
    | a
    | b
enum E:
    | C { n: I32 }
    | D
proto Sh:
    | area() I32
struct Q[Sh]:
    | s: I32
fn Sh[Q].area |q| () I32 => q.s
mod Box[T] {
    struct &:
        | v: T
    fn new(v: T) & => & { v: v }
    fn &.get |b| () T => b.v
    fn &.with |b| (f: cl(T) $R) R => f(b.v)
}
fn oi(n: I32) ?I32 => n
fn os(n: Str) ?Str => n
fn of(n: F64) ?F64 => n
fn ol(n: I64) ?I64 => n
fn ob(n: Bool) ?Bool => n
fn op(n: I32) ?P => P { x: n }
fn mkE(n: I32) E => C { n: n }
fn showE(e: E) Str => alt e { C |c| => c.n.str(), ~> "d", }
fn ai() Array[?I32] => [1, null]
fn mkc() cl(I32) I32 => cl(x: I32) I32 { return x + 1 }
fn inc(x: I32) I32 => x + 1
fn callc(f: cl(I32) I32) I32 => f(7)
fn callf(f: fun(I32) I32) I32 => f(7)
fn mkS(n: I32) Sh => Q { s: n }
fn gid(x: $T) T => x
fn gpick(c: Bool, x: $T, y: T) T => if c { x } else { y }
fn garr(x: $T) Array[T] => [x, x]
fn app(x: $A, f: cl(A) $B) B => f(x)
fn show(x: TT) Str => SH(x)
`;

/** Declarations, a body, and its result as text (`show(r)` when not given). TT is the type. */
const PLACES = {
  field: ['struct W:\n    | a: I32\n    | w: TT', 'let w = W { a: 1, w: V }; w.w = V; let r = w.w'],
  arr: ['', 'let a: Array[TT] = [V, V]; a[0] = a[1]; let r = a[0]'],
  newarr: ['', 'let a = Array[TT].new(3, V); let r = a[2]'],
  enumf: ['enum EE:\n    | A1 { w: TT }\n    | A2', 'let e: EE = A1 { w: V }; let r = alt e { A1 |a| => a.w, ~> V, }'],
  clparam: ['', 'let f = cl(x: TT) Str { return show(x) }; let r0 = f(V)', 'r0'],
  clres: ['', 'let f = cl() TT { return V }; let r = f()'],
  pmres: ['', 'let f = pm() TT { return V }; let r = f()'],
  capture: ['', 'let c = V; let f = cl() Void { c = V }; f(); let r = c'],
  store: ['struct W:\n    | f: cl(TT) TT', 'let w = W { f: cl(x: TT) TT { return x } }; let r = (w.f)(V)'],
  decay: ['fn same(x: TT) TT => x', 'let f: cl(TT) TT = same; let r = f(V)'],
  funv: ['fn same(x: TT) TT => x\nfn ap(f: fun(TT) TT, x: TT) TT => f(x)', 'let r = ap(same, V)'],
  gen: ['', 'let r = gid(V)'],
  pick: ['', 'let r = gpick(true, V, V)'],
  garr: ['', 'let r = garr(V)[1]'],
  app: ['', 'let r = app(V, cl(x: TT) TT { return x })'],
  appi: ['', 'let r = app(1, cl(n) { return gid(V) })'],
  box: ['', 'let b = Box[TT].new(V); let r = b.get()'],
  boxw: ['', 'let b = Box[TT].new(V); let r0 = b.with(cl(x) { return show(x) })', 'r0'],
  result: ['fn rr() Result[TT, Str] => Result[TT, Str].ok(V)\nfn tr() Result[TT, Str] { let x = try rr(); return Result[TT, Str].ok(x) }', 'let r = tr().value()'],
  err: ['fn rr() Result[I32, TT] => Result[I32, TT].err(V)', 'let r = rr().error()'],
  vor: ['fn rr() Result[TT, Str] => Result[TT, Str].err("")', 'let r = rr().value_or(V)'],
  strmap: ['', 'let m = StrMap[TT].new(); m.set("k", V); let r = m.get("k", Z)'],
  buf: ['', 'let b = Buffer[TT].new(); for (0 ..< 9) |i| b.push(V); let r = b.finish()[8]'],
  pop: ['', 'let b = Buffer[TT].new(); b.push(V); let r = b.pop()'],
  list: ['', 'let r = List[TT].append([V], V)[1]'],
  map: ['', 'let r = ([1, 2] map |x| { V } collect)[1]'],
  filt: ['', 'let a: Array[TT] = [V, V]; let r = (a filter |x| { show(x) != "zz" } collect)[1]'],
  fold: ['', 'let r = [1, 2] fold (Z) |acc, x| { V }'],
  sort: ['', 'let a: Array[TT] = [V, V]; let r = (a sort |x, y| { false })[0]'],
  fm: ['', 'let r = ([1] flat_map |x| { [V, V] } collect)[1]'],
  zip: ['', 'let a: Array[TT] = [V]; let r = (a zip([1]) |x, y| { x } collect)[0]'],
  chain: ['', 'let a: Array[TT] = [V]; let r = (a chain(a) collect)[1]'],
  fw: ['', 'let a: Array[TT] = [V]; let r = a first_where |x| { true } orelse fatal'],
  scan: ['', 'let r = ([1, 2] scan (Z) |acc, x| { V } collect)[1]'],
  gn: ['gn gg(n: I32) TT { for (0 ..< n) |i| { yield V } }', 'let r = Z; for (gg(2)) |x| { r = x }'],
  glob: ['let gl: TT = V', 'gl = V; let r = gl'],
  ife: ['', 'let r = if inc(1) == 2 { V } else { Z }'],
  mat: ['', 'let r = match inc(1) { 2 => V, ~> Z, }'],
  blk: ['fn two(c: Bool) TT { defer console.log("d"); if c { return V }; return Z }', 'let r = two(true)'],
  cat: ['', 'let r = Z; try { r = V } catch |e| { r = Z }'],
  prom: ['let mkp: fun(TT) Promise[TT] = @es/\\ v => Promise.resolve(v) \\/', 'let r = await mkp(V)'],
  es: ['let ident: fun(TT) TT = @es/\\ v => v \\/', 'let r = ident(V)'],
  escl: ['let callit: fun(cl(TT) TT, TT) TT = @es/\\ (f, v) => f(v) \\/', 'let r = callit(cl(x: TT) TT { return x }, V)'],
  null: ['', 'let n: ?TT = V; let r = n orelse Z'],
  nullp: ['', 'let n: ?TT = V; let r = promote n { |v| => v, ~> Z, }'],
  json: ['struct W:\n    | w: TT', 'let w = W { w: V }; let t = @json/\\ encode W w \\/; let r = (@json/\\ decode W t \\/ orelse fatal).w'],
  cache: ['#cache\nfn cc(x: TT) TT => x', 'let r0 = show(cc(V)) + show(cc(V)); r0 = r0.slice(0, r0.len() / 2)', 'r0'],
  cacher: ['#cache\nfn cc(x: I32) TT => V', 'let r0 = cc(1); let r = cc(1)'],
  proto: ['proto Pr:\n    | m(TT) TT\nstruct Im[Pr]:\n    | z: I32\nfn Pr[Im].m |s| (x: TT) TT => x', 'let a: Array[Pr] = [Im { z: 1 }]; let r = a[0].m(V)'],
  get: ['proto Pr:\n    | get m : TT\nstruct Im[Pr]:\n    | m: TT', 'let a: Array[Pr] = [Im { m: V }]; let r = a[0].m'],
  loopb: ['', 'let r = Z; for ([V, V], 0 ..< 5) |x, i| { r = x }'],
  orr: ['fn mm(x: ?TT) TT => x orelse V', 'let r = mm(null)'],
};

/** The types a place refuses, with the message. */
const REFUSED = [
  [/^(field|arr|enumf|garr|strmap|buf|pop|list|filt|sort|zip|chain|fw|get)$/, /^fun/, 'cannot be stored; use cl'],
  [/^fw$/, /^\?/, 'cannot be nullable'],
  [/^(prom|es|escl)$/, /^fun/, 'gets a JS function: that is a cl'],
  [/^json$/, /^(U64|cl|fun|Result|Box|Sh)/, '@json cannot use'],
  [/^cache$/, /^(cl|fun|Sh)/, 'cannot be a cache key'],
  [/^cacher$/, /^(cl|fun|Sh)/, 'cannot be cached'],
  [/^loopb$/, /^fun/, 'r is fun(I32) I32, got cl(I32) I32'],
];

function program(type, place) {
  const [name, v, z, shown] = type;
  const [top, body, result = 'show(r)'] = place;
  const nullable = /^(cl|fun)/.test(name) ? `?(${name})` : `?${name}`;
  const fill = text => text.replaceAll('SH(x)', () => shown.replaceAll('@', 'x')).replaceAll('?TT', () => nullable).replaceAll('TT', () => name)
    .replace(/\bV\b/g, () => v).replace(/\bZ\b/g, () => z);
  return `${fill(PRELUDE)}${fill(top)}\nmain {\n    ${fill(body).split('; ').join('\n    ')}\n    console.log(${result})\n}\n`;
}

const utu = await loadNodeCompiler();
const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'utu-positions-'));
let ran = 0, refused = 0;
const log = console.log;
try {
  for (const [at, place] of Object.entries(PLACES)) {
    for (const type of TYPES) {
      const name = type[0];
      // (A `?` of a `?T` is that `?T`.)
      if (name.startsWith('?') && /\?TT/.test(place[0] + place[1])) continue;
      const why = REFUSED.find(([places, types]) => places.test(at) && types.test(name))?.[2];
      const file = path.join(dir, 'program.utu');
      const source = program(type, place);
      await fs.writeFile(file, source);
      for (const mode of ['debug', 'small', 'fast']) {
        const what = `${at} of ${name}, -O ${mode}\n${source}`;
        let built;
        try { built = await compileFile(utu, file, { mode }); } catch (error) { throw new Error(`the compiler crashed: ${what}`, { cause: error }); }
        const errors = built.diagnostics.filter(d => d.severity !== 'warning').map(d => d.message);
        if (why) {
          assert.ok(!built.wasm && errors[0]?.includes(why), `${errors[0] ?? 'built'}: ${what}`);
          refused++;
          continue;
        }
        assert.ok(built.wasm, `${errors[0]}: ${what}`);
        const lines = [];
        try {
          const { exports } = await instantiateNode(built.wasm, built.spec);
          console.log = (...parts) => lines.push(parts.join(' '));
          await exports.main();
        } catch (error) {
          throw new Error(`${error.message}: ${what}`, { cause: error });
        } finally {
          console.log = log;
        }
        assert.equal(lines.at(-1), type[4], what);
        ran++;
      }
    }
  }
} finally {
  console.log = log;
  await fs.rm(dir, { recursive: true, force: true });
}
console.log(`value positions: ${ran} programs print their value, ${refused} are refused`);
