# Utu Language Spec (v2)

---

## Top-level forms

```
// library of reusable declarations — may only contain functions
lib {
    fn exported_thing(...) ... {
        ...
    }
}

// main entry point
main {
    ...
}

// reactive Wutu page
html {
    head { title { "Page" } }
    body { h1 { "Hello" } }
}
```

`main` takes no parameters (`main { … }`): a host that passes arguments calls a
`lib` function instead.

Rules:
- `lib` is a codegen annotation surface. It contains **only functions** — no structs, enums, globals, or tests.
- `lib` does not create any importable Utu interface. It only marks enclosed functions for Wasm export to JS.
- `main`, `lib`, and `html` are mutually exclusive in one entry file.

`html` lowers to a `main` that mounts a reactive `@wutu` template rooted at
`html`. A Wutu function `wn name(params) { template }` lowers to
`fn name(params) Result => @wutu/\ template \/`, where `Result` is
`Browser.HTMLElement` for a single HTML root, `Browser.SVGElement` for a single
SVG root, or `Browser.DocumentFragment` for multiple roots, text, top-level
control flow, or an empty body. It works at
the same declaration sites as `fn` and can implement a protocol method.

---

## Nominal type qualifiers

Nominal qualifiers prefix struct and enum declarations. They can be combined.

```
tag
rec
tag rec
```

`tag` enables tag-based dispatch (`alt` over enum variants becomes `br_table`).
`rec` makes the type `(sub …)`-able so other types can extend it (`alt` over a
struct hierarchy becomes a `br_on_cast` chain). Most users start with no
qualifier; reach for `tag` or `rec` when the compiler diagnostic recommends one.

---

## Protocols

Wutu supplies `Component`, whose `render()` method is used by a template
hole. A struct lists it with `struct Counter[Component]:` and implements
`wn Component[Counter].render |counter| () { … }`. A `Component` value uses
protocol dispatch, so an `Array[Component]` can hold different renderers.

Protocol members are pipe-delimited. Getters, setters, and methods are all members.

```
proto P1:
    | get a : I32
    | set b : F64
    | get set c : T1
    | foo(I32, F64) T2
    | bar() Void
```

---

## Integer enums

`enum(Repr) Name:` declares field-less variants that are small integers, stored
as `Repr` (`U8 I8 U16 I16 I32 U32`). Values count up from 0, or from the previous
explicit `= n`.

```
enum(U8) Tag:
    | Leaf
    | Unary
    | Eof = 255

let t: Tag = Tag.Leaf
match t { Tag.Leaf => 1, Tag.Unary => 2, Tag.Eof => 3, }   // exhaustive without ~>
loop match t { Tag.Leaf => { continue Tag.Unary }, ~> { break }, }
t.i32();  Tag(1);  Tag.count();  Tag.name(t)    // == != < <= > >= compare values
```

A `Tag` is not an `I32`. Integer enums can be stored in a `mem` and dispatch
through `match` and `loop match` (`alt` is for enums whose variants carry data).

---

## Distinct types

`type Name = distinct Base;` is a new type with `Base`'s representation and
comparisons (`I32 U32 I64 U64 F32 F64`). It converts only explicitly:

```
type NodeId = distinct I32
let id = NodeId(3)
id.i32()
mem lhs: NodeId            // stored as I32
```

---

## Structs

```
// [P1, P2]: the protocols T1 implements (declared with `proto`)
tag struct T1[P1, P2]:
    | field1 : I32
    | field2 : T2

// no nominal qualifiers
struct T2:
    | x : F32
    | y : F32
```

---

## Enums

Enums replace the old `type` declaration. Variants may carry named fields.

```
tag enum Color:
    | Red
    | Green
    | Blue

tag enum Outcome[P1]:
    | Ok { value : I32 }
    | Err { message : Str }
```

A variant is named bare (`Ok { value: 1 }`) or by its enum: `Outcome.Ok { value: 1 }`,
`Color.Red` (a variant without fields is a value), `Color.Red => …` in an alt, and
`m.Color.Red` from mod m. A bare name two enums' variants have is an error
("Red is a variant of Color and of Light: write Color.Red or Light.Red"), except
where the alt's value or the type wanted is one of the enums. A declaration of the
variant's name (a struct, an enum, the variant's own enum) keeps the name; the variant is
then `Color.Red`, or bare where a Color is wanted.

---

## Functions

The keyword is `fn`. A self parameter `|self|` appears before the argument list for associated and protocol functions. The self type determines which form is used.

```
// free function
fn add(a: I32, b: I32) I32 {
    ...
}

// struct/enum method — self is T1
fn T1.foo |t1| (a: I32) Void {
    ...
}

// protocol virtual method implementation — self is T1, implementing P1
fn P1[T1].foo |t1| (a: I32) Void {
    ...
}

// protocol method implementation — self is the protocol type P1
fn P1.foo |p1| (a: I32) Void {
    ...
}

// operator overload — colon syntax, two captures (lhs, rhs)
// the operator name maps to the infix operator it implements
fn T1:add |a, b| T1 {
    ...
}
fn T1:sub  |a, b| T1 { ... }
fn T1:mul  |a, b| T1 { ... }
fn T1:div  |a, b| T1 { ... }
fn T1:rem  |a, b| T1 { ... }
fn T1:eq   |a, b| Bool { ... }   // ==
fn T1:ne   |a, b| Bool { ... }   // !=
fn T1:lt   |a, b| Bool { ... }   // <
fn T1:le   |a, b| Bool { ... }   // <=
fn T1:gt   |a, b| Bool { ... }   // >
fn T1:ge   |a, b| Bool { ... }   // >=
fn T1:band |a, b| T1 { ... }     // &
fn T1:bor  |a, b| T1 { ... }     // |
fn T1:bxor |a, b| T1 { ... }     // ^
fn T1:shl  |a, b| T1 { ... }     // <<
fn T1:shr  |a, b| T1 { ... }     // >>
fn T1:ushr |a, b| T1 { ... }     // >>>
fn T1:neg  |a|    T1 { ... }     // unary -
fn T1:bnot |a|    T1 { ... }     // unary ~
```

When the compiler sees `a + b` where `a : T1`, it desugars to `T1:add(a, b)`.  
If no operator overload exists for the type, it is a compile error.  
With `eq` alone, `a != b` is `not (a == b)`.  
Scalars (`I32`, `F32`, etc.) provide built-in operator implementations via their std modules.

---

## Multiple results (tuples)

A function returns several values with a tuple type, and a caller takes them
apart with `let .{…}`:

```
fn divmod(a: I32, b: I32) .{I32, I32} {
    return .{a / b, a % b}
}
main {
    let .{q, r} = divmod(17, 5)     // in a function: a global holds one value
}
```

Tuples are wasm multi-value results: no allocation, no boxing. A tuple type is
only a function (or `fun`) result. Tuples cannot be parameters, struct fields,
array elements, nested in another tuple, or returned by a `cl` (a JS
function). `let .{…}` names every value.

---

## Function pointers and closures

Three callable types, deliberately distinct — and the distinction is
representational, not cosmetic:

```
fun(T1, T2) R      // a wasm function — (ref $sig), called with call_ref
cl(T1, T2) R       // a JS function — an externref, always a closure
pm(T1, T2) R       // the same, and it may await: JS gets a promise of R
```

A `fun` call never leaves wasm: there is no table, no indirection, and no host
involvement. A `cl` *is* a JS function, so it can be handed to any JS callback
with no marshalling, at the cost of a host boundary crossing per call.

**`fun` has no literal form.** A `fun` value is produced by naming a declared
function, or by an `@es` import. It carries no environment.

```
fn double(x: I32) I32 { return x * 2 }

let g: fun(I32) I32 = double
```

**`cl` is written inline** with the `cl` keyword. Parameter types may be omitted
when the context supplies them, and written out otherwise. A return type may be
given when it is not otherwise determined.

Braced function and closure bodies require `return` to produce a result.
Falling through produces `Void`, and is an error when a non-`Void` result is
required. A closure can infer its result type from an explicit `return`.
Functions may also use `=> expression` as an explicit expression body.

`Void` is no value: a field, a global, an array or a type argument of it is an
error (`x would hold no value`), except in `Promise[Void]` and `Stream[Void]`.
It is no argument either: a function that takes nothing is a `fun() T` or a
`cl() T`, not a `fun(Void) T`.

Expression blocks, including blocks used by `if`, `match`, and iterator
operators, still yield their final expression.

```
let h: cl(I32) I32 = cl(x) { return x * 2 }          // types from the annotation
let t: cl() Void   = cl() { count += 1 }
let k: cl(I32) I32 = cl(x: I32) I32 { return x * 2 } // written out

// as a callback argument — parameter types come from the declaration
listen("click", cl(e) { handle(e) })
```

Since `let` always carries a type annotation, a closure bound to a `let` can
always read its parameter types from it.

Captures are implicit, and capture the binding, as in JS: a closure sees a
later assignment to a variable it captured, and an assignment it makes is seen
outside it. (A captured variable that is assigned after the capture lives in a
box the closure and its scope share; one that is not is copied.) A GC reference
is shared either way, so a mutation *through* it is observed too.

```
let n = 1
let f = cl() I32 { return n }
n = 2
f()                       // 2
let c = 0
let inc = cl() Void { c += 1 }
inc()
inc()                     // c is 2
```

**Closure decay.** A `fun` converts implicitly to a `cl` with an empty
environment (or a `pm`). The reverse is never allowed — it would have to discard the
environment.

```
fn show(n: I32) Void { console.log(n) }
fn on_each(f: cl(I32) Void) Void { ... }
on_each(show)          // fun(I32) Void decays to cl(I32) Void (same parameters and result)

let bad: fun(I32) I32 = cl(x) { return x }   // error: cl does not decay to fun
```

### cl and pm

A `cl` never awaits, so JavaScript that calls it gets its value at once. A `pm`
may await, so JavaScript that calls it always gets a promise of its result.
You choose; both are written and called the same way in utu, where a call of
either gives a plain `R` (a pm's suspends until it is there).

```
let half = cl(n: I32) I32 { return n / 2 }
let load = pm(id: I32) Str { return await fetch_name(id) }

names.sort(cl(a, b) { return a.localeCompare(b) })     // needs its answer now
let name = load(3)                                     // a Str
```

- A `cl` that can reach an `await` is an error, however it gets there: in its
  body, through a function or method it calls, or by calling a `pm`. (A call
  through a `fun` counts when any function of that type used as a value awaits.)
- A `cl`, or a `fun`, passes where a `pm` is wanted. A `pm` does not pass where
  a `cl` is wanted, except to JavaScript where it changes nothing: a callback
  whose result is ignored (`addEventListener`, `setTimeout`, `.then`), or one
  that gives a promise (`cl(T) Promise[R]` takes a `pm(T) R`).
- A `fun` that awaits goes to such a callback as it is; as any other `cl` it is
  an error.
- A JS function typed `pm(T) R` may give a promise or a plain value.
- `cl` and `pm` are keywords: neither can name a value.

Decay and nullable widening are the only two implicit conversions in the
language.

> **Why closures are always JS functions.** Any closure can be handed to any JS
> callback with no marshalling, which is what makes DOM work feel invisible.
> The cost is that a closure call from utu crosses the JS boundary, and that
> utu requires a JS host. Iteration and stream combinators are syntax-level
> rather than callbacks so that hot paths never pay this cost.

---

## Promises and await

`Promise[T]` is a real JavaScript promise, held as an externref — the same
decision as `cl`. A promise from `fetch` is the same object utu passes back, and
a promise utu produces is directly `await`-able from JS. Nothing is wrapped.

```
let delay: fun(I32, I32) Promise[I32] =
    @es/\ (v, ms) => new Promise(r => setTimeout(() => r(v), ms)) \/
```

**Subscribing** works on any JS host. The callback is a `cl`, which is already a
JS function, so it is handed straight to the platform:

```
delay(n, 5).then(cl(v) { record(v) })
delay(n, 5).catch(cl(e) { report(e) })
```

**Awaiting** is ordinary straight-line code:

```
fn total(a: I32, b: I32) I32 {
    let first: I32  = await delay(a, 5)
    let second: I32 = await delay(b, 5)
    return first + second
}
```

`await p` where `p : Promise[T]` has type `T`. It binds tighter than any binary
operator, so `await a + b` is `(await a) + b`, as in JS.

> **There is no `async` keyword, and functions are not coloured.** Any function
> may await; a function that awaits is called like any other. The wasm stack
> suspends at the `await` and resumes when the promise settles, so locals stay
> live across it exactly as they look. This is done by the host through
> WebAssembly's JS Promise Integration — the compiler emits an ordinary call and
> performs no CPS or state-machine transform.
>
> The cost is a host requirement: `await` needs a JSPI-capable host (Chrome
> 126+, Safari 27+, Node 23+, Bun). `.then` does not, and is the portable floor.
> One `await` anywhere in a module makes this a requirement of the whole module:
> on an older host it fails to load, with an error that says so.
>
> Closures say it, since JavaScript sees the difference: a `pm` may await, a
> `cl` never does ([cl and pm](#cl-and-pm)). A Wutu handler (`on click { … }`)
> is whichever it needs to be, and one that awaits redraws its view when it
> settles.

**Which to use.** `await` by default. `.then` is for work the next lines do not
wait for, and for a module that must load on a host without JSPI.

Awaiting in the loop that starts the work does one at a time. To do it all at
once, start every promise first:

```
let started = paths map |p| { fetch_text(p) } collect
for (started) |p| out.push(await p)
```

A rejected `await` throws, as in JS: `try { await p } catch |e| { … }`
([errors.md](errors.md)). Other code runs while a function is suspended, so
shared state read before an `await` may have changed after it.

### Streams

`Stream[T]` (std:Stream, in the prelude) is a real JavaScript async iterable,
held as an externref, as `Promise[T]` is a real promise. `await for` reads one:

```
fn total(s: Stream[I32]) I32 {
    let sum = 0
    await for (s) |v| { sum += v }
    return sum
}
```

The loop suspends at each value, as `await` does (so it needs JSPI too).
`continue` goes on to the next value; `break` or `return` ends the loop and
closes the stream (its iterator's `return`, awaited), as JS's `for await`
does. It is

```
let it = s.iterator(); defer s.close(it)
while (true) { let r = await s.next(it); if s.done(r) { break }; let v = s.value(r); body }
```

so any type with those methods can be read the same way (`next` returns a
promise, `done` a `Bool`). As with any `defer`, an exception thrown out of
the body does not close the stream. A stream is read once: reading it again
gives nothing.

Streams are made and changed by std:Stream; each change is a new stream that
reads the old one as it is read:

```
Stream[I32].of([1, 2, 3])                  // an array's values
Stream[I32].generate(10, cl(i) I32 { return i * i })  // count values, each made from its index
s.take(n)  s.skip(n)  s.filter(cl(v) { … })  s.map(cl(v) { … })  s.chain(other)
Stream[Str].from_js(lines)                  // a host async iterable, its values typed
```

What `map`, `filter` and `generate` take may await (a `pm`, or a `fun`): the
next value waits for it.

A stream utu returns to JS is the async iterable itself (`for await (const v
of exports.numbers())`). A host value that is async iterable (an async
generator, a `ReadableStream`, a Node stream) is adopted with `from_js`, which
names the type of its values.

---

## Modules

Modules are parameterized by types or protocols. Inside a module, `&` refers to the promoted type — the type that the module defines or exposes as its primary interface (inspired by `&` in nested CSS).
Modules are the unit of importing as well as the only unit of type parameterization.
**Modules do not nest.**

```
// module parameterized by concrete types
mod M1[T1, T2] {
    proto &:
        | get a : I32
        | set b : F64
        | get set c : F32
        | foo(T1) T2

    tag struct T3[&]:
        | field1 : I32
        | field2 : T2

    fn &[T3].foo |t3| (a: T1) T2 {
        ...
    }

    fn &.bar |p| () Void {
        ...
    }
}

// module parameterized by protocols — in/out for variance
// out P: covariant   — P only in output positions (return types, field reads)
// in P:  contravariant — P only in input positions (parameter types)
// no annotation: invariant
mod Pair[out P1, in P2] {
    tag struct &[]:
        | first  : P1
        | second : P2

    fn add(a: &, b: &) & {
        return & {
            first: a.first.combine(b.first),
            second: a.second.combine(b.second),
        }
    }
}

// wasm-native type binding — & maps to a wasm intrinsic instead of a utu struct/enum
// any wasm type can be declared this way: GC arrays, Externref, I31, scalar value types, etc.
mod Array[T1] {
    type & = @ir/\ <ir-wasm-array type-repr="wasm-array:elem=T1:mut=true"/> \/

    fn &.new(n: I32, fill: T1) & { ... }
    fn &.get |self| (i: I32) T1 { ... }
    fn &.set |self| (i: I32, v: T1) Void { ... }
    fn &.len |self| () I32 { ... }
}

// scalar type as module — & resolves to the wasm scalar value type
// all arithmetic operators are defined here as operator overloads
mod I32 {
    type & = @ir/\ <ir-wasm-scalar type-repr="wasm-i32"/> \/

    // An instruction's operands are its children: the parameters, by name.
    fn &:add  |a, b| & => @ir/\ <ir-i32-add><ir-ident name="a"/><ir-ident name="b"/></ir-i32-add> \/
    fn &:sub  |a, b| & => @ir/\ <ir-i32-sub><ir-ident name="a"/><ir-ident name="b"/></ir-i32-sub> \/
    fn &:eq   |a, b| Bool => @ir/\ <ir-i32-eq><ir-ident name="a"/><ir-ident name="b"/></ir-i32-eq> \/
    // ... etc.
    fn clz(x: &) & => @ir/\ <ir-i32-clz><ir-ident name="x"/></ir-i32-clz> \/
}
```

```
// module promoting a function — `&` is the mod's function, called as the mod itself
mod twice[T] {
    fn &(x: T) Str => `${x} ${x}`
}

twice[I64](7)     // "7 7"
let f = twice[I64] // the function, as a value: f(7)
```

Rules:
- A mod's `&` is a type (`struct &`, `type & = …`, …) or a function (`fn &(…)`), not both; `fn &(…)` outside a mod is an error, and so is `M[A](…)` or `M[A]` of a mod with no `fn &`.
- A mod promoting a type is capitalized (`mod Pair`); a mod promoting a function is lowercase (`mod twice`). A mod promoting nothing is either.
- A `mod` body may contain `type` declarations, structs, protocols, enums, functions, globals, tests, and benches.
- A `mod` body may **not** contain another `mod`, or a `mem` (a mem is one memory of the program, declared at a file's top level).

---

## Type declarations (wasm-native binding)

Inside a module, `type` binds the promoted type `&` (or a named type alias) to a wasm-level descriptor provided via `@ir`:

```
type & = @ir/\ <ir-wasm-array type-repr="wasm-array:elem=T1:mut=true"/> \/
type & = @ir/\ <ir-wasm-scalar type-repr="wasm-i32"/> \/
type & = @ir/\ <ir-wasm-ref type-repr="wasm-externref"/> \/      // Externref (e.g. JS strings, DOM nodes)
type & = @ir/\ <ir-wasm-ref type-repr="wasm-i31"/> \/
```

After instantiation, type parameters in the `@ir` body are substituted with concrete types.  
The codegen backend reads the `ir-wasm-*` node and emits the appropriate wasm type definition.

---

## Using (imports and aliases)

`using` brings a module into scope. `from "..."` or `from platform:name` is required for cross-file imports. Without `from`, it creates a within-file alias.

The following standard modules are **auto-imported** into every file (no explicit `using` needed):

```
// numeric scalars — also defines operator overloads for each type
I32  U32  I64  U64
F32  F64
Bool
// reference types
Str        // Externref-backed string with JS interop
Array      // std:Array — mutable WasmGC Array, invariant in T1
```

All auto-imported names can be shadowed by an explicit `using ... |Alias|`.
A file's own declarations may not take a prelude module's name (`struct Group`
is an error: `Group is a standard type`).

Names are per file. Only modules cross files: `using M from "f.utu"` brings
module `M` (under its alias, when it has one) into this file. The imported
file's other top-level declarations (functions, types, globals) and its
aliases are its own: its modules see them, and no other file does.

`using M;` and `using M[A];` (no alias, no file) open the module: its members
are in scope by their own names. A name two opened modules both have is
ambiguous where it is used; the file's own declarations hide opened ones.

```
// cross-file import
using M1 from "..."

// platform standard library import
using M1 from std:m1

// cross-file import with alias
using M1 |M2| from "..."

// cross-file import, instantiated with type args, aliased
using M1[I32, F64] |NumMap| from "..."

// within-file alias
using M1 |M2|

// within-file instantiation with alias
using M1[I32, F64] |NumMap|

// inline instantiation (no alias needed — compiler derives name automatically)
fn f() Array[I32] { return Array[I32].new(10, 0) }
```

---

## Scalar types

Scalars are value types — they live on the wasm stack, not the heap, and are not nullable unless written `?`.

```
I32  U32  I64  U64   // integers
M32  M64  M128       // masks — like integers but only bitwise/comparison ops are valid
F32  F64             // floats
V128                 // SIMD
Bool                 // boolean
```

### Vectors (`std:Simd`)

A vector is a `V128` read as lanes, one type per reading: `I8x16 U8x16 I16x8
U16x8 I32x4 U32x4 I64x2 F32x4 F64x2`. A file that names one, or a mem's
`load_v128`, `store_v128` or `load_splat`, imports them by itself. Each
function is one WebAssembly instruction; signed and unsigned lanes differ as
`I32` and `U32` do (`U32x4.lt` is `i32x4.lt_u`).

```
let x = buf.load_v128(i)                    // an I32 mem's elements i to i + 3: an I32x4
let m = I32x4.lt(x, I32x4.splat(p))         // an M128: all-ones lanes where x < p
let k = I32x4.bitmask(m)                    // a bit per lane: 0 to 15
let y = x.swizzle(perm.load_v128(k * 16))   // bytes of x by a U8x16 of indices
let z = I32x4.select(m, x, y)               // x's lanes where m is set, y's elsewhere
x + y   x - y   x * y   -x   x & y   x | y   x ^ y   ~x
I32x4.shl(x, 3)   I32x4.shr(x, 3)           // shr is arithmetic for I…, logical for U…
I32x4.min(x, y)   I32x4.max(x, y)   I32x4.abs(x)
I32x4.eq lt le gt ge ne (x, y)              // M128
I32x4.all_true(m)   M128.any_true(m)
x.extract(2)   x.replace(2, v)              // the lane is a constant
I32x4.of(1, 2, 3, 4)                        // one v128.const when each is a constant
I32x4.shuffle(x, y, [0, 5, 2, 7])           // lanes of x (0 to 3) and y (4 to 7), constants
x.bits()   I8x16.from_bits(v)               // the same 128 bits, another reading
I16x8.narrow(a, b)   I32x4.extend_low(h)    // saturate to narrower lanes; widen half
F32x4.pmin(a, b)   F32x4.sqrt(a)   a / b   I8x16.popcnt(c)
```

Float `min`/`max` give NaN when either lane is NaN, and order -0 below +0;
`pmin(a, b)` is `b < a ? b : a` lane by lane, one instruction on x86. A lane
that is not a constant in range, or a shuffle's lanes, are reported where
they are written.

Reference types: `Externref`, `I31`, `Array[T]`, `Str`, structs and enums, function pointers `fun(T1, T2) R`, closures `cl(T1, T2) R` and `pm(T1, T2) R`.

Nullable: prefix with `?` — e.g. `?T1`, `?Str`, `?I32`. A `?T` is as a `T` is, or null: a `?Point` is the same Point, a `?I32` a value,
copied (`let b = a` then `b = null` leaves `a`), and changed only by assigning it. `??T` is `?T`. In wasm a scalar's `?` is a reference to
an immutable box, which nothing in utu can tell; a `?Bool` and a `?E` of an `enum(U8)` are an `i31ref` and allocate nothing.

---

## Operators

All operators desugar to operator overload calls (`fn T1:op |a, b|`).  
Precedence (high to low): `^` · `* / %` · `+ -` · `<< >> >>>` · `&` · `|` · `== != < > <= >=` · `and` · `xor` · `or` · `orelse`

```
// arithmetic
+  -  *  /  %

// bitwise
&  |  ^  ~  <<  >>  >>>

// comparison
==  !=  <  >  <=  >=

// logical (not overloadable — always Bool operands)
and  or  not  xor

// null fallback: a's value, else b. A ?T when b is one, so fallbacks chain:
// a.year orelse b.year orelse 0
// (also when b is an if, match, alt, promote or try of which one value may be null)
orelse

// assignment
=  +=  -=  *=  /=  %=  &=  |=  ^=  <<=  >>=  >>>=  and=  or=  xor=
```

---

## Expressions

```
// literals
42        0xff      0b1010    // int
'a'       '\n'      'é'       // int: the character's code (97, 10, 233)
3.14      1.0e-9              // float
"hello"                       // string
\\multiline                   // multiline string (each line prefixed \\)
`x is ${x}`                   // template string: see below
true  false  null
```

A number literal takes the type its place expects (`let x: F32 = 0.5`,
`0.5 * x`, `[0.0, x]`). With none, an integer is the first of `I32`, `U32`,
`I64`, `U64` it fits, and a float is `F64`.

A character literal is an integer literal, so it takes the type its place
expects (`s[i] == 'a'`, `const mem m: U8 = ['a', 'z']`, `match` arms): one character, or one
of a string's escapes (`'\''`, `'\\'`, `'\u00e9'`).

A line that starts with `-` is a statement of its own (one that starts with
another operator goes on with the line before), so end the line before with the
`-`. A statement that only makes a value is an error, `Nothing uses this
value`: `- discount`, `a + 1`, `a == b`. A call's value may be dropped, but a
`Result`'s. So too for an arm of a `match`, `alt` or `promote` that is a
statement: `promote p { |v| => v.x, ~> {}, }`.

A `\\` line is text to the end of its line, so the statement's `;` goes on
a line of its own after the last one (a `;` on a `\\` line is text):

```
let usage = \\usage: utu check <file.utu>
            \\       utu <file.utu>

```

```
// struct init
T1 { field1: 10, field2: x }

// implicit struct init (type inferred from &)
let t1: T1 = &{ field1: 10, field2: x }

// Array is auto-imported from std:Array
Array[I32].new(10, 0)

// field access
expr.field
a[i]              // index — desugars to Array[T].get(a, i)
a[start, end]     // slice — desugars to Array[T].slice(a, start, end)

// call
foo(a, b)
T1.method(a)

// if / else
if cond { ... } else { ... }

// match (on scalars: integers, floats, Bool)
// Patterns are literals of the scrutinee's type; numeric patterns may be
// negative. Out-of-range, wrong-kind, and duplicate patterns are errors.
match expr {
    -1 => ...,
    0 => ...,
    1, 2 => ...,                 // either value
      ~> ...,
}

// alt (on enum variants)
alt expr {
    Variant1 |x| => ...,
    Variant2 |y| => {...},
    Variant3, Variant4 => ...,   // either variant; an arm of several binds none
                 ~> ...,
}

// promote (nullable unwrap)
promote expr {
    |x| => { ... },
        ~> ...,
}

// With nothing to do for null, no ~> arm (its value is then Void).
promote timer { |t| => t.stop(), }

// a?.b: null when a is null, else a's b, as a ?T. The rest of the chain
// (its calls and their arguments) runs only when a is present.
let city = user.address?.city orelse "unknown"
user.address?.clear()
user.address?.city = "Oslo"    // assigns only when address is present

// for / while (support labels). A range's counter has its ends' type: I32 for
// `0 ..< 10`, I64 for `0 ..< n` with n: I64. An array's element has its type.
for (0 ... 10) |i| { ... }     // inclusive
for (0 ..< 10) |i| { ... }     // exclusive
for (xs) |x| { ... }           // each element of an array (evaluated once)
for (xs, 0 ..< n) |x, i| { ... } // zipped sources stop at the shortest
while (cond) { ... }
break                          // leave the innermost loop
continue                       // next iteration of the innermost loop

// loop match: a state machine with computed-goto dispatch (Zig's labeled switch)
loop match state {
    0 => { ...; continue 1 },     // re-dispatch on the new state
    1 => { ...; break },          // leave the loop
    ~> { ... },                    // an arm that finishes also leaves
}
// Each `continue <state>` site has its own dispatch: a direct branch for a
// constant later state, otherwise a br_table at that site, so every transition
// is predicted separately. Order arms so hot transitions point forward; -O fast
// emits the arms twice so that nearly every edge is forward. Plain `continue`
// inside a loop match is an error (name the next state); `break` leaves it.
// Measurements: benchmarks/control-flow/README.md.

// generators: `gn`, its result the type it yields; consumed by for / await for.
// A generator may be a module's (`for (seq.squares(4))`), a type's
// (`for (Range.below(3))`), or a method (`gn &.each |s| () T`, read
// with `for (stack.each())`). It is never a value, called, or exported.
gn squares(n: I32) I32 {
    for (0 ..< n) |i| { yield i * i }
}
for (squares(10)) |x| { ... }
await for (ticks()) |t| { ... }   // the generator body may `await`
await for (stream) |v| { ... }    // a Stream[T]'s values (see Streams)
// The body expands inline at the consuming loop: in the loop body, `break`
// ends the generation and `continue` resumes after the current yield; in the
// generator, `return` ends it. Generators are not values (they cannot be
// stored or passed); that is a compile-time error.

// recursive generators: a generator may delegate to itself, and nothing else:
// `for (walk(c)) |d| { yield d; }`. It runs as one loop over an explicit stack,
// so values arrive depth-first with no call per node and no depth limit.
gn walk(n: Node) Node {
    for (children(n)) |c| { yield c; for (walk(c)) |d| { yield d } }
}
for (walk(root)) |n| {
    if is_function(n) { prune }  // do not descend below n
    ...
}
// `prune` skips the delegations after the current value's yield, up to the
// next yield of the same call; the rest of the body still runs. One call's
// body runs to completion before its values reach the consumer, so the
// generator's own effects happen earlier than inline expansion would order
// them. Generators that recurse through each other remain an error.

// defer: run when the enclosing block exits — by reaching its end, return,
// break, or continue — in reverse order of registration. A block's value and
// a return value are computed first. Deferred code cannot itself return,
// break, or continue out of the block. It does not run on traps.
{
    defer close(handle)
    use(handle)
}

// Result[T, E] (std/Result.utu, in the prelude): a value or an expected error.
// `try r` is r's value when it is ok; else the function returns r's error.
// The function must return Result[U, E], the same E (never converted).
// `try { … } catch …` stays the host form; `try` before anything else is this.
// errdefer: a defer that runs only on an error return (a try returning, or a
// return or expression body whose Result is an error, tested where it returns),
// with the pending defers, newest first. Only in a function returning a Result.
// Neither is allowed in a generator. See docs/errors.md.
fn quarter(n: I32) Result[I32, Str] {
    errdefer log("failed")
    let h = try half(n)
    return half(h)
}

// bind (let)
let x: I32 = expr
let _ = expr      // evaluated, its value dropped; `_` may repeat and is never read

// assert / fatal
assert cond            // in `utu test`, a failed `assert a == b` prints both sides: Failed assert: 3 == 4;
                       // of `a and b`, the half that failed; of `a or b`, both; and of a call,
                       // the named values it was given: `is_big(n)` is false, n = 1
fatal

// break: leave the innermost loop; `break name` leaves the block `name: { … }`
// around it (loops between included, a closure's body not), and
// `break name v` gives that block the value v. The block's value is its
// last statement's, or a break's; its defers run as it is left.
break
break found
break found i * 10

// labeled block
found: { ... }
```

---

## Template strings

```
`Hello, ${name}! You are ${age} years old.`
```

A template string is text between backticks, with `${expr}` wherever a value
goes. It is a `Str`: its pieces joined with `+`, left to right, where each
`${expr}` is `expr.str()` and text is a string literal. So the example is

```
"Hello, " + name.str() + "! You are " + age.str() + " years old."
```

Empty text is left out (`${x}` alone is `x.str()`, ` `` ` is `""`).

- `I32`, `U32`, `I64`, `U64`, `F32`, `F64` and `Bool` have `str` (as
  JavaScript's `String()` writes them; an `F32` as the shortest decimal
  that reads back as the same `F32`, so `0.1` and not `0.10000000149…`),
  and so does `Str` (the string itself, at no cost). A type takes part by
  having one, as `x.str()` would call it: `fn Point.str |self| () Str { ... }`.
- A value with no `str` is an error at its `${…}`: `No method
  P.str`. A nullable one is too; unwrap it first (`${x orelse "none"}`).
- Any expression fits in `${…}`, braces, blocks and other template strings
  included.
- The text may span lines (a line break is as the file has it). Escapes are
  a string's: `\n`, `\t`, `\r`, `\b`, `\f`, `\uXXXX` (four hexadecimal
  digits, or it is an error), and `\c` for any other c is c (so `` \` ``,
  `\$`, `\"`, `\\`). A `$` not followed by `{` is text (`$5`), and `\${` is
  the text `${`.

## Builtin static methods

Some types expose static methods that are not operator overloads.  
These live on the module and are called with `T.method(...)` syntax:

```
I32.clz(x)        // count leading zeros — I32, U32, I64, U64
I32.ctz(x)        // count trailing zeros; I32.popcnt(x) its one bits
F32.sqrt(x)       // sqrt, floor, ceil, etc.
Str.from_code_point(n)  // a one-character string of a code point
I31.get_s(x)      // I31 ref unbox (get_u: unsigned)
T1.null           // null reference for type T1
```

---

## Memory arrays (`mem`)

A top-level `mem` declares a resizable array of scalars that is its own wasm
linear memory (multi-memory). It is for bulk data that a hot loop reads: source
bytes, lexer tables, flat IR columns, buffers handed to the host.

```
mem src: U8            // one linear memory, starts empty
mem node_lhs: I32
export mem pixels: F32 // also exported to the host as "pixels"

src.push(b)            // append, growing the memory when full
let c = src[i]         // read: U8/I8/U16/I16 widen to I32
src[i] = c             // write: narrow kinds keep the low bits (a literal must fit)
src[i] += 1            // compound assignment evaluates i once
src.len();  src.cap()  // elements in use / that fit without growing
src.reserve(n)         // make n elements fit
src.resize(n)          // reserve(n), then len = n (contents are kept)
src.clear()            // len = 0
```

Element kinds: `U8 I8 U16 I16 I32 U32 I64 U64 F32 F64`, an integer enum (stored
as its declared integer), or a distinct type (stored as its base). Element `i` is at byte
`i * size` of its own memory, so a read is one load with no base pointer.
A safe build (`-O small`, `fast`, `debug`) checks each read and write against
`len()`: past it, the access traps. An unsafe build (`smallUnsafe`,
`fastUnsafe`) does not: an index past the end of the memory traps, and
anything below it is an ordinary load or store. Memories only grow
(doubling), up to 4 GiB each.

An initializer fills a mem when the module is instantiated, from a data
segment, and sets its length:

```
const mem prec: U8 = [0, 1, 1, 2]                // number literals
mem props: U16 = @embed/\ tables/props.bin \/    // a file's bytes, beside the source
const mem dfa: U8 = @comptime/\ build_dfa() \/   // runs during compilation
```

`@comptime` compiles a copy of the program (without its exports and tests),
evaluates the expression (one expression; it may `await`) to an `Array` of the
element's value type (`Array[I32]` for the narrow kinds), and embeds the result.
An expression may read another `@comptime` mem, which is evaluated first; one
that reads itself, or a mem that reads it back, is an error, and so is one that
runs over a hundred million loop rounds. An integer enum mem's values must be
its variants'. A `@embed` path is relative to the file that declares the mem.
A mem is declared at the top level of a file, and an imported file's mems are
its own (its functions and modules see them; the importer does not). A
`const mem` rejects writes, `push`, `reserve`, `resize`, `clear`, and `copy_in`.

The host reaches a mem through two methods; a mem that uses either is created by
the host and imported:

```
using JS from std:JS                  // view() needs it, under any alias
src.copy_in(Fs.readFileSync(path))    // ArrayBuffer, typed array, or string (UTF-8); len = elements copied
Fs.writeSync(1.0, out.view(0, out.len()))   // a JS.Uint8Array over the elements, no copy
```

A view is a `JS.Uint8Array`, `JS.Float32Array`, and so on for the element kind,
and stops seeing the memory once the mem grows.
To copy bytes to and from an `Array[I32]` instead, use `std:Bytes`
(`Bytes.from_js(view)`, `Bytes.to_js(bytes)`).

Vectors of a mem's elements ([`std:Simd`](#vectors-stdsimd)), and copies
to and from an `Array`:

```
let x = buf.load_v128(i)       // elements i to i + 15/8/4/2: the lane type of the element (I32: I32x4)
buf.store_v128(i, v)           // any vector's 128 bits there
let s = buf.load_splat(i)      // element i in every lane
buf.copy_from(at, xs, start, n)   // buf[at ..< at + n] = xs[start ..< start + n], growing len to at + n
buf.copy_to(at, xs, start, n)     // xs[start ..< start + n] = buf[at ..< at + n]
```

Vectors read and write any index (not only multiples of their lanes); a
safe build checks the last element against the length. A U64 mem's vectors
are `I64x2` (wasm compares 64-bit lanes only signed). The array of
`copy_from` and `copy_to` holds the mem's element type (`Array[I32]` for the
narrow kinds); a `vec` has them too, but no vectors.

A byte mem (`U8`, `I8`) interns spans of itself in place, without copying:

```
let id = src.intern(start, stop)   // dense id (0, 1, …) of the bytes src[start ..< stop)
src.interned()                     // distinct spans so far
src.interned_start(id)             // where that id's first span starts
src.interned_size(id)              // and its length
src.intern_reset()                 // forget every id
```

The same bytes always get the same id. Ids refer to spans of the mem, so those
bytes must stay where they are. To intern text that is not in the mem, push it
first.

A `mem` is not a value: it cannot be stored, passed, or returned, and a local
or parameter of the same name hides it. Only top-level declarations are
allowed, because each one is a memory of the module, and a module has at most
100 memories (the JS API's limit): a program with more mems does not compile.
Declare the others as `vec`. The host reads and writes
an `export mem` through its `ArrayBuffer` (for example `TextEncoder.encodeInto`),
re-creating views after the memory grows. Measurements:
`benchmarks/control-flow/README.md`.

---

## Growable arrays (`vec`)

A top-level `vec` is the same array as a `mem`, held in a WasmGC array instead
of a memory. A program may declare any number; the host cannot see one.

```
vec node_kind: U8                     // an array, starts empty
const vec dfa: U8 = @comptime/\ build_dfa() \/
```

It has a mem's element kinds, initializers, methods, and `const`, except
`copy_in` and `view`, and it is never exported. Element `i` is `array[i]`.
Its capacity (`cap()`) is the array's length: its initial contents' count,
and when it must grow, the larger of what is needed and twice what it was
(the elements are copied to the new array). A safe build traps
past `len()`, as a mem's does; an unsafe one only past the capacity (Wasm's
check), and between the two reads or writes whatever is there.

An index or stored value is evaluated before the array is read, so
`v[f()] = g()` reaches the array as `f` and `g` left it, though they push to `v`.

---

## Globals and escape

```
// global constant
let pi: F64 = 3.14159

// A global says its type, unless its value starts with it: `T { … }`, or a
// function of T that gives a T. (A variant's literal gives its enum.)
let seen = StrMap[Bool].new()
let state = State { query: "", open: false }

// computed global: any expression. A wasm start function sets the computed
// globals in the order written, each after the globals its initializer reads
// (directly, or through the functions it calls; a closure it makes counts as
// called), so none is read before it is set. Globals that need each other
// are an error. Across files: an imported file's global read by the
// entry's is set first.
let table: Array[I32] = build_table()

// DSL expressions — @name/\ body \/
// builtins: @es (JavaScript), @utu (utu source), @ir (raw IR xml), @wat (WAT, below)
// body is raw text handed to the named DSL module at compile time; the first
// \/ ends it, except one closing a nested @name/\ (a bare /\, as in a regex
// /\s+/, is text, and so is a "string")
let foo: fun(I32, I32) I32 = @es/\ (a, b) => a + b \/
let value: F64 = @utu/\ some.utu.expr \/
```

---

### WebAssembly text (`@wat`)

A function whose whole body is `@wat/\ … \/` is written in WebAssembly text:

```
fn rotl(x: I32, k: I32) I32 => @wat/\ local.get $x local.get $k i32.rotl \/

fn triangle(n: I32) I32 => @wat/\
        (local $acc i32) (local $i i32)
        (block $done
          (loop $next
            (br_if $done (i32.gt_s (local.get $i) (local.get $n)))
            (local.set $acc (i32.add (local.get $acc) (local.get $i)))
            (local.set $i (i32.add (local.get $i) (i32.const 1)))
            (br $next)))
        local.get $acc
    \/
```

- The parameters are locals, named as in utu (`$x`) or numbered; `(local …)`
  declarations come first. Instructions are flat or folded, as in any WAT.
- It takes and returns `I32`, `U32`, `I64`, `U64`, `F32`, `F64`, `Bool`,
  `M32`, `M64` (each `i32`, `i64`, `f32` or `f64`), or `V128`, `M128`
  (`v128`), written out (not a module's type parameter), and is a plain
  function (no `|self|`, not a generator). A
  `Bool` it returns is 0 or 1: the code is trusted to leave one.
- Every numeric and vector instruction, constants, locals, `block`, `loop`,
  `if`/`else`, `br`, `br_if`, `br_table`, `return`, `select`, `drop`,
  `unreachable`, `nop`. A @wat function computes on its arguments: it has no
  memories, globals, calls or references. A block has at most one result
  (no `(param …)`, no `(type …)`: those would need types in the module).
- Numbers are written as WAT writes them (`0xff`, `1_000`, `0x1.8p3`,
  `nan:0x200000`); a float is rounded once, to the nearest, and one beyond
  its type's range is a mistake.
- It is checked as the engine checks it (each instruction's operand types,
  labels, what the body leaves), and a mistake is reported at its place in
  the text: `i64.add needs an i64, not an i32`.
- The function is the code written, in the module as written; calls to it
  are calls.

The assembler (src/wat/assemble.js) runs in the compiler's host, not in the
compiler: the self-hosted compiler finds the @wat functions, its driver
assembles them, and the compiler puts the code in the module.

---

## Doc comments

```
//! Plane geometry: *points* and the distances between them.

/// The Euclidean distance between `a` and `b`:
/// $ d(a, b) = sqrt((a_x - b_x)^2 + (a_y - b_y)^2) $
/// See @Point.
fn distance(a: Point, b: Point) F64 { … }
```

`///` lines just before a declaration (a function, type, field, variant,
module, global, …) document it; `//!` lines at the top of a file document
the file. Their text is [Typst](https://typst.app) markup: `*strong*`,
`_emphasis_`, `` `code` ``, lists, `$math$`, `#link("…")[…]`; `@Name`
refers to the declaration named so.

`tools/utudoc/utudoc.mjs <paths…> -o docs.pdf` typesets a codebase from
them, with each declaration's signature colored as the compiler reads it
and its names linked to their declarations; its contents list what is
documented. The editor shows them on hover, as Markdown. The self-hosted
compiler is documented so: `bun run build --docs` writes `dist/compiler.pdf`.

---

## Tests and benchmarks

```
test "description" {
    ...
}

bench "description" {
    // setup
    ...
    measure {
        //interesting code
        ...
    }
}
```
- `utu bench file.utu [-O mode]` builds each bench as an export `__bench_k(n)`
  (the setup once, then the measured block n times), warms the engine up,
  doubles n until a run takes 20 ms, and prints the median time per
  iteration of 11 runs, less the setup's own time.
- `utu check` (and a test build) type-checks benches as it does tests.
