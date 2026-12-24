---
name: writing-utu
description: Load before writing or reviewing any .utu code (programs, std, selfhost compiler, tests). Teaches idiomatic utu, not JS-shaped utu, the low-level parts (mem/vec, @ir, @wat, directives, operator overloads, std:Simd), and how to check it with the CLI. For Wutu sites (html { }, wn, @document CSS) also load writing-wutu.
---
# Writing idiomatic utu

Authority: what `bun cli/utu.mjs check FILE` accepts > `docs/language/*.md` > `selfhost/*.utu` > `std/*.utu` > `examples/`. Check every snippet you write.

## File shape

```utu
using console from std:console

struct Point:
    | x: F64
    | y: F64

enum Shape:
    | Circle { r: F64 }
    | Rect { w: F64, h: F64 }
    | Dot

fn Point.len |p| () F64 => F64.sqrt(p.x * p.x + p.y * p.y)

fn area(s: Shape) F64 => alt s {
    Circle |c| => F64.pi() * c.r * c.r,
    Rect |r| => r.w * r.h,
    ~> 0.0,
}

main {
    let p = Point { x: 3.0, y: 4.0 }
    console.log(p.len())
    let shapes = [Circle { r: 1.0 }, Rect { w: 2.0, h: 3.0 }, Dot]
    console.log(shapes map |s| { area(s) } sum)
}
```

- Statements end at a line break; `;` only joins two on one line. A long expression breaks after its operator (`let t = a -` then `b`): a line starting with `-` is a statement of its own, an error ("Nothing uses this value").
- `fn f(…) T => expr` for one-expression bodies; braced bodies need `return`, and every `fn` says its result: `fn go(n: I32) Void { … }`.
- Methods: `fn T.m |self| (args) R`. A fieldless variant of a plain `enum` is a value by its bare name: `Dot` (or `Shape.Dot`; a name two enums have needs its enum unless one is expected). An `enum(U8)`'s variants are always written with it: `Author.Bot`.
- `main { }` returns nothing (print with `console.log`). Functions JS calls go in `lib { fn … }`. One entry file has one of `main`, `lib`, `html`.
- Tests sit beside code:

```utu
fn clamp(x: I32, lo: I32, hi: I32) I32 => if x < lo { lo } else if x > hi { hi } else { x }

lib {
    fn score(a: I32, b: I32) I32 => clamp(a * b, 0, 100)
}

test "clamps" {
    assert score(20, 20) == 100
    assert score(-1, 3) == 0
}

bench "score" {
    let a = 20
    measure {
        let _ = score(a, a)
    }
}
```

- A `bench` runs its setup once and times its `measure { … }` block (required).

### Protocols and mods

```utu
using console from std:console

proto Named:
    | name() Str

struct Cat[Named]:
    | lives: I32

struct Dog[Named]:
    | good: Bool

fn Named[Cat].name |c| () Str => `cat with ${c.lives} lives`
fn Named[Dog].name |d| () Str => if d.good { "good dog" } else { "dog" }

mod geo {
    let unit: F64 = 1.0
    fn double(x: F64) F64 => x * 2.0
}

main {
    let pets: Array[Named] = [Cat { lives: 9 }, Dog { good: true }]
    for (pets) |p| console.log(p.name())
    console.log(geo.double(geo.unit))
}
```

- Files: a file's top-level names are its own; what another file uses is a `mod`. `lib.utu` holds `mod shapes { struct P: … fn double(n: I32) I32 => … }`, and `main.utu` writes `using shapes from "./lib.utu"`, then `shapes.double(2)`, `shapes.P { x: 1 }` (`using loose from …` of a plain fn is an error: "using imports a mod"). A library file has no `main`; its `test` blocks run with `utu test lib.utu`.
- A struct lists its protocols (`struct Cat[Named]:`); `Array[Named]` then dispatches. A protocol's methods list types, not names: `| deposit(F64) Void`; the implementation names them: `fn Account[Checking].deposit |c| (amount: F64) Void`. A `| get name : Str` member is met by a field of that name. A multi-line pipeline puts each stage with its capture at a line's start (`    map |x| { … }`).
- Generic types are mods: `mod Stack[T] { struct &: … fn &.push |s| (v: T) Void … }` (see docs/language/generics.md). A mod promoting a type is Capitalized, one promoting a function (`fn &(…)`) lowercase.
- A generic body is checked only for the types it is used with: call each of a library's generic functions in a `test` (`Box.bad is never checked` is that warning).
- One-statement loop bodies drop braces: `for (pets) |p| console.log(p.name())`.

## Idioms (JS-shaped → utu)

### Tagged data: enums + `alt`/`match`, not string kinds

JS-shaped: `{ kind: "num", value }` and `if (t.kind === "num")`.

```utu
using console from std:console

enum Token:
    | Num { value: I64 }
    | Word { text: Str }
    | End

enum(U8) Dir:
    | North
    | East
    | South
    | West

fn describe(t: Token) Str => alt t {
    Num |n| => `number ${n.value}`,
    Word |w| => `word ${w.text}`,
    ~> "end",
}

fn turn(d: Dir) Dir => Dir((d.i32() + 1) % Dir.count())

fn digit_name(n: I32) Str => match n {
    0 => "zero",
    1 => "one",
    2, 3 => "a few",
    ~> "many",
}

main {
    console.log(describe(Num { value: 42 }))
    console.log(describe(Token.End))
    console.log(Dir.name(turn(Dir.West)))
    console.log(digit_name(1))
}
```

- `alt` is for enums with data; `match` for numbers, Bool, integer enums (not strings). A plain enum has no `==`: test it with `alt` (or make it `enum(U8)`). Default arm is `~>`, never `_ =>`. Arms on one line end in a comma too: `promote r { |x| => x > 3.0, ~> true, }`. One arm for several: `A, B => e` (commas, not `|`; such an arm binds nothing).
- `enum(U8)` gives small integer enums: `d.i32()`, `Dir(n)`, `Dir.count()`, `Dir.name(d)`, `==` and `<`.

### Nullables: `promote` / `orelse`, not `if (x != null)`

```utu
using console from std:console

struct User:
    | name: Str
    | email: ?Str

fn find(users: Array[User], name: Str) ?User {
    for (users) |u| { if u.name == name { return u } }
    return null
}

fn contact(u: User) Str => promote u.email {
    |e| => e,
    ~> "(no email)",
}

main {
    let users = [User { name: "ada", email: "ada@x.org" }, User { name: "bob", email: null }]
    let bob = find(users, "bob") orelse fatal
    console.log(contact(bob))
    console.log((find(users, "eve") orelse bob).name)
}
```

- `utu check` warns of a `promote` that could be shorter, and `utu check FILE --fix` rewrites it: `|x| => x, ~> d` is `a orelse d` (`d` may be `return`, `continue` or a block), `|x| => x.b, ~> d` is `a?.b orelse d`, `|x| => x.f(),` is `a?.f()`. Write those directly.
- `x orelse fatal` when absence is a bug; `orelse default` otherwise (one that may be null too, `a orelse if c { x } else { null }`, gives a `?T`); `promote` to branch. With nothing to do for null, leave the `~>` arm out: `promote cb { |f| => f(x), }`, never `~> {}`.
- `a?.b` is a `?B`: null when `a` is, and the rest of the chain (`a?.b.c`, `a?.m(f())`) does not run: `user.address?.city orelse "unknown"`. `a?.b = v` assigns only when `a` is present.
- Expected failures return `Result[T, E]` (in the prelude, no `using`): `Result[I32, Str].ok(n)` / `.err(msg)`, read with `is_ok() is_err() value() error() value_or(d)` (not `orelse`: a Result is never null), propagate with `try` (docs/language/errors.md). There is no Void value: a step that only fails returns `Result[Bool, E]` (`.ok(true)`) or `?E` (null when it worked). Bugs `fatal`/`assert`: both bare (`~> fatal`, `assert x > 0`), with no message.

### Pipelines, generators, generics, maps, buffers

```utu
using console from std:console
using StrMap from std:StrMap
using Buffer from std:Buffer

gn evens(n: I32) I32 {
    for (0 ..< n) |i| { if i % 2 == 0 { yield i } }
}

fn largest(a: $T, b: T) T => if a > b { a } else { b }

main {
    let xs = [3, 1, 4, 1, 5, 9]
    let big = xs filter |x| { x > 2 } map |x| { x * 10 } collect
    console.log(big)
    console.log(xs fold (0) |acc, x| { acc + x })
    console.log(xs sort |a, b| { a < b })
    for (evens(7)) |e| console.log(e)
    console.log(largest(2.5, 1.0))

    let counts = StrMap[I32].new()
    for ("a b a c a".split(" ")) |w| counts.set(w, counts.get(w, 0) + 1)
    console.log(counts.get("a", 0))

    let buf = Buffer[Str].new()
    for (0 ..< 3) |i| buf.push(`item ${i}`)
    let items = buf.finish()
    console.log(", ".join(items))

    let total: F64 = 0.0
    for (xs) |x| { total += x.f64() / 2.0 }
    console.log(total)
    let _ = counts.remove("b")

    let n = 5
    let add_n: cl(I32) I32 = cl(x) { return x + n }
    console.log(add_n(1))
}
```

- Pipelines (`map filter take skip zip flat_map scan` → `fold sum count any all each collect sort group_by first_where …`, docs/language/iterators.md) compile to one loop, no closures, no intermediate arrays. Prefer them to index loops that push.
- `count` and `len()` give an I32, `sum` the element's type. Every number type converts to itself too (`x.f64()` on an F64), so a generic body can write `x.f64()` for any T. `zip(other)` takes an array, not a range; a stage's index is its second capture: `xs map |x, i| { … }`.
- `collect`, `sort`, `partition`, `min_by`, `max_by`, `first_where` and `reduce` need no element type: write one, `collect(Named)`, only to keep the values as another type (an array of a protocol) when nothing expects it. `group_by(T, K)` and `distinct_by(T, K)` always take theirs. A pipeline must end in a terminal; parenthesize before piping again.
- A range starts a pipeline: `(0 ..< n) fold (0) |acc, i| { acc + xs[i] }`; a scalar does not ("Cannot pipe I32").
- Loops: `for (xs) |x|`, `for (0 ..< n) |i|` (exclusive), `0 ... n` (inclusive), `for (xs, 0 ..< n) |x, i|`, `while (cond) { … }` (parentheses required). A `for` loops over an array, range or generator, not a pipeline: `xs take(4) each |h| { … }`. Loop captures are read-only.
- `gn g(…) T { yield … }` generators are expanded inline at the `for`; they are not values and start no pipeline (`g(n) sum` is an error): `for (g(n)) |x| total += x`.
- `$T` makes a generic function, monomorphized per call.
- `Array[T]` is fixed-length (no `.push`): `len get set slice(start, end) copy_from(at, src, start, n)`, `xs[i]`. A pipeline stage has no dot (`xs take(3)`); a method has one (`xs.slice(0, 3)`). Build with a pipeline + `collect`, a literal, `Array[T].new(n, fill)`, or `Buffer[T]` (`push pop len is_empty clear truncate`, `b[i]` to read and write, then `finish()`, a copy that leaves the buffer as it was; no `.get`). An array's element is assigned with `a[i] = v`. In Wutu state, `std:List` `append`/`remove_at` return copies.
- `StrMap[V]`: `new`, `set`, `get(key, missing)`, `has`, `remove`, `len`, `keys`. `IntMap[V]` (I32 keys) and `Map[K, V]` (integers, Bool, Str, or a type implementing `std:Key`) have the same; `Set[K]`: `add has remove len values`.
- Strings: template strings `` `x=${x}` `` (calls `x.str()`), `sep.join(parts)`, `s.split(sep)`, `index_of(part, from)` (-1 when absent), `slice`, `trim`, `trim_start`, `trim_end`, `len()`, `get(i)` (the code unit, an I32: `s.get(i) == ' '`), `parse_i32(fallback)`, `parse_f64()`.
- A call's value may be dropped (`p.then(…)`, `m.remove(k)`), but not a `Result` ("Nothing reads the Result of save": `try` it, read it, or `let _ = save()`), nor a value alone (`a + 1`, `a == b`).
- A pipeline's index (`each |x, i|`) is U64: compare with `i.i32()`. A range counter has its ends' type.
- Searching: `for (xs) |x| { if … { return x } }` then `return null`, not a `found` variable set in a loop. Conditional list parts: build each, then `chain`.
- `sort`, `distinct_by`, `first_where`, `min_by` end a pipeline: bind or parenthesize before continuing. `min_by`/`max_by` take a less-than: `items min_by |a, b| { a.price < b.price } orelse fatal`.
- Return `?T`, not `""` or `-1`, when "nothing" is a real answer. A state with a few values is an enum, never a `Str`; behaviour goes on it as methods (`fn Page.path |p| () Str`). An enum that crosses JSON or the DOM spells its variants as the wire does, so `@json` and `E.name(v)` need no code.
- A struct field or array element can't be a `fun` ("cannot be stored; use cl"): pass the `fun` as a parameter where it is used, or store a `cl` (`let fs: Array[cl(I32) I32] = [double, inc]`: a named fn decays to it).
- A braced closure returns with `return` (`cl(i) I32 { return i * i }`); without it, it gives Void.
- Closures capture by reference: a `cl` that does `count += 1` changes the caller's `count`. `cl(…) R` is a JS function (crosses the host boundary per call; for callbacks/DOM). `fun(…) R` is a wasm function pointer from a named fn (no literal form). A `fun` decays to `cl`, never the reverse. Hot paths use pipelines, not closures.
- `pm(…) R { … }` is a closure that may await; a `cl` never does ("A cl cannot await", also through what it calls). JS that calls a pm gets a promise; utu gets a plain R from either. Write `cl` unless it awaits. A cl passes as a pm; a pm as a cl only to JS that ignores the result or takes a promise (`addEventListener`, `setTimeout`, `.then`), never to one that needs the value (`sort`). A utu function that takes a callback which may await takes a `pm(…) R`.

### Control: `defer`, `errdefer`, `loop match`, generic instances

```utu
using console from std:console

mod Pair[A, B] {
    struct &:
        | first: A
        | second: B
}

using Pair[Str, I32] |Named|

enum(U8) Light:
    | Red
    | Green

fn open_file(ok: Bool) Result[I32, Str] {
    errdefer console.log("cleanup after failure")
    defer console.log("leaving open_file")
    if not ok { return Result[I32, Str].err("no") }
    return Result[I32, Str].ok(1)
}

fn cycles(start: Light, n: I32) I32 {
    let left = n
    let flips = 0
    loop match start {
        Light.Red => {
            if left == 0 { break }
            left -= 1
            flips += 1
            continue Light.Green
        },
        Light.Green => {
            flips += 1
            continue Light.Red
        },
    }
    return flips
}

main {
    let p = Named { first: "a", second: 1 }
    console.log(p.second)
    console.log(open_file(false).is_err())
    console.log(cycles(Light.Red, 2))
}
```

- `defer` runs when its block exits, last first; `errdefer` only when a `Result` function returns an `err`.
- `loop match x { A => { …; continue B }, … }` is a state machine: `continue V` goes to V's arm, `break` leaves.
- A struct literal names a type, not a generic instance: `Pair[Str, I32] { … }` does not parse; alias it (`using Pair[Str, I32] |Named|`, then `Named { … }`), or write `& { … }` inside the mod, where its type is known (returned, or `let t: & = & { … }`).
- A line that starts with `{` goes on with the line before: put a bare block's work in a `fn`, or start the block with a statement.

## Types and numbers

- Floats as text: `x.str()` (shortest), `x.fixed(2)` ("2.50", on F64 and F32).
- Conversions by type name: `x.f64()`, `x.i32()`, `x.u32()`, `x.i64()`, `x.str()`, `F64(…)`, `Tag(n)`. `to_X` is gone (`x.to_f64()` → "No method I32.to_f64; did you mean f64?").
- Untyped int literals try I32 → U32 → I64 → U64. Untyped float literals are F64; where an F32 is wanted they are that (`let x: F32 = 0.5`, `0.5 * x`).
- Arithmetic is Wasm's: `+ - *` wrap; divide by zero and `I32.MIN / -1` trap; float→int conversions saturate. Not bugs.
- Any type can be `?T`: `?I32`, `?F64`, `?Bool`, `?Str`, `?Point`. A scalar's `?` is a value (copied, changed by assigning it), and its number still has no null: unwrap with `orelse` or `promote`. Pipeline lookups (`first_where`, `min_by`, `max_by`, `reduce`) return `?T`: `(xs first_where(I32) |x| { x > 5 }) orelse 0`. `orelse` binds looser than `==`: `(m.get(k) orelse fatal) == 1`; `a orelse b` is a `?T` when `b` can be null too, so fallbacks chain: `a.year orelse b.year orelse 0`. A `?T` has no `==` but with `null`: `(name orelse "") == "a"`.
- `Void` (not `void`). Prelude aliases: `S B U I F` = `Str Bool U64 I64 F64`, `V` = Void, `C` = Component.
- Std modules need a `using` (`Buffer StrMap IntMap Map Set List console time`: the compiler's note gives the line); `Array`, `Result`, `Str` and the number types are the prelude's.
- Strings have no `*`: repeat with a loop into a `Buffer[Str]` and `"".join(…)`.
- Arrays have no `==`: compare `len()` and elements, or a pipeline's `all`.
- Bits: `I32.clz(x)`, `I32.ctz(x)`, `I32.popcnt(x)` (and on U32, I64, U64) are functions, not methods.
- Globals: `let limit: I32 = 9` at the top level says its type (`let x = 9` and `const x` are errors there), unless its value starts with the type: `let seen = StrMap[Bool].new()`, `let state = State { … }`. A global array or struct is shared state.
- These keywords cannot name a value or parameter: `new if match loop alt promote try for while break continue defer errdefer yield return let cl pm fatal prune await assert not true false null`. Write `before`/`after`, not `old`/`new`.
- Names: values and functions start lowercase (`let cols = 32`, not `let W`), types and mods with a capital.
- Logic: `and or not xor`, not `&& || !`. `else if`, not `elif`. `let`, not `const`, in a function.

## Host interop

- `@es/\ js \/` binds JS: `let host_log: fun(Str) Void = @es/\ (s) => console.log(s) \/` (std/console.utu). A body ends at the first `\/` that closes no nested `@name/\`: a regex's `/\s+/` is fine, but a `\/` in one (`/a\/b/`) ends the body; write `[/]`.
- Typed browser/JS APIs: `using Browser from std:Browser`, `using JS from std:JS` (docs/language/typescript-abi.md). A file with Wutu (`wn`, `html { }`, `@wutu`) has `Browser` without the `using`.
- Promises run at once when started: `let ps = xs map |x| { fetch(x) } collect`, then `for (ps) |p| out.push(await p)` waits for them together (no `Promise.all` needed; a native array is opaque to JS). A caught rejection `catch |e|` is an Externref: `${e}` or `e.str()` gives its text.
- `await` takes a `Promise[T]` only: a utu `fn` that awaits inside is called plainly (`let n = total()`, not `await total()`; "Cannot await I32").
- `Promise[T]` is a real JS promise: `await p` in any `fn` or `pm` closure (needs JSPI: Chrome 126+, Safari 27+, Node 23+, Bun). `.then(cl(v) { … })` everywhere. No `async` keyword.
- Use `await` by default, not nested `.then`s; `.then` is for work the next lines don't wait for. One `await` makes the whole module fail to load on a host without JSPI (Safari 26 and older): a site that must run there uses `.then` throughout.
- A rejected `await` throws: `try { await load() } catch |e| { … }`. State read before an `await` may have changed after it: check again before using the result.
- Data crossing to JS as structure: `let text = @json/\ encode Array[Book] books \/`, `let back = @json/\ decode Array[Book] text \/ orelse fatal` (decode gives `?T`; `encode omit_nulls T v` leaves null fields out; docs/language/json.md). T is a struct, enum or array of them. A native `Array[T]` is opaque to JS.

## Low-level (compiler, std, hot loops)

selfhost/ and std/ are written with these. Full rules: docs/language/spec.md (Modules, Type declarations, Vectors, Memory arrays, Growable arrays, `@wat`).

```utu
using console from std:console

mem keys: I32
vec seen: U8
const mem table: U8 = [0, 1, 1, 2]

mod Money {
    type & = @ir/\ <ir-wasm-scalar type-repr="wasm-i64"/> \/

    fn cents(n: I64) & => @ir/\ <ir-ident name="n"/> \/
    fn &:add |a, b| & => @ir/\ <ir-i64-add><ir-ident name="a"/><ir-ident name="b"/></ir-i64-add> \/
    fn &.whole |m| () I64 => @ir/\ <ir-ident name="m"/> \/
}

fn rotl(x: I32, k: I32) I32 => @wat/\ local.get $x local.get $k i32.rotl \/

#inline
fn sq(x: I32) I32 => x * x

#cache
fn fib(n: I32) I64 => if n < 2 { n.i64() } else { fib(n - 1) + fib(n - 2) }

fn count_below(p: I32) I32 {
    let total = 0
    let i = 0
    #luge
    while (i + 4 <= keys.len()) {
        let x = keys.load_v128(i)
        total += I32.popcnt(I32x4.bitmask(I32x4.lt(x, I32x4.splat(p))))
        i += 4
    }
    return total
}

main {
    keys.copy_from(0, [5, -3, 9, 1, 7, 2, 8, 0], 0, 8)
    seen.push(1)
    console.log(count_below(4))
    console.log(table[3] + seen[0] + sq(3) + rotl(1, 4))
    console.log(fib(80))
    console.log((Money.cents(5) + Money.cents(7)).whole())
}
```

- **`mem name: T`**: a top-level growable array of scalars, empty at start (`resize(n)` or `push` before indexing), of `U8 I8 U16 I16 I32 U32 I64 U64 F32 F64`, an `enum(U8)` or a distinct type (no `Bool`: store 0/1 in a U8), its own wasm memory (at most 100 per program). `push`, `x[i]`, `x[i] = v`, `len`, `resize`, `reserve`, `clear`. Narrow kinds (`U8 I8 U16 I16`) read as I32. Safe builds trap past `len()`; unsafe builds only past the memory. `export mem` shares it with the host (`copy_in`, `view`).
- Fill a byte mem from a `Str`: `for (0 ..< s.len()) |i| src.push(s.get(i))`. `src.intern(start, stop)` gives each distinct span a dense id (the same bytes, the same id): key maps by the id; `interned_start(id)`/`interned_size(id)` give the span back.
- **`vec name: T`**: the same API in a GC array; any number allowed, invisible to the host, no vector loads. Use it beyond 100 mems or when the host never needs it.
- `const mem`/`const vec` reject writes. Initializers: `[…]`, `@embed/\ file.bin \/`, `@comptime/\ expr \/` (it runs a copy of the program, not `main`: a plain mem is empty there unless the expression fills it; read `const` mems).
- A mem is not a value (no passing, storing, returning), and is not allowed in a `mod`.
- **Mem vectors and copies**: `load_v128(i)` (the element's lane type: I32 → `I32x4`), `store_v128(i, v)`, `load_splat(i)`, `copy_from(at, xs, start, n)`, `copy_to(at, xs, start, n)`. A file that uses these or names a lane type imports `std:Simd` itself: write no `using` (`using Simd from std:Simd` is an error: std:Simd is nine mods, not one).
- **`std:Simd`**: `I8x16 U8x16 I16x8 U16x8 I32x4 U32x4 I64x2 F32x4 F64x2` over V128. Arithmetic and bitwise are operators (`a + b`, not `I8x16.add(a, b)`); shifts are functions (`U8x16.shr(v, 2)`, `I32x4.shl(v, 3)`). `lt eq …` give M128; `I32x4.bitmask(m)`, `I32x4.all_true(m)`, `F32x4.select(m, a, b)` (module functions: write the lane type). `x.extract(k)`, `x.replace(k, v)`, `T.shuffle(a, b, [..])` take constant lanes. `T.of(…)` is one `v128.const` when every lane is constant. `x.bits()` / `T.from_bits(v)` reinterpret.
- **`mod X { type & = @ir/\ … \/ }`** binds `&` to a wasm type (`ir-wasm-scalar`, `ir-wasm-array`, `ir-wasm-extern`, `ir-wasm-I31`). `fn &:add |a, b|` overloads `+` (outside a mod, on a struct: `fn Vec2:add |a, b| Vec2 => …`; both operands are the struct, untyped captures: scaling by a number is a method, `fn Vec2.scale |v| (k: F64) Vec2`); the names are `add sub mul div rem eq ne lt le gt ge band bor bxor shl shr ushr neg bnot` (spec.md, Functions). With `eq` alone, `a != b` is `not (a == b)`. `fn &.m |self|` is a method, `fn f(…)` the mod's function.
- **`@ir/\ … \/`** is an intrinsic: tags name wasm instructions (`<ir-i64-add>`), operands are `<ir-ident name="p"/>` or `<ir-lit …/>`, and it **expands at each call** (no call is left). A bare `<ir-ident>` is a free reinterpretation. The tags and their operands are checked; a lane argument must be a constant.
- **`@wat/\ … \/`** is a whole function body in WAT. It **stays a real function**: calls to it are calls. Scalars and V128 only, with no memories, globals, calls or references. Mistakes are reported where they are in the text.
- **Directives** go on the line above the function or loop:
  - `#inline` / `#noinline`: force or forbid inlining.
  - `#cache` (256 entries), `#cache(N)` (a power of 2), `#cache(0)` (unbounded): memoize a pure function. A recursive call hits the cache, so DP is plain recursion. Pure: no read of a global or mem that can change (an array global counts: make the table a local), no host call, no write into an argument (pass an encoding, not a working array), and only pure calls.
  - `#luge` (loops only): outline the loop so V8 tiers it up mid-run (`-O fast` does this for big outer loops; `--luge` for all).
  - Anything else is an error: "A function's directives are #inline, #noinline, #cache, and #cache(N)".
- Check the code you get: `bun cli/utu.mjs wat FILE` (unoptimized, so what you wrote is what you see: no calls left from `@ir`, no extra temporaries); `build --blame` for size.

## Wutu (sites)

Wutu markup, components and CSS rules are in the **writing-wutu** skill; load it too for any `html { }`, `wn`, `@wutu` or `@document`. Reference: docs/language/wutu.md.

## Tooling

```
bun cli/utu.mjs check FILE          # errors, and what could be simpler (--fix rewrites that)
bun cli/utu.mjs FILE                # run main / preview an html page (also: run FILE)
bun cli/utu.mjs test FILE           # run test blocks, in Node when installed: each failure's line and why: both sides of a comparison, each false part of an `and` or `or`, a call's named values
bun cli/utu.mjs bench FILE          # time bench blocks: bench "name" { setup; measure { timed } }
bun cli/utu.mjs build FILE -o dir   # NAME.wasm + NAME.mjs, or a prerendered site
bun cli/utu.mjs format FILES [--check]
bun cli/utu.mjs display:host FILE Browser.HTMLCanvasElement   # what a host type binds, in utu's types
bun cli/utu.mjs display:host-calls FILE   # each host call: where, its JS glue, `in a loop`
```

- `format` puts one statement on a line: `{ a; b }` becomes a block of two lines, and `fn f() T { return e }` becomes `fn f() T => e`. Run it rather than matching its layout by hand.

- `-O small` (default), `-O fast`, `-O debug`, `-O smallUnsafe`, `-O fastUnsafe`.
- `build --blame` writes NAME.blame.json/html: each wasm byte on its source.
- `wat FILE` prints the generated wasm text; `grep '$v.push($x)' paths` searches by syntax and type.
- In this repo, compiler builds are `bun run build`, tests `bun run test`. `UTU_ANY_BUILD=1` runs a `dist/` build older than `selfhost/`.

## Common mistakes

| Wrong | Right | Compiler says |
| --- | --- | --- |
| `fn f() void` | `fn f() Void` | Write Void, not void |
| `x.to_f64()` | `x.f64()` | No method I32.to_f64; did you mean f64? |
| `xs.push(1)` on `Array[I32]` | pipeline + `collect`, or `Buffer[T]` | No method Array[I32].push |
| `a?.b == 1` | `(a?.b orelse 0) == 1` | No == for ?I32 |
| `let x = 1;` | `let x = 1` | accepted, but not idiomatic: no `;` at line ends |
| `-1` or a flag for "no number" | return `?I32`, read with `orelse`/`promote` | (unidiomatic) |
| index loop that pushes | `xs filter … map … collect` | (unidiomatic, slower) |
| `n.popcnt()` on I32 | `I32.popcnt(n)` | I32.popcnt is a function, not a method: I32.popcnt(value) |
| `@ir/\ <ir-i64-add/> \/` | `<ir-i64-add><ir-ident name="a"/><ir-ident name="b"/></ir-i64-add>` | @ir <ir-i64-add> is written wrong here |
| `x.extract(i)` with a variable `i` | a constant lane, or `store_v128` + a mem read | A lane is a constant, 0 to 3 |
| `U8(x)`, `x.u8()`, `U8.wrap(x)` | `x` (an I32: a U8 mem keeps its low 8 bits), `x & 255` | U8 is a storage type: use I32 |
| `p == Phase.Done` on a plain enum | `alt p { Done => true, ~> false }`, or `enum(U8) Phase` | No == for Phase |
| `#luge` on a function | `#luge` on a `while`/`for`/`loop match` | A function's directives are #inline, #noinline, #cache, and #cache(N) |
