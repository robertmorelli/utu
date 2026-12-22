import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { linkFiles } from '../tools/dts/link.mjs';
import { compile as compileWith } from '../src/selfhost/compiler.js';
import { loadNodeCompiler, nodeHost, nodeStdlib, instantiateNode } from '../src/selfhost/node.js';
import { glueSource } from '../src/selfhost/loader.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const utu = await loadNodeCompiler();
const fixture = linkFiles({ files: [path.join(ROOT, 'scripts/fixtures/dts/targets.d.ts')], prefix: 'Fixture', moduleSpecifier: path.join(ROOT, 'scripts/fixtures/dts/targets.mjs') });
// Each ABI's std: entry once, so the compiler keeps its declarations between builds.
const abiEntries = new WeakMap();
const abiEntry = abi => abiEntries.get(abi) ?? abiEntries.set(abi, async () => ({ abi })).get(abi);
/** Build `source` with the self-hosted compiler, `abi` as std:<prefix>: its module, spec, error messages and glue. */
async function compile(source, abi = fixture, { readFile } = {}) {
  const host = nodeHost({ root: ROOT, stdlib: new Map([...nodeStdlib(), [`std:${abi.prefix}`, abiEntry(abi)]]) });
  const result = await compileWith(utu, '/deep.utu', { ...host, safe: true,
    readFile: readFile ?? (async file => file === '/deep.utu' ? source : fs.readFile(file, 'utf8')), resolvePath: (_, r) => r });
  const errors = result.diagnostics.filter(d => d.severity !== 'warning').map(d => d.message);
  return { ...result, errors, glue: result.wasm ? glueSource(result.spec, result.wasm) : '' };
}
/** A built module's exports (async ones promised), once it built without errors. */
async function load(built) {
  assert.deepEqual(built.errors, []);
  return (await instantiateNode(built.wasm, built.spec, { root: ROOT })).exports;
}
/** Every @es body the module was given (live or not). */
const esBodies = built => Object.values(built.spec?.es ?? {}).flatMap(Object.values).join('\n');
async function run(body, abi = fixture) {
  const built = await compile(`using ${abi.prefix} from std:${abi.prefix}; lib { ${body} }`, abi);
  return { ...built, exports: await load(built) };
}
let passed = 0;
async function test(name, fn) { await fn(); passed++; console.log(`✓ ${name}`); }
await test('constructors, inferred locals, inherited members and deep returned properties', async () => {
  const { exports } = await run(`fn run() F64 {
    let c = Fixture.Counter(2.0); c.label = "counter";
    let n = c.increment(3.0); return Fixture.sum(n, c.doubled, Fixture.constants.nested.answer);
  }`);
  assert.equal(exports.run(), 57);
});
await test('overloads, omitted optional arguments, rest arguments and generic identity', async () => {
  const { exports } = await run(`
    fn text() Str { return Fixture.overloaded(Fixture.echo("hello")); }
    fn number() F64 { return Fixture.overloaded(Fixture.echo(5.0)); }
    fn optional() F64 { return Fixture.optional(4.0); }
    fn rest() F64 { return Fixture.sum(1.0, 2.0, 3.0, 4.0); }
  `);
  assert.equal(exports.text(), 'HELLO'); assert.equal(exports.number(), 6);
  assert.equal(exports.optional(), 8); assert.equal(exports.rest(), 10);
});
await test('contextual closures preserve real JS boolean results', async () => {
  const { exports } = await run(`
    fn apply() F64 { return Fixture.apply(3.0, cl(value) { return value + 2.0; }); }
    fn boolean() Bool { return Fixture.booleanCallback(cl(value) { return not value; }); }
  `);
  assert.equal(exports.apply(), 5); assert.equal(exports.boolean(), true);
});
await test('a host function type and the closure type of its signature are one', async () => {
  const functions = linkFiles({ files: [path.join(ROOT, 'scripts/fixtures/dts/functions.d.ts')], prefix: 'Fn', moduleSpecifier: path.join(ROOT, 'scripts/fixtures/dts/functions.mjs') });
  const { exports } = await run(`
    fn twice(f: cl(F64) F64, x: F64) F64 { return f(f(x)); }
    fn passed() F64 { return twice(Fn.adder(2.0), 1.0); }
    fn back() F64 { let f: cl(F64) F64 = Fn.adder(3.0); return Fn.apply(1.0, f); }
  `, functions);
  assert.equal(exports.passed(), 5); assert.equal(exports.back(), 4);
});
await test('object arguments use normal contextual record syntax and JS primitives', async () => {
  const { exports } = await run(`fn run() Str {
    let result = Fixture.make(&{ label: "hello", count: 2.0, enabled: true }); return result.label;
  }`);
  assert.equal(exports.run(), 'hello');
});
await test('index getters and setters, nested namespaces and constant enums', async () => {
  const { exports } = await run(`fn run() F64 {
    Fixture.dictionary["deep"] = 8.0;
    return Fixture.dictionary["deep"] + Fixture.Util.Nested.answer;
  }`);
  assert.equal(exports.run(), 50);
  await test('a constant enum member adds as its literal', async () => {
    const { exports } = await run(`fn run() F64 {
      Fixture.dictionary["deep"] = 8.0;
      return Fixture.dictionary["deep"] + Fixture.Util.Nested.answer + Fixture.ConstMode.Second;
    }`);
    assert.equal(exports.run(), 72);
  });
});
await test('exported unique symbol keys preserve method receivers', async () => {
  const { exports } = await run(`fn run() Str { let value = Fixture.symbolic(); return value[Fixture.token](); }`);
  assert.equal(exports.run(), 'symbol works');
});
await test('nullable return values retain their type through promote', async () => {
  const { exports } = await run(`fn run(present: Bool) Str {
    return promote Fixture.optionalText(present) { |text| => text, ~> "absent", };
  }`);
  assert.equal(exports.run(true), 'present'); assert.equal(exports.run(false), 'absent');
});
await test('nullable numbers unbox naturally after promote', async () => {
  const { exports } = await run(`fn run(present: Bool) F64 {
    return promote Fixture.optionalNumber(present) { |number| => number, ~> 0.0, };
  }`);
  assert.equal(exports.run(true), 42); assert.equal(exports.run(false), 0);
});
await test('readonly members and incorrect arguments produce diagnostics', async () => {
  for (const [body, pattern] of [
    ['let c = Fixture.Counter(); c.id = "bad";', /readonly/],
    ['Fixture.optional("bad");', /Expected F64, got Str/],
    ['let c = Fixture.Counter(); c.label = 7.0;', /Expected Str, got F64/],
    ['Fixture.optional();', /No signature of optional takes 0 arguments/],
    ['Fixture.noSuchAPI();', /No member Fixture\.noSuchAPI/],
    ['Fixture.make(&{label: 4.0, count: 2.0});', /Expected Str, got F64/],
    ['Fixture.make(&{label: "missing count"});', /Missing property count/],
    ['let c = Fixture.Counter(); c.missing();', /No member Fixture\.Counter\.missing/],
  ]) {
    const doc = await compile(`using Fixture from std:Fixture; main { ${body} }`);
    assert(doc.errors.some(m => pattern.test(m)), `${body}: ${doc.errors.join(' | ')}`);
  }
});
await test('real nanoid package uses natural named exports', async () => {
  const output = linkFiles({ files: [path.join(ROOT, 'node_modules/nanoid/index.d.ts')], prefix: 'Nano', moduleSpecifier: 'nanoid' });
  const { exports } = await run('fn run() Str { return Nano.nanoid(12.0); }', output);
  assert.equal(exports.run().length, 12);
});
await test('foreign Promise results work with UTU await', async () => {
  if (typeof WebAssembly.Suspending !== 'function') return;
  const { exports } = await run('fn run() Str { return await Fixture.later("later"); }');
  assert.equal(await exports.run(), 'later');
});
await test('CommonJS callable exports retain attached properties', async () => {
  const output = linkFiles({ files: [path.join(ROOT, 'scripts/fixtures/dts/export-equals.d.cts')], prefix: 'Common', moduleSpecifier: path.join(ROOT, 'scripts/fixtures/dts/export-equals.cjs') });
  const { exports } = await run('fn run() Str { return Common.default.label; }', output);
  assert.equal(exports.run(), 'callable namespace');
});
await test('node:path exposes deep methods without accessor names', async () => {
  const output = linkFiles({ files: [path.join(ROOT, 'node_modules/@types/node/path.d.ts')], prefix: 'Path', moduleSpecifier: 'node:path' });
  const { exports } = await run('fn run() Str { return Path.default.posix.join("a", "b", "c"); }', output);
  assert.equal(exports.run(), 'a/b/c');
});
await test('Floating UI factory returns a typed middleware object', async () => {
  const output = linkFiles({ files: [path.join(ROOT, 'node_modules/@floating-ui/dom/dist/floating-ui.dom.d.ts')], prefix: 'Floating', moduleSpecifier: '@floating-ui/dom' });
  const { exports } = await run('fn run() Str { return Floating.offset(8.0).name; }', output);
  assert.equal(exports.run(), 'offset');
});
await test('mitt callbacks retain identity for subscribe and unsubscribe', async () => {
  const output = linkFiles({ files: [path.join(ROOT, 'node_modules/mitt/index.d.ts')], prefix: 'Mitt', moduleSpecifier: 'mitt' });
  const { exports } = await run(`fn run() Void {
    let emitter = Mitt.default();
    let callback = cl(value: Externref) Void {};
    emitter.on("event", callback); emitter.emit("event", "hello"); emitter.off("event", callback);
  }`, output);
  exports.run();
});
await test('ABI files load directly with lowercase module aliases', async () => {
  const source = `using Fixture |api| from "/fixture.abi.json";
    lib { fn run() F64 { let c = api.Counter(3.0); return c.doubled; } }`;
  const doc = await compile(source, fixture, { readFile: async file => file.endsWith('.abi.json') ? JSON.stringify(fixture) : source });
  const instance = { exports: await load(doc) };
  assert.equal(instance.exports.run(), 6);
});
await test('explicit new selects the construct signature of callable constructors', async () => {
  const source = `using Browser from std:Browser; lib { fn run() F64 {
    let date = new Browser.Date(0.0); return date.getUTCFullYear();
  } }`;
  const doc = await compile(source);
  const instance = { exports: await load(doc) };
  assert.equal(instance.exports.run(), 1970);
});
await test('mutable globals use direct assignment while const globals stay readonly', async () => {
  const output = linkFiles({ files: [path.join(ROOT, 'scripts/fixtures/dts/globals.d.ts')], prefix: 'Globals' });
  const { exports } = await run('fn run() F64 { Globals.abiCounter = 40.0; Globals.abiCounter += 2.0; return Globals.abiCounter; }', output);
  try { assert.equal(exports.run(), 42); } finally { delete globalThis.abiCounter; }
  const doc = await compile('using Globals from std:Globals; main { Globals.abiFixed = 0.0; }', output);
  assert(doc.errors.some(m => /readonly/.test(m)));
});
await test('generic calls retain foreign identities across separate ABI imports', async () => {
  const doc = await compile(`using Fixture from std:Fixture; using Browser from std:Browser;
    lib { fn run() F64 { let date = Fixture.echo(new Browser.Date(0.0)); return date.getUTCFullYear(); } }`);
  const instance = { exports: await load(doc) };
  assert.equal(instance.exports.run(), 1970);
});
async function runBrowser(body) {
  return load(await compile(`using Browser from std:Browser; lib { ${body} }`));
}
async function withDom(fn) {
  const { parseHTML } = await import('linkedom');
  const window = parseHTML('<!doctype html><html><body></body></html>');
  const names = ['document', 'Node', 'Element', 'HTMLElement', 'HTMLInputElement', 'HTMLTextAreaElement', 'HTMLSpanElement', 'Text', 'Event'];
  const saved = names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  for (const name of names) Object.defineProperty(globalThis, name, { value: window[name], configurable: true, writable: true });
  try { await fn(window); } finally {
    for (const [name, descriptor] of saved) descriptor ? Object.defineProperty(globalThis, name, descriptor) : delete globalThis[name];
  }
}
await test('union slots accept any member: strings, subtypes, closures and records', async () => {
  let fired = 0;
  const exports = await runBrowser(`
    fn params() Str { let p = new Browser.URLSearchParams("a=1&b=2"); p.append("c", "3"); return p.toString(); }
    fn timer() Void { Browser.setTimeout(cl() Void { Browser.console.info("timer"); }, 0.0); }
    fn once() F64 {
      let seen = Browser.Array();
      let target = new Browser.EventTarget();
      target.addEventListener("ping", cl(event) Void { seen.push(event.type); }, &{ once: true });
      target.dispatchEvent(new Browser.Event("ping"));
      target.dispatchEvent(new Browser.Event("ping"));
      return seen.length;
    }
    fn detail() F64 { let event = new Browser.CustomEvent("x", &{ detail: 5.0 }); return event.detail; }
    fn nothing() Str { return Browser.JSON.stringify(null); }
  `);
  assert.equal(exports.params(), 'a=1&b=2&c=3');
  const info = console.info; console.info = () => fired++;
  try { exports.timer(); await new Promise(resolve => setTimeout(resolve, 5)); } finally { console.info = info; }
  assert.equal(fired, 1);
  assert.equal(exports.once(), 1);
  assert.equal(exports.detail(), 5);
  assert.equal(exports.nothing(), 'null');
});
await test('generic callbacks infer results, accept shorter arity and bind later closures', async () => {
  const exports = await runBrowser(`
    fn upper() Str { return Browser.Array.of("x", "y").map(cl(s) Str { return s.toUpperCase(); }).join(","); }
    fn doubled() Str {
      let out = Browser.Array();
      Browser.Array.of(1.0, 2.0, 3.0).forEach(cl(n) Void { out.push(n * 2.0); });
      return out.join(",");
    }
    fn later() F64 {
      let square = cl(n) F64 { return n * n; };
      let values = Browser.Array.of(2.0, 3.0).map(square);
      return values[0.0] + values[1.0];
    }
  `);
  assert.equal(exports.upper(), 'X,Y');
  assert.equal(exports.doubled(), '2,4,6');
  assert.equal(exports.later(), 13);
});
await test('UTU strings and numbers use declared String and Number members', async () => {
  const exports = await runBrowser(`
    fn upper() Str { return "abc".toUpperCase(); }
    fn padded() Str { return "7".padStart(3.0, "0"); }
    fn parts() F64 { return "a,b,c".lastIndexOf(","); }
    fn replaced() Str { return "a-b-c".replaceAll("-", "+"); }
    fn fixed() Str { let n = 3.14159; return n.toFixed(2.0); }
    fn native() I32 { return "abc".len(); }
    fn width() F64 { let s = "hello"; return s.length; }
  `);
  assert.equal(exports.upper(), 'ABC'); assert.equal(exports.padded(), '007');
  assert.equal(exports.parts(), 3); assert.equal(exports.replaced(), 'a+b+c');
  assert.equal(exports.fixed(), '3.14'); assert.equal(exports.native(), 3); assert.equal(exports.width(), 5);
});
await test('alt narrows host values by runtime class', async () => {
  const exports = await runBrowser(`
    fn kind(index: F64) Str {
      let values = Browser.Array();
      values.push(new Browser.Date(0.0)); values.push(new Browser.URL("https://utu.dev/x")); values.push("plain");
      return alt values[index] {
        Browser.Date |date| => date.toISOString().slice(0, 4),
        Browser.URL |url| => url.hostname,
        ~> "other",
      };
    }
  `);
  assert.equal(exports.kind(0), '1970'); assert.equal(exports.kind(1), 'utu.dev'); assert.equal(exports.kind(2), 'other');
});
await test('DOM: tag-name narrowing, index-signature properties, union rest arguments and event targets', async () => {
  await withDom(async window => {
    const exports = await runBrowser(`
      fn build() Str {
        let document = Browser.document;
        let input = document.createElement("input");
        document.body.appendChild(input);
        input.dataset.role = "search";
        promote document.querySelector("input") { |found| => found.value = "typed", ~> {}, };
        let row = document.createElement("div");
        row.append("label ", document.createElement("span"));
        row.classList.toggle("active");
        document.body.appendChild(row);
        return document.body.innerHTML;
      }
    `);
    const html = exports.build();
    assert.match(html, /<input[^>]* data-role="search"/);
    assert(html.endsWith('<div class="active">label <span></span></div>'), html);
    assert.equal(window.document.querySelector('input').value, 'typed');
    await test('DOM: event targets narrow in a closure whose parameter a later call types', async () => {
      const later = await runBrowser(`fn target() Str {
        let log = Browser.Array();
        let handler = cl(event) Void {
          alt event.target {
            Browser.HTMLInputElement |input| => log.push(input.value),
            ~> log.push("unknown"),
          };
        };
        promote Browser.document.querySelector("input") { |input| => {
          input.addEventListener("change", handler);
          input.dispatchEvent(new Browser.Event("change"));
          input.removeEventListener("change", handler);
          input.dispatchEvent(new Browser.Event("change"));
        }, ~> {}, };
        return log.join("|");
      }`);
      assert.equal(later.target(), 'typed');
    });
  });
});
await test('array literals become JS arrays for array, array-like, iterable and dynamic slots', async () => {
  const exports = await runBrowser(`
    fn json() Str { return Browser.JSON.stringify([1, "two", true, &{ n: 3 }]); }
    fn from() F64 { let values = Browser.Array.from([1.0, 2.0, 4.0]); return values[2.0] + values.length; }
    fn blob() F64 { let b = new Browser.Blob(["hello ", "world"], &{ type: "text/plain" }); return b.size; }
    fn set() F64 { let s = new Browser.Set(["a", "b", "a"]); return s.size; }
  `);
  assert.equal(exports.json(), '[1,"two",true,{"n":3}]');
  const native = await runBrowser(`fn dates() F64 { let days = [new Browser.Date(0), new Browser.Date(86400000)]; return days[1].getUTCDate() + days.len().f64(); }`);
  assert.equal(native.dates(), 4);
  // A literal given to JavaScript, or used through JS array members, is a JS array.
  // An empty `[]` nothing constrains is a native Array[I32], JS members or not
  // (docs/arrays.md, rule 4: "a literal with elements"); Browser.Array() is an empty JS one.
  await test('array literals used through JS array members are JS arrays', async () => {
    const empty = await compile('using Browser from std:Browser; main { let items = []; items.push("a"); }');
    assert.deepEqual(empty.errors, ['No method Array[I32].push']);
    const host = await runBrowser(`
      fn direct() Str { return Browser.JSON.stringify([1, 2]); }
      fn bound() Str { let xs = [3, 1, 2]; xs.sort(); return Browser.JSON.stringify(xs); }
      fn pushed() F64 { let items = Browser.Array(); items.push("a"); items.push("b"); return items.length; }
      fn logged() F64 { let xs = [1, 2]; Browser.console.debug(xs); return xs[1]; }
    `);
    assert.equal(host.direct(), '[1,2]'); assert.equal(host.bound(), '[1,2,3]');
    assert.equal(host.pushed(), 2); assert.equal(host.logged(), 2);
  });
  assert.equal(exports.from(), 7); assert.equal(exports.blob(), 11); assert.equal(exports.set(), 2);
  const doc = await compile('using Browser from std:Browser; main { let t = [Browser.document, 1]; }');
  assert(doc.errors.some(m => /^Elements are Browser\.Document, got I32$/.test(m)));
});
await test('package declarations accept DOM values, records, tuples, closures and awaited results', async () => {
  const output = linkFiles({ files: [path.join(ROOT, 'node_modules/@floating-ui/dom/dist/floating-ui.dom.d.ts')], prefix: 'Floating', moduleSpecifier: '@floating-ui/dom' });
  const source = `using Browser from std:Browser; using Floating from std:Floating;
    main {
      let button = Browser.document.createElement("button");
      let tip = Browser.document.createElement("div");
      let pos = await Floating.computePosition(button, tip, &{ placement: "top",
        middleware: [Floating.offset(8), Floating.flip(), Floating.shift(&{ padding: 5 })] });
      tip.style.left = pos.x.toString() + "px";
      let cleanup = Floating.autoUpdate(button, tip, cl() Void {});
      cleanup();
    }`;
  const doc = await compile(source, output);
  assert.deepEqual(doc.errors, []);
  const glue = esBodies(doc);
  assert.match(glue, /\(p0,p1,p2\) => \[p0,p1,p2\]/);
  assert.match(glue, /import \{ "computePosition" as /);
  assert(doc.wasm);
});
await test('undefined results are absence for promote; generic constraints flow through methods', async () => {
  const exports = await runBrowser(`
    fn lookup(key: Str) F64 {
      let m = new Browser.Map();
      m.set("a", 1.0);
      return promote m.get(key) { |value| => 10.0, ~> -1.0, };
    }
    fn first(min: F64) Str {
      let words = Browser.Array.of("a", "bbb", "cc");
      return promote words.find(cl(w) Bool { return w.length >= min; }) { |w| => w.toUpperCase(), ~> "none", };
    }
    fn kept() Str { return Browser.Array.of("a", "bbb", "cc").filter(cl(w) Bool { return w.length > 1.0; }).join("+"); }
  `);
  assert.equal(exports.lookup('a'), 10); assert.equal(exports.lookup('z'), -1);
  assert.equal(exports.first(2), 'BBB'); assert.equal(exports.first(9), 'none');
  assert.equal(exports.kept(), 'bbb+cc');
});
await test('checked programs keep precise declaration types in diagnostics', async () => {
  for (const [body, message] of [
    ['let x: Browser.HTMLInputElement = Browser.document.body;', 'x is Browser.HTMLInputElement, got Browser.HTMLElement'],
    ['Browser.document.body.appendChild("text");', 'Expected Browser.Node, got Str'],
    ['promote Browser.document { |d| => {}, ~> {}, };', 'Expected nullable, got Browser.Document'],
    ['let words = Browser.Array.of("a"); let n: F64 = words;', 'got Browser.Str[]'],
  ]) {
    const doc = await compile(`using Browser from std:Browser; main { ${body} }`);
    const messages = doc.errors;
    assert(messages.some(m => m.includes(message)), `${body}: ${messages.join(' | ')}`);
  }
});
await test('default exports, booleans, unions, never, namespaces and const enums read naturally', async () => {
  const { exports } = await run(`
    fn greeting() Str { return Fixture.default("UTU"); }
    fn boolean() Bool { return Fixture.flip(false); }
    fn failure() Void { Fixture.fail(); }
    fn namespace() F64 { return Fixture.Util.scale(21.0); }
  `);
  assert.equal(exports.greeting(), 'Hello UTU'); assert.equal(exports.boolean(), true);
  assert.throws(() => exports.failure(), /fixture failure/);
  assert.equal(exports.namespace(), 42);
  await test('a union result reads as the member a slot wants', async () => {
    const { exports } = await run('fn number() F64 { return Fixture.union(42.0); } fn text() Str { return Fixture.union("choice"); }');
    assert.equal(exports.number(), 42); assert.equal(exports.text(), 'choice');
  });
  await test('const enum members read naturally', async () => {
    const { exports } = await run('fn constant() F64 { return Fixture.ConstMode.First + Fixture.ConstMode.Second; }');
    assert.equal(exports.constant(), 42);
  });
});
await test('enum members of every kind are literals with no host read', async () => {
  const { exports, glue } = await run(`
    fn number() F64 { return Fixture.ConstMode.First + Fixture.ConstMode.Second; }
    fn text() Str { return Fixture.Tone.Warm; }
  `);
  assert.equal(exports.number(), 42); assert.equal(exports.text(), 'warm');
  assert.equal(glue, '', 'enum members must not become imports');
});
await test('a Rust crate links through its wasm-bindgen declarations', async () => {
  const pkg = path.join(ROOT, 'scripts/fixtures/rust-geom/pkg');
  const geom = linkFiles({ files: [path.join(pkg, 'geom.d.ts')], prefix: 'Geom', moduleSpecifier: path.join(pkg, 'geom.js') });
  const { exports, glue } = await run(`
    fn hello() Str { return Geom.greet("UTU"); }
    fn parsed(text: Str) F64 { return promote Geom.parse_number(text) { |n| => n, ~> -1.0, }; }
    fn average() F64 { return Geom.mean([2, 4, 9]); }
    fn polygon() F64 {
      let p = new Geom.Polygon(4.0, 2.5);
      p.label = "square";
      let grown = p.scale(2.0);
      let square: F64 = if p.kind() == Geom.Shape.Square { 100.0; } else { 0.0; };
      let result = grown + p.perimeter + p.vertices().length + square;
      p.free();
      return result;
    }
    fn steps() F64 {
      let seen = new Geom.Polygon(0.0, 0.0);
      Geom.each_step(3.0, cl(i: F64) Void { seen.scale(1.0); });
      seen.free();
      return 3.0;
    }
  `, geom);
  assert.equal(exports.hello(), 'Hello, UTU!');
  assert.equal(exports.parsed(' 2.5 '), 2.5); assert.equal(exports.parsed('nope'), -1);
  assert.equal(exports.average(), 5); assert.equal(exports.polygon(), 144); assert.equal(exports.steps(), 3);
  assert.match(glue, /new globalThis\.Float64Array\(\[p0,p1,p2\]\)/);
  assert(!/"Shape"/.test(glue), 'enum members fold to literals');
});
await test('std:JS is the ECMAScript library alone, sharing the browser\'s standard types', async () => {
  const doc = await compile(`using JS from std:JS; lib { fn run() Str {
    let m = new JS.Map(); m.set("a", 1); let d = new JS.Date(0);
    return JS.JSON.stringify([JS.Math.max(1, 5), m.size, d.getUTCFullYear(), "x".padStart(3, "-")]);
  } }`);
  const instance = { exports: await load(doc) };
  assert.equal(instance.exports.run(), '[5,1,1970,"--x"]');
  const dom = await compile('using JS from std:JS; main { JS.document.title = "x"; }');
  assert(dom.errors.includes('No member JS.document'));
  const both = await compile(`using JS from std:JS; using Browser from std:Browser;
    lib { fn run() F64 { let m: Browser.Map = new JS.Map(); return m.size; } }`);
  assert.deepEqual(both.errors, []);
});
await test('std:Web runs the common web APIs on any JS runtime; std:Worker types worker globals', async () => {
  const doc = await compile(`using Web from std:Web; lib {
    fn url() Str { let u = new Web.URL("https://utu.dev/a?q=1"); u.searchParams.set("q", "2"); return u.href; }
    fn bytes() F64 { let encoded = new Web.TextEncoder().encode("héllo"); return encoded.length; }
    fn base64() Str { return Web.atob(Web.btoa("utu")); }
    fn uuid() I32 { return Web.crypto.randomUUID().len(); }
    fn aborted() Bool { let c = new Web.AbortController(); c.abort(); return c.signal.aborted; }
    fn body() Str { return await new Web.Response("from a Response").text(); }
  }`);
  const instance = { exports: await load(doc) };
  const { exports } = instance;
  assert.equal(exports.url(), 'https://utu.dev/a?q=2'); assert.equal(exports.bytes(), 6);
  assert.equal(exports.base64(), 'utu'); assert.equal(exports.uuid(), 36); assert.equal(exports.aborted(), true);
  if (typeof WebAssembly.Suspending === 'function') assert.equal(await exports.body(), 'from a Response');
  const dom = await compile('using Web from std:Web; main { Web.document.title = "x"; }');
  assert(dom.errors.includes('No member Web.document'));
  const worker = await compile(`using Worker from std:Worker; using Web from std:Web;
    fn reply(response: Web.Response) Void { Worker.postMessage(response.status); }
    main {
      Worker.self.onmessage = cl(event) Void { Worker.postMessage(event.data); };
      Worker.importScripts("helper.js");
      reply(new Worker.Response("ok"));
    }`);
  assert.deepEqual(worker.errors, []);
  const glue = esBodies(worker);
  // -Oz shares global calls: `postMessage` and `importScripts` both go through `globalThis[k](…)`.
  assert.match(glue, /\(k,p0\) => globalThis\[k\]\(p0\)/);
});
await test('keyof over an index signature accepts any key (mitt handlers need no annotation)', async () => {
  const output = linkFiles({ files: [path.join(ROOT, 'node_modules/mitt/index.d.ts')], prefix: 'Mitt', moduleSpecifier: 'mitt' });
  const { exports } = await run(`fn run() F64 {
    let emitter = Mitt.default();
    let total: F64 = 0.0;
    emitter.on("add", cl(value: F64) Void { total = total + value; });
    emitter.emit("add", 2); emitter.emit("add", 3);
    return total;
  }`, output);
  assert.equal(exports.run(), 5);
});
await test('try/catch catches host exceptions as values, nests, and yields a result', async () => {
  // The caught value is an Externref with no members (docs/typescript-abi.md, try/catch): JS.String(e) reads it.
  const members = await compile('using JS from std:JS; main { try { JS.JSON.parse("{"); } catch |e| { e.name; }; }');
  assert.deepEqual(members.errors, ['Externref has no field name']);
  const doc = await compile(`using JS from std:JS; lib {
    fn message(text: Str) Str { return try { JS.JSON.stringify(JS.JSON.parse(text)); } catch |e| { JS.String(e); }; }
    fn counted() F64 { let failures: F64 = 0.0; try { JS.JSON.parse("nope"); } catch { failures = failures + 1.0; }; return failures; }
    fn nested() Str {
      return try { try { JS.JSON.parse("{"); "inner ok"; } catch |inner| { JS.JSON.parse("]"); "inner caught"; }; }
      catch |outer| { "outer caught"; };
    }
  }`);
  const instance = { exports: await load(doc) };
  assert.equal(instance.exports.message('[1,2]'), '[1,2]');
  assert.match(instance.exports.message('{'), /^SyntaxError: /);
  assert.equal(instance.exports.counted(), 1);
  assert.equal(instance.exports.nested(), 'outer caught');
});
await test('web friction: dynamic JSON arithmetic, host equality, structural iterables and contextual returns', async () => {
  const exports = await runBrowser(`
    fn total() F64 {
      let text =
        \\\\[{"price": 2, "n": 3}, {"price": 1.5, "n": 2}]
      ;
      let items = Browser.JSON.parse(text);
      items.sort(cl(a, b) F64 { return if a.price > b.price { a.price - b.price; } else { b.n - a.n; }; });
      return items.reduce(cl(sum, item) F64 { return sum + item.price * item.n; }, 0);
    }
    fn count() I32 { let ids = Browser.JSON.parse("[4,5,6]"); let t = 0; for (0..<ids.length.i32()) |i| { t += i; }; return t; }
    fn same() Bool { let a = new Browser.EventTarget(); let b = a; return a == b and a != new Browser.EventTarget(); }
    fn from_set() Str { let s = new Browser.Set(); s.add("x"); s.add("y"); return Browser.Array.from(s).join(""); }
    fn dataset() Str {
      let text =
        \\\\{"id": "z"}
      ;
      let item = Browser.JSON.parse(text);
      let map = new Browser.Map();
      map.set("k", item.id);
      return map.get("k");
    }
  `);
  assert.equal(exports.total(), 9); assert.equal(exports.count(), 3); assert.equal(exports.same(), true);
  assert.equal(exports.from_set(), 'xy'); assert.equal(exports.dataset(), 'z');
  await test('web friction: array literals take JS array members', async () => {
    const chips = await runBrowser('fn chips() Str { let out = Browser.Array(); ["a", "b"].forEach(cl(name) Void { out.push(name + "!"); }); return out.join(","); }');
    assert.equal(chips.chips(), 'a!,b!');
  });
  const typed = await compile(`using Browser from std:Browser; main {
    let input: ?Browser.HTMLInputElement = Browser.document.querySelector("#q");
    promote input { |i| => i.value = "x", ~> {}, };
    let wrong: ?Browser.Date = Browser.document.querySelector("#q");
  }`);
  const messages = typed.errors;
  assert.deepEqual(messages, ['wrong is ?Browser.Date, got ?Browser.Element']);
});
await test('closures whose first parameter is `this` receive the JS receiver', async () => {
  const { exports } = await run(`
    fn label() Str { return Fixture.arbitrary(cl(this, first) Str { return this.label; }); }
    fn count() F64 { return Fixture.arbitrary(cl(this, first: F64, second: Str) F64 { return this.count + first; }); }
    fn bound() Str { let read = cl(this) Str { return this.label; }; return Fixture.arbitrary(read); }
  `);
  assert.equal(exports.label(), 'receiver'); assert.equal(exports.count(), 43); assert.equal(exports.bound(), 'receiver');
  const dom = await runBrowser(`
    fn click() Str {
      let target = new Browser.EventTarget();
      let seen = Browser.Array();
      target.addEventListener("ping", cl(this, event) Void { seen.push(Browser.Object.is(this, target)); });
      target.dispatchEvent(new Browser.Event("ping"));
      return Browser.JSON.stringify(seen);
    }
  `);
  assert.equal(dom.click(), '[true]');
});
await test('host values keep exact identity through dynamic slots', async () => {
  const exports = await runBrowser(`
    fn big() Bool { let n = Browser.BigInt("99999999999999999999999999999999999999"); return Browser.Object.is(n, Browser.structuredClone(n)); }
    fn symbol() Bool { let s = Browser.Symbol("unique"); let box = Browser.Array.of(s); return Browser.Object.is(s, box[0.0]); }
  `);
  assert.equal(exports.big(), true); assert.equal(exports.symbol(), true);
});
await test('CommonJS callables and wildcard ambient modules link to their runtime module', async () => {
  const common = linkFiles({ files: [path.join(ROOT, 'scripts/fixtures/dts/export-equals.d.cts')], prefix: 'Common', moduleSpecifier: path.join(ROOT, 'scripts/fixtures/dts/export-equals.cjs') });
  const { exports } = await run('fn call() F64 { return Common.default(21.0); } fn label() Str { return Common.default.label; }', common);
  assert.equal(exports.call(), 42); assert.equal(exports.label(), 'callable namespace');
  const asset = linkFiles({ files: [path.join(ROOT, 'scripts/fixtures/dts/assets.d.ts')], prefix: 'Asset', moduleSpecifier: path.join(ROOT, 'scripts/fixtures/dts/theme.mjs') });
  const { exports: theme } = await run('fn color() Str { return Asset.default.color; }', asset);
  assert.equal(theme.color(), 'green');
});
await test('closure parameters without any context are diagnosed instead of crashing', async () => {
  const doc = await compile('using Browser from std:Browser; main { let h = cl(e) Void {}; }');
  assert(doc.errors.some(m => /^e needs a type$/.test(m)));
});
console.log(`${passed} deep ABI tests passed`);
