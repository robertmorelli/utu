// A scalar's `?` (`?I32`, `?F64`, `?Bool`, …): a value or null, in locals,
// fields, arrays, generics, closures and pipelines; a number, boolean or
// BigInt or null in JavaScript, at every edge; null or absent in JSON.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { compileFile, instantiateNode, loadNodeCompiler } from '../src/selfhost/node.js';

const SOURCE = String.raw`
using Promise from std:Promise

enum(U8) Dir:
    | North
    | East

enum(I32) Wide:
    | Far = 2000000000

type Id = distinct I32

struct P:
    | n: ?I32
    | f: ?F64
    | b: ?Bool
    | d: ?Dir

struct Row:
    | id: I32
    | rating: ?F64
    | seen: ?Bool
    | big: ?I64
    | dir: ?Dir

mod box[T] {
    fn pick(a: ?T, b: T) T => a orelse b
    fn some(a: T) ?T => a
}

let id: fun(?F64) ?F64 = @es/\ x => x \/
let kind: fun(?I32) Str = @es/\ x => x === null ? "null" : typeof x + x \/
let bool_kind: fun(?Bool) Str = @es/\ x => String(x) \/
let u32_kind: fun(?U32) Str = @es/\ x => String(x) \/
let u64_kind: fun(?U64) Str = @es/\ x => typeof x + x \/
let missing: fun() ?I32 = @es/\ () => undefined \/
let wrong: fun() ?I32 = @es/\ () => "nope" \/
let given: ?I32 = @es/\ 12 \/
let each: fun(cl(?F64) ?F64) Str = @es/\ f => [f(2.5), f(null), f()].join() \/
let adder: fun() cl(?I32) ?I32 = @es/\ () => x => x === null ? undefined : x + 1 \/
let later: fun(?I32) Promise[?I32] = @es/\ x => Promise.resolve(x) \/

let shared: ?I32 = null

fn find(xs: Array[I32], want: I32) ?I32 {
    for (xs, 0 ..< xs.len()) |x, i| { if x == want { return i } }
    return null
}

fn half(x: ?F64) F64 => promote x { |v| => v / 2.0, ~> -1.0, }
fn same(x: ?F64) ?F64 => x
fn apply(f: cl(?I32) ?I32, x: ?I32) I32 => f(x) orelse -1

fn show(x: ?I32) Str => promote x { |v| => v.str(), ~> "-", }

lib {
    fn values() Str {
        let a: ?I32 = 5
        let b = a
        b = null
        let id_: ?Id = Id(4)
        let wide: ?Wide = Wide.Far
        let max: ?U64 = 18446744073709551615
        let c = (a orelse 0) == 5
        let j = if c { null } else { 2 }
        return ${'`'}${'$'}{show(a)} ${'$'}{show(b)} ${'$'}{show(j)} ${'$'}{(id_ orelse fatal).i32()} ${'$'}{(wide orelse fatal).i32()} ${'$'}{max orelse 0} ${'$'}{half(5)} ${'$'}{half(1.5 + 2.5)} ${'$'}{half(null)} ${'$'}{show(find([4, 6], 6))} ${'$'}{find([4], 9) == null}${'`'}
    }
    fn fields() Str {
        let p = P { n: 3, f: null, b: false, d: Dir.East }
        let q = p
        p.n = (p.n orelse 0) + 1
        let was = promote p.b { |v| => if v { "true" } else { "false" }, ~> "none", }
        p.b = null
        return ${'`'}${'$'}{show(q.n)} ${'$'}{was} ${'$'}{q.b == null} ${'$'}{q.f == null} ${'$'}{promote p.d { |d| => Dir.name(d), ~> "", }}${'`'}
    }
    fn places() Str {
        let total = 0
        for ([1, null, 3]) |x| { total += x orelse 100 }
        let grid = Array[?I32].new(3, null)
        grid[1] = 7
        let n: ?I32 = 1
        let bump = cl() Void { n = (n orelse 0) + 1 }
        bump()
        bump()
        shared = n
        return ${'`'}${'$'}{total} ${'$'}{show(grid[0])}${'$'}{show(grid[1])} ${'$'}{show(shared)} ${'$'}{box[I64].pick(null, 9)} ${'$'}{box[F32].some(1.5) orelse 0.0}${'`'}
    }
    fn pipelines(n: I32) Str {
        let first = (0 ..< n) first_where(I32) |x| { x * x > 10 }
        let min = (0 ..< n) min_by(I32) |a, b| { (a - 3) * (a - 3) < (b - 3) * (b - 3) }
        let max = (0 ..< n) max_by(I32) |a, b| { a % 4 < b % 4 }
        let sum = (0 ..< n) reduce(I32) |a, x| { a + x }
        let word = ["b", "a", "c"] take(n) min_by(Str) |a, b| { a < b }
        let nested = (0 ..< n) map |k| { ((0 ..< k) reduce(I32) |a, x| { a + x }) orelse 0 } sum
        return ${'`'}${'$'}{show(first)} ${'$'}{show(min)} ${'$'}{show(max)} ${'$'}{show(sum)} ${'$'}{word orelse "-"} ${'$'}{nested}${'`'}
    }
    fn to_js() Str => ${'`'}${'$'}{kind(3)} ${'$'}{kind(null)} ${'$'}{bool_kind(true)} ${'$'}{bool_kind(null)} ${'$'}{u32_kind(4294967295)} ${'$'}{u64_kind(18446744073709551615)}${'`'}
    fn from_js() Str => ${'`'}${'$'}{id(2.5) orelse -1.0} ${'$'}{id(null) orelse -1.0} ${'$'}{show(missing())} ${'$'}{show(given)}${'`'}
    fn refused() Str => try { show(wrong()) } catch |e| { e.str() }
    fn closures() Str {
        let k = 10
        return ${'`'}${'$'}{each(cl(x: ?F64) ?F64 { return x })} ${'$'}{each(same)} ${'$'}{apply(adder(), 4)} ${'$'}{apply(adder(), null)} ${'$'}{apply(cl(x: ?I32) ?I32 { return (x orelse 0) + k }, 5)}${'`'}
    }
    fn awaited() Str => ${'`'}${'$'}{show(await later(9))} ${'$'}{show(await later(null))}${'`'}
    fn twice(x: ?F64) ?F64 => promote x { |v| => v * 2.0, ~> null, }
    fn flip(x: ?Bool) ?Bool => promote x { |v| => not v, ~> null, }
    fn json(text: Str) Str {
        let rows = @json/\ decode Array[Row] text \/ orelse fatal
        return @json/\ encode Array[Row] rows \/
    }
}
`;

const EXPECTED = {
  values: '5 - - 4 2000000000 18446744073709551615 2.5 2 -1 1 true',
  fields: '4 false true true East',
  places: '104 -7 3 9 1.5',
  to_js: 'number3 null true null 4294967295 bigint18446744073709551615',
  from_js: '2.5 -1 - 12',
  refused: 'TypeError: Wrong type from JavaScript: I32 or null, not a string',
  closures: '2.5,, 2.5,, 5 -1 15',
};

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'utu-nullable-'));
try {
  const file = path.join(dir, 'main.utu');
  fs.writeFileSync(file, SOURCE);
  for (const optimize of ['none', 'size', 'speed']) for (const safe of [true, false]) {
    const at = `${optimize}${safe ? '' : ' unsafe'}`;
    const built = await compileFile(await loadNodeCompiler(), file, { optimize, safe });
    assert.ok(built.wasm, `${at}: ${built.diagnostics.map(d => `${d.line}: ${d.message}`).join('\n')}`);
    const run = (await instantiateNode(built.wasm, built.spec)).exports;
    for (const [name, value] of Object.entries(EXPECTED)) assert.equal(run[name](), value, `${at}: ${name}`);
    assert.equal(run.pipelines(6), '4 3 3 15 a 20', at);
    assert.equal(run.pipelines(0), '- - - - - 0', at);
    if (typeof WebAssembly.Suspending === 'function') assert.equal(await run.awaited(), '9 -', at);
    assert.deepEqual([2.5, null, undefined].map(x => run.twice(x)), [5, null, null], at);
    assert.deepEqual([true, false, null].map(x => run.flip(x)), [false, true, null], at);
    const text = '[{"id":1,"rating":4.5,"seen":false,"big":9007199254740993,"dir":"East"},{"id":2,"rating":null,"seen":null,"big":null,"dir":null}]';
    assert.equal(run.json(text), text, at);
    assert.equal(run.json('[{"id":3}]'), '[{"id":3,"rating":null,"seen":null,"big":null,"dir":null}]', at);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log('nullable scalars: values, fields, arrays, generics, pipelines, closures, JavaScript both ways, promises, JSON');
