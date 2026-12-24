import { compileAndInstantiate, withTempUtu } from './test-harness.mjs';

export function registerCodegenHeapTests({ test, assert, assertEq, assertNoErrors, makeCompiler }) {
  test('codegen: protocols dispatch across struct and enum implementors', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({
      ROOT,
      makeCompiler,
      assertNoErrors,
      name: 'codegen_protocol_dispatch.utu',
      source: `
        proto Score:
          | score(I32) I32
        struct Point[Score]:
          | value : I32
        tag enum Item[Score]:
          | Bonus { value: I32 }
        fn Score[Point].score |self| (bonus: I32) I32 { return self.value + bonus; }
        fn Score[Bonus].score |self| (bonus: I32) I32 { return self.value * 2 + bonus; }
        fn total(values: Array[Score]) I32 {
          let out: I32 = 0;
          for (0..<values.len()) |i| { out += values[i].score(1); };
          return out;
        }
        lib { fn run() I32 {
          let values: Array[Score] = Array[Score].new(2, Point { value: 0 });
          values[0] = Point { value: 3 };
          values[1] = Bonus { value: 4 };
          return total(values);
        } }
      `,
    });
    assertEq(instance.exports.run(), 13);
  });

  test('codegen: WasmGC arrays support fill, indexing, mutation, and nested loops', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'codegen_arrays_nested.utu', source: `
      lib {
        fn count_primes(n: I32) I32 {
          let flags: Array[I32] = Array[I32].new(n, 1);
          flags[0] = 0;
          flags[1] = 0;
          let p: I32 = 2;
          while (p * p < n) {
            if flags[p] == 1 {
              let j: I32 = p * p;
              while (j < n) { flags[j] = 0; j = j + p; };
            };
            p = p + 1;
          };
          let i: I32 = 2;
          let count: I32 = 0;
          while (i < n) { count = count + flags[i]; i = i + 1; };
          return count;
        }
      }
    ` });
    assertEq(instance.exports.count_primes(100), 25);
  });

  test('codegen: struct round-trip — define, construct, read field, return', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'codegen_struct.utu', source: `
      struct Point:
        | x : I32
        | y : I32
      lib {
        fn make_x(a: I32, b: I32) I32 {
          let p: Point = Point { x: a, y: b };
          return p.x;
        }
        fn make_y(a: I32, b: I32) I32 {
          let p: Point = Point { x: a, y: b };
          return p.y;
        }
        fn swapped(a: I32, b: I32) I32 {
          let p: Point = Point { y: b, x: a };
          return p.x + p.y;
        }
      }
    ` });
    assertEq(instance.exports.make_x(7, 9), 7);
    assertEq(instance.exports.make_y(7, 9), 9);
    assertEq(instance.exports.swapped(3, 5), 8);
  });

  test('codegen: nested struct fields round-trip through struct.new/get', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'codegen_nested_struct.utu', source: `
      struct Point:
        | x : I32
        | y : I32
      struct Line:
        | start : Point
        | end : Point
      lib {
        fn dx(ax: I32, ay: I32, bx: I32, by: I32) I32 {
          let l: Line = Line {
            start: Point { x: ax, y: ay },
            end: Point { x: bx, y: by },
          };
          return l.end.x - l.start.x;
        }
      }
    ` });
    assertEq(instance.exports.dx(3, 4, 10, 20), 7);
  });

  test('codegen: struct field assignment lowers to struct.set', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'codegen_struct_set.utu', source: `
      struct Counter:
        | n : I32
      lib {
        fn bump_twice(start: I32) I32 {
          let c: Counter = Counter { n: start };
          c.n = c.n + 1;
          c.n = c.n + 1;
          return c.n;
        }
      }
    ` });
    assertEq(instance.exports.bump_twice(10), 12);
  });

  test('codegen: nested struct field assignment round-trips through cast + struct.set', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'codegen_nested_struct_set.utu', source: `
      struct Point:
        | x : I32
        | y : I32
      struct Line:
        | start : Point
        | end : Point
      lib {
        fn shift_start(ax: I32, ay: I32) I32 {
          let l: Line = Line {
            start: Point { x: ax, y: ay },
            end: Point { x: 0, y: 0 },
          };
          l.start.x = l.start.x + 5;
          return l.start.x;
        }
      }
    ` });
    assertEq(instance.exports.shift_start(7, 9), 12);
  });

  test('codegen: T.null lowers to ref.null and round-trips through promote', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'codegen_null_ref.utu', source: `
      struct Counter:
        | n : I32
      lib {
        fn maybe_counter(flag: Bool) ?Counter {
          return if flag { Counter { n: 41 }; } else { Counter.null; };
        }
        fn read_counter(flag: Bool) I32 {
          return promote maybe_counter(flag) {
            |c| => c.n + 1,
            ~> 0,
          };
        }
      }
    ` });
    assertEq(instance.exports.read_counter(true), 42);
    assertEq(instance.exports.read_counter(false), 0);
  });

  test('codegen: context-typed null literal lowers to ref.null', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'codegen_null_literal.utu', source: `
      struct Counter:
        | n : I32
      lib {
        fn from_let() I32 {
          let c: ?Counter = null;
          return promote c {
            |value| => value.n,
            ~> 7,
          };
        }
      }
    ` });
    assertEq(instance.exports.from_let(), 7);
  });

  test('codegen: branches that cannot meet are statements and a trailing let yields nothing', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'codegen_statement_branches.utu', source: `
      struct Point:
        | x : F64
      lib {
        fn branch(flag: Bool) F64 { if flag { F64.sqrt(1.0); } else { }; return 2.0; }
        fn option(p: ?Point) Void { promote p { |v| => F64.sqrt(v.x), ~> {}, }; }
        fn binding() Void { let unused: F64 = 3.0; }
      }
    ` });
    assertEq(instance.exports.branch(1), 2);
    instance.exports.option(null);
    instance.exports.binding();
  });

  test('codegen: bare null in an if branch adopts the nullable return type', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'codegen_null_branch.utu', source: `
      struct Counter:
        | n : I32
      lib {
        fn maybe(flag: Bool) ?Counter {
          return if flag { Counter { n: 9 }; } else { null; };
        }
        fn read(flag: Bool) I32 {
          return promote maybe(flag) {
            |value| => value.n,
            ~> 4,
          };
        }
      }
    ` });
    assertEq(instance.exports.read(true), 9);
    assertEq(instance.exports.read(false), 4);
  });

  test('codegen: nested promote lowers inner arms before cloning outer arms', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'codegen_nested_promote.utu', source: `
      struct Box:
        | n : I32
      lib {
        fn read(outer: Bool, inner: Bool) I32 {
          let a: ?Box = if outer { Box { n: 7 }; } else { null; };
          let b: ?Box = if inner { Box { n: 3 }; } else { null; };
          return promote a {
            |x| => promote b {
              |y| => x.n + y.n,
              ~> x.n,
            },
            ~> 0,
          };
        }
      }
    ` });
    assertEq(instance.exports.read(true, true), 10);
    assertEq(instance.exports.read(true, false), 7);
    assertEq(instance.exports.read(false, true), 0);
    assertEq(instance.exports.read(false, false), 0);
  });

  test('codegen: promote preserves a literal false fallback', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'codegen_promote_false.utu', source: `
      struct Counter:
        | n : I32
      lib {
        fn has_value(flag: Bool) Bool {
          let value: ?Counter = if flag { Counter { n: 1 }; } else { null; };
          return promote value {
            |counter| => true,
            ~> false,
          };
        }
      }
    ` });
    assertEq(instance.exports.has_value(true), true);
    assertEq(instance.exports.has_value(false), false);
  });

  test('compile: normal target executes promoted values and fallbacks', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors,
      name: 'lowered_promote_normal.utu', source: `
      struct Counter:
        | n : I32
      lib {
        fn maybe(flag: Bool) ?Counter {
          return if flag { Counter { n: 7 }; } else { Counter.null; };
        }
        fn unwrap(flag: Bool) I32 {
          return promote maybe(flag) { |c| => c.n, ~> 0, };
        }
      }
    ` });
    assertEq(instance.exports.unwrap(true), 7);
    assertEq(instance.exports.unwrap(false), 0);
  });

  test('codegen: implicit struct init &{} works when context type is known', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'codegen_implicit_init.utu', source: `
      struct Pair:
        | a : I32
        | b : I32
      lib {
        fn sum() I32 {
          let p: Pair = &{ a: 7, b: 8 };
          return p.a + p.b;
        }
      }
    ` });
    assertEq(instance.exports.sum(), 15);
  });

  test('codegen: orelse unwraps nullable refs and uses fallback on null', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'codegen_orelse.utu', source: `
      struct Counter:
        | n : I32
      lib {
        fn maybe_counter(flag: Bool) ?Counter {
          return if flag { Counter { n: 7 }; } else { Counter.null; };
        }
        fn pick(flag: Bool) I32 {
          let c: Counter = maybe_counter(flag) orelse Counter { n: 99 };
          return c.n;
        }
      }
    ` });
    assertEq(instance.exports.pick(true), 7);
    assertEq(instance.exports.pick(false), 99);
  });

  test('codegen: enum variant constructors lower as heap values with payload fields', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'codegen_variant_ctor.utu', source: `
      enum Shape:
        | Circle { radius: I32 }
      lib {
        fn radius() I32 {
          let c: Circle = Circle { radius: 7 };
          return c.radius;
        }
      }
    ` });
    assertEq(instance.exports.radius(), 7);
  });

  test('codegen: alt dispatches enum variants by rec shape and fallback', async ({ ROOT }) => {
    const { instance } = await compileAndInstantiate({ ROOT, makeCompiler, assertNoErrors, name: 'codegen_alt_dispatch.utu', source: `
      enum Shape:
        | Circle { radius: I32 }
        | Rect { width: I32, height: I32 }
        | Triangle { base: I32, height: I32, skew: I32 }
      lib {
        fn classify(shape: Shape) I32 {
          return alt shape {
            Circle => 7,
            ~> fallback(shape),
          };
        }
        fn fallback(shape: Shape) I32 {
          return alt shape {
            Rect => 12,
            Triangle => 9,
            ~> 0,
          };
        }
        fn circle() I32 { return classify(Circle { radius: 7 }); }
        fn rect() I32 { return classify(Rect { width: 3, height: 4 }); }
        fn triangle() I32 { return classify(Triangle { base: 5, height: 4, skew: 1 }); }
      }
    ` });
    assertEq(instance.exports.circle(), 7);
    assertEq(instance.exports.rect(), 12);
    assertEq(instance.exports.triangle(), 9);
  });
}
