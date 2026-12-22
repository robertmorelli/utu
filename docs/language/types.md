# utu Types — name vs. representation

The compiler represents every concrete type with two separate concepts:

- **type-name** — the utu static type identity. Used by the typechecker.
- **type-repr** — the backend / runtime representation. Used by codegen.

The invariant:

> Typechecking is nominal over type-name.
> Codegen is representational over type-repr.

Two utu types may share a `type-repr` and still be distinct utu types
because their `type-name` differs. This is already how scalars work, and
it generalizes to every type.

## Examples

| utu type-name | type-repr            |
|---------------|----------------------|
| `I32`         | wasm `I32`           |
| `U32`         | wasm `I32`           |
| `M32`         | wasm `I32`           |
| `I64`         | wasm `I64`           |
| `F32`         | wasm `F32`           |
| `F64`         | wasm `F64`           |
| `Bool`        | wasm `I32`           |
| `Str`         | wasm `stringref`     |
| `Externref`   | wasm `Externref`     |
| `I31`         | wasm `I31`           |
| `Point`       | wasm-gc struct Point |
| `Shape`       | wasm-gc enum Shape   |

`I32`, `U32`, and `M32` are distinct utu types with distinct stdlib /
operator surfaces, but they share a wasm representation. The same
pattern applies to any future type that names an `Externref`-backed
host value: the names are distinct, the representation is shared.

## Consequences

**The typechecker compares by `type-name`.** Code like

```utu
let a: U32 = some_i32_value
```

is rejected even though both sides have the same `type-repr`. Same
holds for any pair of distinct nominal types that happen to share a
representation.

**Codegen ignores `type-name` for storage and ABI decisions.** It
resolves the utu type through the registry to its `type-repr` and uses
that. A wasm parameter, return type, struct field, or Array element is
chosen by representation, not by name.

**The split is uniform.** Every type — scalar, GC-heap, host-ref, or
parameterized module instance — records both `type-name` and `type-repr`
in the registry. There is no special case for scalars, no separate path
for host references, no dual mechanism. One registry, two axes.

## Host types

The `.d.ts` linker (`tools/dts`, see [TypeScript ABI](typescript-abi.md))
relies on this split. It gives each declared type its own type-name over one
`Externref` representation:

- `Browser.Document`, `Browser.Element`, `Browser.Node`, `Browser.Response`,
  … are distinct nominal types, all `Externref` underneath.
- The typechecker prevents accidental cross-assignment between them.
- Codegen treats them uniformly as `Externref` parameters and fields.

## Where this is enforced

- **Types** (`selfhost/types.utu`) records what each type is and its
  representation.
- **The checker** (`selfhost/check.utu`, `selfhost/resolve.utu`) compares by
  type-name.
- **Code generation** (`selfhost/gen.utu`, `selfhost/wasm.utu`) takes the
  representation.

If a change violates the invariant — the checker peeking at `type-repr`
or code generation branching on `type-name` — it does not land.
