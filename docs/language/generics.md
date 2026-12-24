# Generics

A module's type parameters make generic types: `mod Stack[T] { … }` is a
template, and `Stack[I32]` and `Stack[Str]` are two instances, each checked
and compiled on its own, with T replaced by its argument. A function takes
its own type parameters with `$T` (below): `fn max(a: $T, b: T) T`.

A generic function's body is checked for each type it is used with, so one
nothing uses is not checked. In a library (a file with no `main` or `html`),
`utu check`, `utu test` and `utu build` warn of each in its mods: `Box.bad is
never checked: it is generic, and nothing here uses it`. Call it in a `test`.

```utu
mod Stack[T] {
    struct &:
        | items: Array[T]
        | size: I32
    fn &.new(fill: T) & { return &{ items: Array[T].new(16, fill), size: 0 } }
    fn &.push |s| (v: T) Void { s.items[s.size] = v; s.size += 1 }
    fn &.pop |s| () T { s.size -= 1; return s.items[s.size] }
}

let nums: Stack[I32] = Stack[I32].new(0)
using Stack[Str] |Words|          // an alias for one instance
```

A global in a generic module is one per instance, as its functions are:
each instance has its own, of its own type, set by its own initializer. The
type and initializer can use T, `&`, and the module's own types and
functions. A global that uses none of them (`let limit: I32 = 64;`) is
still one per instance. Outside, an instance's global is read by its path,
`Stash[I32].items`, as a plain module's is by `M.items`.

```utu
using console from std:console
using Buffer from std:Buffer

mod Stash[T] {
    let items: Buffer[T] = Buffer[T].new()
    fn add(x: T) Void { items.push(x) }
    fn size() I32 { return items.len() }
}

main {
    Stash[I32].add(1)
    Stash[Str].add("a")
    console.log(Stash[I32].size())  // 1: Stash[Str] has its own items
}
```

Only the instances the program names are made. Globals are set as the
program starts, each after the globals its initializer reads, across
instances too; a cycle is an error ("Globals b and a each need the other
set first", with a note naming the instance). An `@es` binding is host
code, not a value the module holds: it is not copied per instance, and
each instance imports it at its own type.

A module can promote a function instead of a type. `fn &(…)` is called as
the module itself, and `M[A]` alone is that function as a `fun` value:

```utu
mod twice[T] {
    fn &(x: T) Str => `${x} ${x}`
}

let s = twice[I64](7)    // "7 7"
let f = twice[Str]       // fun(Str) Str
```

A module's `&` is a type or a function, not both. A module promoting a type
is capitalized (`Stack`), one promoting a function lowercase (`twice`); one
promoting nothing (`mod geo`) is either.

## Bounds

A type parameter can list protocols its argument must implement, the way a
struct lists the protocols it implements:

```utu
mod Sorted[T[Ord]] { … }
mod Map[K[Hash, Eq], V] { … }
```

Inside the module, a T has the protocols' methods, getters, and setters:
`a.cmp(b)`, `x.name`. Since each instance is compiled for its own T, a call
is the call of that type's implementation, chosen when the instance is
checked: no dispatch and no boxing, so a scalar can be a T as well as a
struct.

```utu
using console from std:console
proto Ord:
    | cmp(&) I32                   // & is the implementing type

struct Version[Ord]:
    | major: I32
    | minor: I32

fn Ord[Version].cmp |a| (b: Version) I32 {
    return if a.major != b.major { a.major - b.major } else { a.minor - b.minor }
}
fn Ord[I32].cmp |a| (b: I32) I32 { return a - b }

mod Largest[T[Ord]] {
    fn of(xs: Array[T]) T {
        let best = xs[0]
        for (xs) |x| { if x.cmp(best) > 0 { best = x } }
        return best
    }
}

main {
    let versions = [Version { major: 1, minor: 4 }, Version { major: 2, minor: 0 }]
    console.log(Largest[Version].of(versions).major * 100   // 2
        + Largest[I32].of([3, 9, 4]))                       // 9: 209
}
```

A type implements a bound when it has, for each method, an implementation
`fn P[T].m` with the method's signature, and for each getter and setter, a
field of that name and type:

| T | implements P with |
|---|---|
| a struct | `fn P[T].m` (listing P, `struct T[P]:`, also lets an `Array[P]` hold it) |
| a scalar or `Str` | `fn P[I32].m` |
| an enum | `fn P[E].m` on the enum itself, an `alt` over its variants |
| every instance of a generic module | `fn P[&].m` inside the module |

In a protocol, `&` is the implementing type: `cmp(&) I32` takes another of
the same type, so `Ord[I32].cmp` takes an I32 and `Ord[Version].cmp` a
Version. Only a bounded T can call a member that uses `&`; a protocol value
(an `Array[Ord]` element) cannot, since which type `&` is is not known
there. `P.m(x, …)` is `x.m(…)`, said by protocol: `Ord.cmp(a, b)` calls
a's `fn Ord[A].cmp`, a T, a struct or a scalar, and `Shape.area(s)`, s a
Shape value, whichever type's s is.

A protocol's own function, `fn Counter.tick |c|`, is a method of a T
bounded by Counter, as of a Counter value: `c.tick()` calls the T's own
`tick` if it has one, else Counter's (when two bounds both have one, say
which: `Counter.tick(c)`). Counter's is checked for each T, as the module
is, so a scalar, Str or enum T works too, and `c.step()` in it is T's
`fn Counter[T].step`, even when T has another protocol's step as well. So
is `x.step()` on an `x: T` whose bounds have one step between them.
`Counter.tick(x)` works on any implementor. On a value of a concrete
struct, say `b` of `struct ByOne[Counter]`, `b.tick()` is "No method
ByOne.tick": write `Counter.tick(b)`, or hold it as a Counter
(`let c: Counter = b; c.tick();`).

A bounded parameter passes its bounds on: in `mod Ranking[T[Ord, Named]]`,
`Order[T]` is an instance whose T implements Ord.

A protocol declared in a mod is named by its path, in a bound or in a
struct's list alike: `mod Sorted[T[m.Ord]]`, `struct Tri[shapes.Area]:`.
A type declared in a mod is too, where it implements one:
`fn Area[geo.Sq].area |q| () I32 { … }`.

## Functions: `$T`

A parameter typed `$T` makes T a type parameter of the function. Each call
binds it to that argument's type, and the other parameters and the result
write `T`; `Array[$T]`, `?$T`, and `cl($T) $U` bind from inside a type.

```utu
fn max(a: $T, b: T) T { return if a > b { a; } else { b; }; }
fn first(xs: Array[$T]) T { return xs[0]; }

max(3, 7)           // max[I32]
max(1, big)         // big: I64. A literal waits for an argument that is not one: max[I64]
first(["a", "b"])   // first[Str]
```

- Each T is bound in one place, its `$T`, so every T comes from an argument:
  a second `$T` is an error (`$T twice: bind it once, then write T`).
- Arguments are matched against their parameters' types, left to right, the
  closures last, so one may leave its types out:
  `apply(3, cl(x) { return x.str() })` with `f: cl($T) $R` reads x as an I32 and
  gives a Str. T is never inferred from the result.
- What no argument says is an error (`Cannot tell what T is from this call`):
  write the closure's types.
- Number literals alone bind T as a literal would be typed alone: the
  first of I32, U32, I64, U64 that fits them all, F32 or F64 for floats.
- The body is checked once per binding, as a module instance is: one that
  does not fit (`x.str()` for a struct with none) is a mistake there, with
  the call marked `as f[Point] here`.
- A `$T` function named as a value binds T from the `fun(…)` it is given
  (`let g: fun(I32) Str = show;`), a mod's or a type's too
  (`Box[I32].pair`); with none, it is an error.
- In a generic module too, beside its own parameters, and on a method:
  `mod Box[T] { … fn &.map |b| (f: cl(T) $R) Box[R] => … }`.

`console.log(x: $T)` is one: it prints `x.str()` for any x that has one.

## What is checked

Each instantiation in your files is checked against the bounds:

```
 ERROR  Point does not implement Ord (Order's T needs it)
12 │     Order[Point].max(p, q);
   │           ━━━━━
   │           ╰─ no cmp
41 │ mod Order[T[Ord]] {
   │             ───
   │             ╰─ needs Ord
```

An unbounded T keeps working as a template: whatever its argument has, the
instance can use. But a protocol's method on a T needs the bound, and the
error says where to put it:

```
 ERROR  T has no method cmp; bound it: mod Largest[T[Ord]]
  fix   bound T by Ord
```

A bound that names anything but a protocol is an error, and so is passing
an unbounded parameter to a module that bounds it (`Order[V]` inside
`mod Ranked[V]`).

## std:Ord

`std:Ord` has `Ord` for I32, U32, I64, U64, F32, F64 (NaN ties with
everything), and Str (by UTF-16 code units, as JavaScript's `<`), and
`Order[T[Ord]]`, what a bounded module does with it:

| function | |
|---|---|
| `max(a, b)`, `min(a, b)` | the greater, the lesser (a, when they tie) |
| `clamp(x, low, high)` | x, or the nearer end |
| `sort(xs)` | in place, stable, O(n log n) |
| `is_sorted(xs)` | |
| `search(xs, x)` | where x is in sorted xs, or -1 |
| `max_of(xs)`, `min_of(xs)` | the greatest, the least (the first of a tie) |

```utu
using Ord from std:Ord            // the protocol, to implement it
using Order from std:Ord

fn Ord[Version].cmp |a| (b: Version) I32 { … }

let words: Array[Str] = ["pear", "fig", "apple"]
Order[Str].sort(words)            // apple fig pear
Order[Version].max_of(versions)
```

See [examples/bounds.utu](../../examples/bounds.utu).
