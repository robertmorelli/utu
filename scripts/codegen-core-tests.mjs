import { compileAndInstantiate, withTempUtu } from './test-harness.mjs';
import { testTmp } from './test-harness.mjs';

export function registerCodegenCoreTests({ test, assert, assertEq, assertNoErrors, makeCompiler }) {
  test('codegen: arithmetic + free-fn calls run as wasm', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_arith.utu',
      source: `
        lib {
          fn add(a: I32, b: I32) I32 { return a + b; }
          fn scaled_sum(a: I32, b: I32) I32 {
            let sum: I32 = add(a, b);
            let diff: I32 = a - b;
            return sum * 2 + diff;
          }
          fn bit_mix(a: I32, b: I32) I32 { return ((a << 2) ^ b) & 31; }
        }
      `,
    });
    assertEq(instance.exports.add(2, 3), 5);
    assertEq(instance.exports.scaled_sum(10, 4), 34);
    assertEq(instance.exports.bit_mix(3, 5), 9);
  });

  test('codegen: operator literals adopt the lowered receiver type', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_operator_literal_context.utu',
      source: `
        lib {
          fn add_one_i64(value: I64) I64 { return value + 1; }
          fn half_f64(value: F64) F64 { return value / 2.0; }
        }
      `,
    });
    assertEq(instance.exports.add_one_i64(41n), 42n);
    assertEq(instance.exports.half_f64(9), 4.5);
  });

  test('codegen: plain and inline-parameterized module paths survive hoisting', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_module_paths.utu',
      source: `
        mod math {
          struct Pair:
            | left : I32
            | right : I32
          fn Pair.new(left: I32, right: I32) Pair { return Pair { left: left, right: right }; }
          fn Pair.sum |self| () I32 { return self.left + self.right; }
          fn inc(value: I32) I32 { return value + 1; }
        }
        mod boxy[T] {
          struct Box:
            | value : T
          fn Box.new(value: T) Box { return Box { value: value }; }
          fn Box.get |self| () T { return self.value; }
        }
        using boxy[I32] |box_i32|;
        mod cell[T] {
          struct Cell:
            | value : T
          fn Cell.new(value: T) Cell { return Cell { value: value }; }
          fn Cell.get |self| () T { return self.value; }
          fn wrap(value: T) Cell { return Cell.new(value); }
        }
        using cell[I32];
        lib {
          fn plain() I32 { return math.inc(math.Pair.new(2, 3).sum()); }
          fn parameterized() I32 { return boxy[I32].Box.new(7).get(); }
          fn alias_path() I32 { return box_i32.Box.new(8).get(); }
          fn open_path() I32 { return wrap(9).get() + Cell.new(1).get(); }
        }
      `,
    });
    assertEq(instance.exports.plain(), 6);
    assertEq(instance.exports.parameterized(), 7);
    assertEq(instance.exports.alias_path(), 8);
    assertEq(instance.exports.open_path(), 10);
  });

  test('codegen: scalar and string globals support reads', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_globals_runtime.utu',
      source: `
        let seed: I32 = 41;
        let banner: Str = "ok";
        lib {
          fn next() I32 { return seed + 1; }
          fn loud() Str { return banner + "!"; }
        }
      `,
    });
    assertEq(instance.exports.next(), 42);
    assertEq(instance.exports.loud(), 'ok!');
  });

  test('codegen: module metadata includes functions, exports, and size', async ({ ROOT }) => {
    const compiler = await makeCompiler({ ROOT, target: 'normal' });
    await withTempUtu(ROOT, 'codegen_explainability.utu', `
      lib { fn add(a: I32, b: I32) I32 { return a + b; } }
    `, async file => {
      const result = await compiler.compileFile(file, { sourceMap: true });
      assertNoErrors(result);
      const module = await WebAssembly.compile(result.wasm, { builtins: ['js-string'], importedStringConstants: "'" });
      assert(result.wasm.length > 8, 'expected wasm bytes');
      assert(WebAssembly.Module.exports(module).some(entry => entry.name === 'add'), 'expected add export');
      assert(result.map?.functions?.length > 0, 'expected mapped function');
    });
  });

  test('codegen: string operations keep only the builtins they use', async ({ ROOT }) => {
    const { instantiateNode } = await import('../src/selfhost/node.js');
    const compiler = await makeCompiler({ ROOT, target: 'normal' });
    const inspect = (name, source) => withTempUtu(ROOT, name, source, async file => {
      const result = await compiler.compileFile(file);
      assertNoErrors(result);
      const module = await WebAssembly.compile(result.wasm, { builtins: ['js-string'], importedStringConstants: "'" });
      const imports = WebAssembly.Module.imports(module);
      return { result, imports, exports: (await instantiateNode(result.wasm, result.spec, { root: ROOT })).exports };
    });
    const scalar = await inspect('codegen_import_shaking.utu', `
      lib { fn add(a: I32, b: I32) I32 { return a + b; } }
    `);
    assert(!scalar.imports.some(item => item.module === 'wasm:js-string'), 'string-free module retained JS string imports');
    assertEq(scalar.exports.add(2, 3), 5);
    const concat = await inspect('codegen_string_import_shaking.utu', `
      lib { fn join(a: Str, b: Str) Str { return a + b; } }
    `);
    assertEq(concat.exports.join('a', 'b'), 'ab');
    assert(!concat.imports.some(item => /substring|charCodeAt|fromCodePoint|intoCharCodeArray/.test(item.name)), 'concat-only module retained unrelated string imports');
    const midpoint = await inspect('codegen_midpoint_insert_size.utu', `
      lib {
        fn run(base: Str, piece: Str, repeats: I32) Str {
          let i: I32 = 0;
          let out: Str = base;
          while (i < repeats) {
            let size: I32 = Str.len(out);
            let middle: I32 = size / 2;
            out = Str.slice(out, 0, middle) + piece + Str.slice(out, middle, size);
            i = i + 1;
          };
          return out;
        }
      }
    `);
    assertEq(midpoint.exports.run('abcd', 'X', 2), 'abXXcd');
    assert(midpoint.result.wasm.length > concat.result.wasm.length, 'slice loop should be larger than concat alone');
  });

  test('codegen: strings support receiver methods and index sugar like Array', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_string_receiver_methods.utu',
      source: `
        lib {
          fn len(s: Str) I32 { return s.len(); }
          fn get(s: Str, i: I32) I32 { return s.get(i); }
          fn index(s: Str, i: I32) I32 { return s[i]; }
          fn slice(s: Str) Str { return s[1, 3]; }
        }
      `,
    });
    assertEq(instance.exports.len('hello'), 5);
    assertEq(instance.exports.get('hello', 1), 101);
    assertEq(instance.exports.index('hello', 4), 111);
    assertEq(instance.exports.slice('hello'), 'el');
  });

  test('codegen: a wasm source map identifies the exported function', async ({ ROOT }) => {
    const compiler = await makeCompiler({ ROOT, target: 'normal' });
    await withTempUtu(ROOT, 'codegen_source_map.utu', `
      lib { fn add(a: I32, b: I32) I32 { return a + b; } }
    `, async file => {
      const result = await compiler.compileFile(file, { sourceMap: true });
      assertNoErrors(result);
      assert(result.wasm instanceof Uint8Array, 'expected wasm binary bytes');
      assert(result.map?.entries?.length > 0, 'expected instruction mappings');
      assert(result.map.entries.some(entry => entry.file === file && entry.owner === 'add'), 'expected add instruction mapped to its source');
    });
  });

  test('codegen: source maps cover string-using code', async ({ ROOT }) => {
    const compiler = await makeCompiler({ ROOT, target: 'normal' });
    await withTempUtu(ROOT, 'codegen_source_map_strings.utu', `
      lib { fn greet_len() I32 { return Str.len("hello"); } }
    `, async file => {
      const result = await compiler.compileFile(file, { sourceMap: true });
      assertNoErrors(result);
      assert(result.map?.entries?.some(entry => entry.file === file && entry.owner === 'greet_len'), 'string code must keep its source locations');
    });
  });

  test('codegen: control flow (if/while) + recursion-free locals', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_cf.utu',
      source: `
        lib {
          fn abs(x: I32) I32 { return if x < 0 { 0 - x; } else { x; }; }
          fn sum_to(n: I32) I32 {
            let i: I32 = 0;
            let acc: I32 = 0;
            while (i <= n) { acc = acc + i; i = i + 1; };
            return acc;
          }
          fn fact(n: I32) I32 {
            let acc: I32 = 1;
            let i: I32 = 1;
            while (i <= n) { acc = acc * i; i = i + 1; };
            return acc;
          }
        }
      `,
    });
    assertEq(instance.exports.abs(-7), 7);
    assertEq(instance.exports.abs(7), 7);
    assertEq(instance.exports.sum_to(10), 55);
    assertEq(instance.exports.fact(5), 120);
  });

  test('codegen: exclusive and inclusive for ranges execute and support break', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_for_ranges.utu',
      source: `
        lib {
          fn exclusive(n: I32) I32 {
            let total: I32 = 0;
            for (0..<n) |i| { total += i; };
            return total;
          }
          fn inclusive(n: I32) I32 {
            let total: I32 = 0;
            for (0...n) |i| { total += i; };
            return total;
          }
          fn first_three(n: I32) I32 {
            let total: I32 = 0;
            for (0..<n) |i| {
              if i == 3 { break; };
              total += i;
            };
            return total;
          }
          fn wide(end_: I64) I64 {
            let start: I64 = 0;
            let total: I64 = 0;
            for (start..<end_) |i| { total += i; };
            return total;
          }
          fn inclusive_u64_max(start: U64) U64 {
            let total: U64 = 0;
            for (start...start) |i| { total += 1; };
            return total;
          }
          fn zipped() I32 {
            let total: I32 = 0;
            for (0..<5, 10..<13) |left, right| { total += left + right; };
            return total;
          }
          fn no_capture() I32 {
            let total: I32 = 0;
            for (0..<3) { total += 1; };
            return total;
          }
        }
      `,
    });
    assertEq(instance.exports.exclusive(5), 10);
    assertEq(instance.exports.inclusive(5), 15);
    assertEq(instance.exports.first_three(20), 3);
    assertEq(instance.exports.wide(5n), 10n);
    assertEq(instance.exports.inclusive_u64_max(0xffffffffffffffffn), 1n);
    assertEq(instance.exports.zipped(), 36);
    assertEq(instance.exports.no_capture(), 3);
  });

  test('codegen: match lowers dense patterns to br_table and sparse to if/else', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_match.utu',
      source: `
        lib {
          fn dense_pick(x: I32) I32 {
            return match x {
              0 => 10,
              1 => 20,
              2 => 30,
              ~> 99,
            };
          }
          fn sparse_pick(x: I32) I32 {
            return match x {
              0   => 1,
              100 => 2,
              ~> 0,
            };
          }
        }
      `,
    });
    assertEq(instance.exports.dense_pick(0), 10);
    assertEq(instance.exports.dense_pick(1), 20);
    assertEq(instance.exports.dense_pick(2), 30);
    assertEq(instance.exports.dense_pick(7), 99);
    assertEq(instance.exports.sparse_pick(0), 1);
    assertEq(instance.exports.sparse_pick(100), 2);
    assertEq(instance.exports.sparse_pick(50), 0);
  });

  test('codegen: Bool match patterns lower to integer constants', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_bool_match.utu',
      source: `
        lib {
          fn pick(flag: Bool) I32 {
            return match flag { true => 11, false => 22, ~> 33, };
          }
        }
      `,
    });
    assertEq(instance.exports.pick(1), 11);
    assertEq(instance.exports.pick(0), 22);
  });

  test('codegen: sparse I64 match preserves full-width arm patterns', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_match_i64.utu',
      source: `
        lib {
          fn dense64(x: I64) I32 {
            return match x {
              0 => 10,
              1 => 20,
              2 => 30,
              ~> 99,
            };
          }
          fn pick64(x: I64) I32 {
            return match x {
              0 => 1,
              4294967296 => 2,
              ~> 0,
            };
          }
        }
      `,
    });
    assertEq(instance.exports.dense64(0n), 10);
    assertEq(instance.exports.dense64(1n), 20);
    assertEq(instance.exports.dense64(2n), 30);
    assertEq(instance.exports.dense64(3n), 99);
    assertEq(instance.exports.pick64(0n), 1);
    assertEq(instance.exports.pick64(4294967296n), 2);
    assertEq(instance.exports.pick64(1n), 0);
  });

  test('codegen: F32/F64 match lowers dense and sparse float patterns', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_match_float.utu',
      source: `
        lib {
          fn dense32(x: F32) I32 {
            return match x {
              0.0 => 10,
              1.0 => 20,
              ~> 99,
            };
          }
          fn sparse32(x: F32) I32 {
            return match x {
              0.0 => 1,
              100.5 => 2,
              ~> 0,
            };
          }
          fn dense64(x: F64) I32 {
            return match x {
              0.0 => 10,
              1.0 => 20,
              ~> 99,
            };
          }
          fn sparse64(x: F64) I32 {
            return match x {
              0.0 => 1,
              100.5 => 2,
              ~> 0,
            };
          }
        }
      `,
    });
    assertEq(instance.exports.dense32(0), 10);
    assertEq(instance.exports.dense32(1), 20);
    assertEq(instance.exports.dense32(2), 99);
    assertEq(instance.exports.sparse32(0), 1);
    assertEq(instance.exports.sparse32(100.5), 2);
    assertEq(instance.exports.sparse32(1), 0);
    assertEq(instance.exports.dense64(0), 10);
    assertEq(instance.exports.dense64(1), 20);
    assertEq(instance.exports.dense64(2), 99);
    assertEq(instance.exports.sparse64(0), 1);
    assertEq(instance.exports.sparse64(100.5), 2);
    assertEq(instance.exports.sparse64(1), 0);
  });

  test('codegen: @es value import runs through real wasm imports', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'es_value_import.utu',
      source: `
        let lucky: I32 = @es/\\41\\/;
        lib {
          fn get_lucky() I32 { return lucky; }
        }
      `,
    });
    assertEq(instance.exports.get_lucky(), 41);
  });

  test('codegen: @es function import runs through real wasm imports', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'es_function_import.utu',
      source: `
        let add: fun(I32, I32) I32 = @es/\\(a, b) => a + b\\/;
        lib {
          fn sum(a: I32, b: I32) I32 { return add(a, b); }
        }
      `,
    });
    assertEq(instance.exports.sum(3, 4), 7);
  });

  // `@es` bodies are evaluated as exports of a generated ES module, which is the
  // only scope where `import` and top-level `await` are legal. Under the old
  // `new Function` evaluation this program could not be expressed at all. A
  // `node:` builtin stands in for an npm package so the test needs no fixture.
  test('codegen: @es import pulls a real module into a wasm import', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'es_module_import.utu',
      source: `
        let join: fun(Str, Str) Str = @es/\\ (await import('node:path')).join \\/;
        let sep: Str = @es/\\ (await import('node:path')).sep \\/;
        lib {
          fn joined() Str { return join("a", "b"); }
          fn separator() Str { return sep; }
        }
      `,
    });
    assertEq(instance.exports.joined(), 'a/b');
    assertEq(instance.exports.separator(), '/');
  });

  // The preferred spelling: leading `import` declarations are hoisted to the top
  // of the generated glue module. A named import is what lets a bundler shake
  // unused members out of the package — the `(await import('pkg')).x` form pulls
  // in the whole namespace instead. See docs/compiler/minification.md.
  test('codegen: @es hoists leading import declarations out of the body', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'es_named_import.utu',
      source: `
        let join: fun(Str, Str) Str =
            @es/\\ import { join } from 'node:path'; (a, b) => join(a, b) \\/;
        let sep: Str = @es/\\ import { sep } from 'node:path'; sep \\/;
        lib {
          fn joined() Str { return join("a", "b"); }
          fn separator() Str { return sep; }
        }
      `,
    });
    assertEq(instance.exports.joined(), 'a/b');
    assertEq(instance.exports.separator(), '/');
  });

  // Codegen already drops unused `@es` bindings from the wasm; this pins that the
  // glue module drops them too, so a dead binding costs no bytes and loads no
  // package at runtime.
  test('codegen: unused @es bindings are dropped from the glue module', async () => {
    const { glueModuleSource, liveGlueFields } = await import('../src/runtime/host-imports.js');
    const spec = {
      es: {
        __es_0: `import { basename } from 'node:path'; (p) => basename(p)`,
        __es_1: `import { extname } from 'node:path'; (p) => extname(p)`,
      },
    };
    const all = glueModuleSource(spec);
    assert(all.includes('__es_0') && all.includes('__es_1'), 'unfiltered glue should carry both');

    const kept = glueModuleSource(spec, new Set(['__es_0']));
    assert(kept.includes('__es_0'), 'live binding must survive');
    assert(!kept.includes('__es_1'), 'dead binding must be dropped from the glue');
    assertEq(glueModuleSource(spec, new Set()), '');
    assert(typeof liveGlueFields === 'function', 'liveGlueFields should be exported');
  });

  test('codegen: @es string import composes with lowered strings', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'es_string_import.utu',
      source: `
        let cat: fun(Str, Str) Str = @es/\\(a, b) => a + b\\/;
        lib {
          fn greet() Str { return cat("hi ", "there"); }
        }
      `,
    });
    assertEq(instance.exports.greet(), 'hi there');
  });

  test('codegen: @es without typed let stays diagnostic-only', async ({ ROOT }) => {
    const compiler = await makeCompiler({ ROOT, target: 'analysis' });
    await withTempUtu(ROOT, 'es_missing_type.utu', `
      lib {
        fn bad() I32 { return @es/\\41\\/; }
      }
    `, async (file) => {
      const doc = await compiler.compileFile(file);
      const err = doc.diagnostics.find(diagnostic => diagnostic.kind === 'invalid-dsl-usage');
      assert(err?.message.includes('typed let'), 'expected @es diagnostic');
    });
  });

  test('codegen: fun values are real wasm function references', async ({ ROOT }) => {
    const { instance, doc } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_fun_ptr.utu',
      source: `
        lib {
          fn double(x: I32) I32 { return x * 2; }
          fn triple(x: I32) I32 { return x * 3; }
          fn apply(pick: Bool, n: I32) I32 {
            let f: fun(I32) I32 = double;
            let g: fun(I32) I32 = triple;
            return if pick { f(n); } else { g(n); };
          }
        }
      `,
    });
    assertEq(instance.exports.apply(1, 5), 10);
    assertEq(instance.exports.apply(0, 5), 15);
    // A `fun` is a typed function reference, not a table index: ref.func to
    // produce it, call_ref to call it, and no table anywhere.
    const { printWat } = await import('../src/selfhost/wat.js');
    const wat = await printWat(doc.wasm);
    assert(/ref\.func/.test(wat), 'expected fun values to lower to ref.func');
    assert(/call_ref/.test(wat), 'expected fun calls to lower to call_ref');
    assert(!/call_indirect|\(table /.test(wat), 'a fun must not go through a function table');
  });

  test('codegen: closures run with captured scalars and GC references', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_closures.utu',
      source: `
        struct Box:
          | v : I32
        lib {
          fn double(x: I32) I32 { return x * 2; }
          fn scalar_capture(n: I32) I32 {
            let f: cl(I32) I32 = cl(x) { return x * n; };
            return f(3);
          }
          fn gc_capture(n: I32) I32 {
            let b: Box = Box { v: 10 };
            let f: cl(I32) I32 = cl(x) { return x + b.v + n; };
            return f(1);
          }
          fn nested(m: I32) I32 {
            let outer: cl(I32) I32 = cl(x) {
              let inner: cl(I32) I32 = cl(y) { return y + m; };
              return inner(x);
            };
            return outer(5);
          }
          fn zero_arg() I32 {
            let t: cl() I32 = cl() { return 99; };
            return t();
          }
          fn decayed(n: I32) I32 {
            let c: cl(I32) I32 = double;
            return c(n);
          }
        }
      `,
    });
    assertEq(instance.exports.scalar_capture(7), 21);
    assertEq(instance.exports.gc_capture(4), 15);
    assertEq(instance.exports.nested(4), 9, 'inner closure must see a capture threaded through the outer one');
    assertEq(instance.exports.zero_arg(), 99);
    assertEq(instance.exports.decayed(4), 8, 'a fun decays to a cl with an empty environment');
  });

  test('codegen: closures observe reassigned captures; untouched captures stay copies', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_closure_modes.utu',
      source: `
        struct Counter:
          | n : I32
        lib {
          fn capture_modes() I32 {
            let base: I32 = 100;
            let c: Counter = Counter { n: 1 };
            let read: cl() I32 = cl() { return base + c.n; };
            base = 999;
            c.n = 5;
            return read();
          }
          fn counter() I32 {
            let count: I32 = 0;
            let bump = cl() Void { count = count + 1; };
            bump(); bump(); bump();
            return count;
          }
          fn loop_capture() I32 {
            let i: I32 = 0;
            let last = cl() I32 { return i; };
            while (i < 4) { i = i + 1; };
            return last();
          }
        }
      `,
    });
    // 999, not 100: base is reassigned after capture, so it lives in a shared
    // cell. 5, not 1: the Counter reference is shared as always.
    assertEq(instance.exports.capture_modes(), 1004);
    assertEq(instance.exports.counter(), 3);
    assertEq(instance.exports.loop_capture(), 4);
  });

  test('stdlib: numeric conversions are single instructions with saturating float → int', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'stdlib_conversions.utu', source: `
      lib {
        fn widen(i: I32) F64 { return i.f64(); }
        fn narrow(f: F64) I32 { return f.i32(); }
        fn unsigned(f: F64) F64 { return f.u32().f64(); }
        fn wide(i: I32) F64 { return i.i64().f64(); }
        fn single(f: F64) F64 { return f.f32().f64(); }
        fn wrap(n: F64) I32 { return n.i64().i32(); }
      }
    ` });
    const e = instance.exports;
    assertEq(e.widen(-7), -7); assertEq(e.narrow(2.9), 2); assertEq(e.narrow(-2.9), -2);
    assertEq(e.narrow(NaN), 0); assertEq(e.narrow(1e20), 2147483647);
    assertEq(e.unsigned(-1.5), 0); assertEq(e.wide(-3), -3);
    assertEq(e.single(0.1), Math.fround(0.1)); assertEq(e.wrap(4294967297), 1);
  });

  test('typing: integer literals adopt float types from context', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'int_literal_floats.utu', source: `
      fn half(x: F64) F64 { return x / 2; }
      lib {
        fn run() F64 { let a: F64 = 3; let b: F64 = 1.5; return half(10) + a + 2 * b + b * 2; }
        fn single() F32 { let x: F32 = 4; return x; }
        fn still_int() I32 { let n = 5; return n; }
      }
    ` });
    assertEq(instance.exports.run(), 14); assertEq(instance.exports.single(), 4); assertEq(instance.exports.still_int(), 5);
  });

  test('codegen: array literals are array.new_fixed with inferred or declared element types', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'array_literals.utu', source: `
      struct P:
        | v: I32
      fn total(xs: Array[I32]) I32 { let t = 0; for (0..<xs.len()) |i| { t += xs[i]; }; return t; }
      lib {
        fn literals() I32 { let xs = [1, 2, 3]; return total(xs) + total([10, 20]); }
        fn floats() F64 { let x: F64 = 1.5; let mixed = [x, 2]; let typed: Array[F64] = [1, 2.5]; return mixed[1] + typed[0]; }
        fn locals() I32 { let a = 4; let xs = [a, a, 1]; return xs[0] + xs[2]; }
        fn structs() I32 { let p = P { v: 5 }; let ps = [p, P { v: 6 }, null]; return promote ps[1] { |q| => q.v + ps.len(), ~> 0, }; }
        fn nested() I32 { let grid = [[1, 2], [3, 4, 5]]; return grid[1][2] + grid.len(); }
        fn strings() I32 { let names = ["a", "bb"]; return names[1].len(); }
        fn empty() I32 { let none = []; return none.len(); }
        fn from_use() F64 { let xs = []; let t: F64 = 0.0; let ys = sum(xs); xs = [1.5, 2.5]; return xs[1] + ys; }
      }
      fn sum(xs: Array[F64]) F64 { let t: F64 = 0.0; for (0..<xs.len()) |i| { t += xs[i]; }; return t; }
    ` });
    const e = instance.exports;
    assertEq(e.literals(), 36); assertEq(e.floats(), 3); assertEq(e.locals(), 5);
    assertEq(e.structs(), 9); assertEq(e.nested(), 7); assertEq(e.strings(), 2);
    assertEq(e.empty(), 0); assertEq(e.from_use(), 2.5);
  });

  test('codegen: recursive closures, captured promote bindings, orelse fatal and loop bodies with values', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'web_friction.utu', source: `
      struct P:
        | v: I32
      fn find(ok: Bool) ?P { return if ok { P { v: 7 }; } else { null; }; }
      fn keep(p: P) P { return p; }
      lib {
        fn factorial(n: I32) I32 { let fact = cl(k: I32) I32 { return if k <= 1 { 1; } else { k * fact(k - 1); }; }; return fact(n); }
        fn countdown() I32 { let calls = 0; let tick = cl(k: I32) Void { calls += 1; if k > 0 { tick(k - 1); }; }; tick(4); return calls; }
        fn captured() I32 { return promote find(true) { |p| => { let read = cl() I32 { return p.v; }; read(); }, ~> 0, }; }
        fn required() I32 { let p = find(true) orelse fatal; return p.v; }
        fn scaled(i: I32) F64 { let y = 16 + i.f64() * 40; return y + 14; }
        fn loop_values() I32 { let last = P { v: 0 }; for (0..<3) |i| { keep(last); }; while (last.v < 2) { last.v += 1; keep(last); }; return last.v; }
      }
    ` });
    const e = instance.exports;
    assertEq(e.factorial(5), 120); assertEq(e.countdown(), 5); assertEq(e.captured(), 7);
    assertEq(e.required(), 7); assertEq(e.scaled(2), 110); assertEq(e.loop_values(), 2);
  });

  test('codegen: multiline string literals drop their line markers', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'multiline_strings.utu', source: [
      'lib {',
      '  fn text() Str {',
      '    let s =',
      '      \\\\{"quoted": true}',
      '      \\\\second line',
      '    ;',
      '    return s;',
      '  }',
      '}',
    ].join('\n') });
    assertEq(instance.exports.text(), '{"quoted": true}\nsecond line');
  });

  test('syntax: ?. is null, and the rest of its chain does not run, unless every link is present', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'optional_chains.utu', source: `
      struct P:
        | v: I32
        | next: ?P
      fn find(ok: Bool) ?P { return if ok { P { v: 1, next: P { v: 2, next: null } }; } else { null; }; }
      fn bump(p: P) Void { p.v += 1; }
      lib {
        fn run() I32 {
          let p = find(true);
          let q = find(false);
          p?.v = 10;
          q?.v = 5;
          p?.next?.v = 7;
          p?.next?.next?.v = 99;
          p?.next?.v += 100;
          return promote p { |x| => { bump(x); x.v + (x.next orelse fatal).v; }, ~> 0, };
        }
      }
    ` });
    assertEq(instance.exports.run(), 118);
    const values = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'optional_values.utu', source: `
      struct P:
        | v: I32
        | name: Str
        | next: ?P
        | tag: ?Str
      let ran: I32 = 0
      fn count() I32 { ran += 1; return ran }
      fn P.add |p| (k: I32) I32 => p.v + k
      fn P.after |p| () ?P => p.next
      fn P.up |p| () Void { p.v += 1 }
      fn show(x: ?I32) Str => promote x { |v| => v.str(), ~> "-", }
      fn name_of(p: P) ?Str { return p.next?.name }
      lib {
        fn run() Str {
          let b = P { v: 2, name: "b", next: null, tag: "t" }
          let a = P { v: 1, name: "a", next: b, tag: null }
          let out = show(a.next?.v) + show(b.next?.v) + (a.next?.name orelse "none") + (b.next?.name orelse "none")
          out += show(a.next?.next?.v) + (a.next?.tag orelse "x") + (name_of(a) orelse "?") + (name_of(b) orelse "?")
          let skipped = b.next?.add(count())
          let called = a.next?.add(count())
          out += show(skipped) + show(called) + show(a.next?.name.len()) + show(a.tag?.len())
          let x: ?I32 = 9
          x = b.next?.v
          out += show(x)
          a.next?.after()?.up()
          a.next?.up()
          b.next?.v = count()
          let n: ?I32 = 7
          return out + b.v.str() + ran.str() + (n?.str() orelse "none") + (if a.next?.after() == null { "end" } else { "" })
        }
      }
    ` });
    assertEq(values.instance.exports.run(), '2-bnone-tb?-31--317end');
    for (const body of ['let x: I32 = p?.v;', 'return take(p?.v);', 'return p?.v;']) {
      const doc = await (await makeCompiler({ ROOT, target: 'normal' })).compileFile(await (async () => {
        const fs = await import('node:fs/promises'); const path = await import('node:path');
        const file = path.join(testTmp(ROOT), 'optional_not_unwrapped.utu');
        await fs.mkdir(path.dirname(file), { recursive: true });
        await fs.writeFile(file, `struct P:
  | v: I32
fn take(v: I32) I32 { return v; }
fn g(p: ?P) I32 { ${body} }
lib { fn run() I32 { return 0; } }`);
        return file;
      })());
      assert(doc.diagnostics.some(diagnostic => /\?I32/.test(diagnostic.message)), body);
    }
  });

  test('codegen: captures read the value before closure creation', async ({ ROOT }) => {
    const source = (extra) => `lib { fn run() I32 { let base: I32 = 7; let read = cl() I32 { return base; }; ${extra} return read(); } }`;
    const plain = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'codegen_plain_capture.utu', source: source('') });
    const before = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'codegen_early_write.utu',
      source: `lib { fn run() I32 { let base: I32 = 1; base = 7; let read = cl() I32 { return base; }; return read(); } }` });
    assertEq(plain.instance.exports.run(), 7);
    assertEq(before.instance.exports.run(), 7);
  });

  test('codegen: fun decays to cl in every declared-type position', async ({ ROOT }) => {
    // Decay and literal typing both need "where does a declared type meet a
    // value?". They each grew their own list and the lists disagreed: decay
    // covered let/global/arguments but not return position, struct fields, or
    // assignment, so these three typechecked and then crashed the backend.
    // Both now read the one enumeration in type-contexts.js.
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_decay_positions.utu',
      source: `
        struct Holder:
          | cb : cl(I32) I32
        lib {
          fn double(x: I32) I32 { return x * 2; }
          fn from_return() cl(I32) I32 { return double; }
          fn from_field() Holder { return Holder { cb: double }; }
          fn from_assign() I32 {
            let c: cl(I32) I32 = cl(x) { return x; };
            c = double;
            return c(21);
          }
        }
      `,
    });
    assertEq(typeof instance.exports.from_return(), 'function', 'a returned cl is a JS function');
    assertEq(instance.exports.from_return()(4), 8);
    assert(instance.exports.from_field() != null, 'a cl stored in a struct field round-trips');
    assertEq(instance.exports.from_assign(), 42);
  });

  test('codegen: a utu closure is callable from JS as a plain function', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_closure_js.utu',
      source: `
        let js_apply: fun(cl(I32) I32, I32) I32 = @es/\\ (f, v) => f(v) \\/;
        let js_twice: fun(cl(I32) I32, I32) I32 = @es/\\ (f, v) => f(f(v)) \\/;
        lib {
          fn to_js(n: I32) I32 {
            let f: cl(I32) I32 = cl(x) { return x * n; };
            return js_apply(f, 5);
          }
          fn to_js_twice(n: I32) I32 {
            let f: cl(I32) I32 = cl(x) { return x + n; };
            return js_twice(f, 0);
          }
        }
      `,
    });
    assertEq(instance.exports.to_js(3), 15, 'JS must be able to invoke a utu closure directly');
    assertEq(instance.exports.to_js_twice(3), 6, 'captures survive repeated invocation from JS');
  });

  test('codegen: multi-argument closure types survive type-list splitting', async ({ ROOT }) => {
    // `cl(I32, I32) I32` nested inside a `fun(...)` parameter list — splitting
    // the outer list on commas without tracking brackets truncates it to
    // "cl(I32".
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_closure_multi.utu',
      source: `
        let js_call2: fun(cl(I32, I32) I32, I32, I32) I32 = @es/\\ (f, a, b) => f(a, b) \\/;
        lib {
          fn run(a: I32, b: I32) I32 {
            let f: cl(I32, I32) I32 = cl(x, y) { return x + y; };
            return js_call2(f, a, b);
          }
        }
      `,
    });
    assertEq(instance.exports.run(3, 4), 7);
  });

  test('codegen: test blocks run as wasm and asserts trap on failure', async ({ ROOT }) => {
    const { instantiateNode } = await import('../src/selfhost/node.js');
    const compiler = await makeCompiler({ ROOT, target: 'test' });
    await withTempUtu(ROOT, 'codegen_test_target.utu', `
      fn add(a: I32, b: I32) I32 { return a + b; }
      test "passes" { assert add(2, 2) == 4; }
      test "fails" { assert add(2, 2) == 5; }
    `, async (file) => {
      const doc = await compiler.compileFile(file);
      assertNoErrors(doc);
      const { exports } = await instantiateNode(doc.wasm, doc.spec, { root: ROOT });
      // The test target exports each `test` block so a host runner can call it.
      assert(typeof exports.__test_0 === 'function', 'expected test blocks to be exported');
      exports.__test_0();
      let trapped = false;
      try { exports.__test_1(); } catch { trapped = true; }
      assert(trapped, 'a failing assert must trap');
    });
  });

  test('codegen: a Promise crosses to JS as a real promise', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_promise_value.utu',
      source: `
        let make: fun(Str) Promise[Str] = @es/\\ (u) => Promise.resolve("body:" + u) \\/;
        lib { fn get(u: Str) Promise[Str] { return make(u); } }
      `,
    });
    const p = instance.exports.get('/x');
    assertEq(typeof p.then, 'function', 'Promise[T] must be an actual JS promise');
    assertEq(await p, 'body:/x');
  });

  test('codegen: .then runs a utu closure as the JS callback', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_promise_then.utu',
      source: `
        let later: fun(I32) Promise[I32] = @es/\\ (v) => Promise.resolve(v * 2) \\/;
        let record: fun(I32) Void = @es/\\ (v) => { globalThis.__utu_seen = v; } \\/;
        let seen: fun() I32 = @es/\\ () => globalThis.__utu_seen ?? -1 \\/;
        lib {
          fn subscribe(n: I32) Void { later(n).then(cl(v) { return record(v); }); }
          fn observed() I32 { return seen(); }
        }
      `,
    });
    instance.exports.subscribe(21);
    await new Promise(resolve => setTimeout(resolve, 20));
    assertEq(instance.exports.observed(), 42);
  });

  test('codegen: await suspends the wasm stack via JSPI', async ({ ROOT }) => {
    if (typeof WebAssembly.Suspending !== 'function') return; // host without JSPI
    const { doc, instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_await.utu',
      source: `
        let later: fun(I32) Promise[I32] =
          @es/\\ (v) => new Promise(r => setTimeout(() => r(v * 2), 5)) \\/;
        lib {
          fn compute(n: I32) I32 {
            let doubled: I32 = await later(n);
            return doubled + 1;
          }
        }
      `,
    });
    const spec = doc.spec.promises;
    assert(spec.awaits.length > 0, 'await must record a host suspension import');
    assert(spec.asyncExports.includes('compute'), 'an export that awaits must be promisified');
    // A real timer elapses inside the wasm frame — straight-line utu code,
    // suspended and resumed by the host with no CPS transform in the compiler.
    assertEq(await instance.exports.compute(20), 41);
  });

  test('examples: every examples/working program compiles and executes', async ({ ROOT }) => {
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const { instantiateNode } = await import('../src/selfhost/node.js');
    const compiler = await makeCompiler({ ROOT, target: 'normal' });
    const expected = new Map([
      ['hello.utu', 42],
      ['arrays_and_for.utu', 140],
      ['structs.utu', 25],
      ['strings.utu', 'hello from utu'],
      ['closures.utu', 42],
    ]);
    for (const [name, value] of expected) {
      const file = path.join(ROOT, 'examples', 'working', name);
      const doc = await compiler.compileFile(file);
      assertNoErrors(doc);
      const { exports } = await instantiateNode(doc.wasm, doc.spec, { root: ROOT });
      // main prints its result.
      const printed = [];
      const log = console.log;
      console.log = (...args) => printed.push(args.join(' '));
      try { await exports.main(); } finally { console.log = log; }
      assertEq(printed.join('\n'), String(value), `${name} printed the wrong result`);
    }
    const entries = (await fs.readdir(path.join(ROOT, 'examples', 'working')))
      .filter(name => name.endsWith('.utu')).sort();
    assertEq(entries.join(','), [...expected.keys()].sort().join(','), 'every guaranteed working example needs an execution expectation');
  });

  test('codegen: @es CI examples compile cleanly', async ({ ROOT }) => {
    const compiler = await makeCompiler({ ROOT, target: 'normal' });
    // These @es-bearing examples compile cleanly with the currently supported
    // surface. The other @es examples exercise pre-existing gaps unrelated to
    // the import DSL itself: pipe placeholder arity in string_roundtrip,
    // I64-vs-I32 literal defaults in imports_exports, ref.is_null syntax in
    // import_values, F32 literal defaults in codegen_structs, and unsupported
    // syntax in codegen_composition.
    const files = [
      'examples/ci/codegen_jsgen.utu',
      'examples/ci/codegen_globals.utu',
      'examples/ci/codegen_match.utu',
      'examples/ci/node_builtin_imports.utu',
    ];
    for (const rel of files) {
      const doc = await compiler.compileFile(`${ROOT}/${rel}`);
      assertNoErrors(doc);
    }
  });

  // Salvaged from stage -1's compiler-quality-tests: closure hygiene, the
  // closure runtime ABI, and dead-code size.
  for (const [name, source, expected] of [
    ['parameter', 'let n: I32 = 5; let f: cl(I32) I32 = cl(__env) { return n + __env; }; return f(7);', 12],
    ['local', 'let n: I32 = 5; let f: cl() I32 = cl() { let __env: I32 = 7; return n + __env; }; return f();', 12],
    ['capture', 'let __env: I32 = 5; let f: cl() I32 = cl() { return __env; }; return f();', 5],
    ['shadow', 'let n: I32 = 5; let f: cl(I32) I32 = cl(n) { return n + 1; }; return f(7);', 8],
    ['nested', 'let n: I32 = 5; let f: cl(I32) I32 = cl(__env) { let g: cl(I32) I32 = cl(__env0) { return n + __env + __env0; }; return g(3); }; return f(7);', 15],
    ['function name', 'let n: I32 = 5; let f: cl() I32 = cl() { return n + __closure0(); }; return f();', 35],
  ]) {
    test(`codegen: closure environments do not shadow a user ${name}`, async ({ ROOT }) => {
      const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: `closure_hygiene_${name.replace(' ', '_')}.utu`,
        source: `fn __closure0() I32 { return 30; }
lib { fn run() I32 { ${source} } }` });
      assertEq(instance.exports.run(), expected);
    });
  }

  test('codegen: closures use the JS closure runtime; fun references need none', async ({ ROOT }) => {
    const imported = wasm => WebAssembly.Module.imports(new WebAssembly.Module(wasm)).map(i => `${i.module}.${i.name}`);
    const closures = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'closure_js_abi.utu', source: `lib {
      fn run(n: I32) I32 { let f: cl(I32) I32 = cl(x) { return x + n; }; return f(7); }
      fn callback(n: I32) cl(I32) I32 { return cl(x) { return x + n; }; }
    }` });
    const names = imported(closures.doc.wasm);
    assert(names.includes('utu.closure_new') && names.some(n => n.startsWith('utu.closure_call_')), names.join(', '));
    assertEq(closures.instance.exports.run(5), 12);
    const callback = closures.instance.exports.callback(5);
    assertEq(typeof callback, 'function');
    assertEq([1, 2, 3].map(callback).join(','), '6,7,8');
    const funs = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'fun_abi.utu', source: `fn inc(n: I32) I32 { return n + 1; }
      lib { fn run(n: I32) I32 { let f: fun(I32) I32 = inc; return f(n); } }` });
    assert(!imported(funs.doc.wasm).some(n => n.includes('closure_')), imported(funs.doc.wasm).join(', '));
    assertEq(funs.instance.exports.run(5), 6);
  });

  test('codegen: unused functions and closures add no shipped Wasm bytes', async ({ ROOT }) => {
    const compiler = await makeCompiler({ ROOT, target: 'normal' });
    const bytes = source => withTempUtu(ROOT, 'dead_code_size.utu', source, async file => {
      const result = await compiler.compileFile(file);
      assertNoErrors(result);
      return Buffer.from(result.wasm).toString('hex');
    });
    const base = 'lib { fn answer() I32 { return 42; } }';
    assertEq(await bytes(`${base} fn unused(n: I32) I32 { let f: cl(I32) I32 = cl(x) { return x + n; }; return f(1); }`), await bytes(base));
  });

  test('codegen: module host bindings coexist with intrinsic type methods; void tails keep effects', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'module_host_void_tail.utu', source: String.raw`
      mod Host { let twice: fun(F64) F64 = @es/\ n => n * 2 \/; }
      struct Cell: | value: I32
      fn update(cell: Cell) Void { cell.value = 42; cell.value.str(); }
      lib {
        fn host() F64 { return Host.twice(F64.sqrt(441.0)); }
        fn tail() I32 { let c: Cell = Cell { value: 0 }; update(c); return c.value; }
      }
    ` });
    assertEq(instance.exports.host(), 42);
    assertEq(instance.exports.tail(), 42);
  });

  // Salvaged from stage -1's parser-analysis-tests: programs that must check cleanly.
  test('analysis: valid programs report no diagnostics', async ({ ROOT }) => {
    const { selfhostDiagnostics } = await import('./test-harness.mjs');
    for (const source of [
      'fn add(a: I32, b: I32) I32 { return a + b; }\ntest "adds" {\n  assert add(2, 2) == 4;\n}',
      'bench "counter" {\n  let total: I32 = 0;\n  measure { total += 1; }\n}',
      'struct Pt:\n  | x : F32\nfn takes64(v: I64) I64 { return v; }\nfn wide() I64 {\n  let a: I64 = 0;\n  let b: F32 = 1.0;\n  let c: U32 = 7;\n  let p: Pt = Pt { x: 2.0 };\n  return takes64(41);\n}',
      'lib {\n  fn spin() I32 {\n    let i: I32 = 0;\n    while () { i += 1; if i == 3 { return i; }; };\n    return i;\n  }\n}',
      'fn double(x: I32) I32 { return x * 2; }\nlib { fn run() I32 { return double(2) + double(3); } }',
      'lib {\n  fn clamp(x: I32, lo: I32, hi: I32) I32 { return x + lo + hi; }\n  fn lead(x: I32) I32 { return clamp(x, 1, 10); }\n  fn mid(x: I32) I32 { return clamp(0, x, 10); }\n}',
      'struct Box:\n  | v : I64\nfn Box.set64 |self| (n: I64) Void { self.v = n; }\nlib { fn go(b: Box) Void { b.set64(7); } }',
      'lib {\n  fn double(x: I32) I32 { return x * 2; }\n  fn ok() I32 { let c: cl(I32) I32 = double; return c(1); }\n}',
    ]) {
      const diagnostics = await selfhostDiagnostics({ ROOT, name: 'valid_program.utu', source });
      assertEq(diagnostics.length, 0, `${source}\n  got ${diagnostics.map(d => `${d.kind}: ${d.message}`).join('; ')}`);
    }
  });
}
