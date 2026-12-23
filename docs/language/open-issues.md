# Open issues before 1.0

From an outside review of the language on 2026-12-23: a reader new to utu
wrote six programs and logged what went wrong. Each issue was reproduced at
`705b1114`. "Breaks code" means a later fix would change what existing
programs mean, so it must be settled before 1.0.

## Wrong answers and lost data

1. **A line that starts with `-` is dropped.** Fixed 2026-12-23.

   ```
   let total = base
       - discount        // a statement of its own: total is base
   ```

   A line that starts with `+`, `*`, `and` or `or` goes on with the one before.
   Now: a value nothing uses is an error.

2. **`@stored` loses data when its struct changes.** Fixed 2026-12-23. Add a field, and
   what was stored no longer fits: the defaults load, and are saved over it.
   Now: a missing field takes its default, and what cannot be read is
   kept in `KEY:unread`.

3. **An ignored `Result` says nothing.** Fixed 2026-12-23.
   `save(false)` fails and the program goes on. Now: an error unless it is read
   (`let _ = save(…)` to ignore it). Still open: `Result.ok(x)` does not take its
   types from the type expected; `alt` does not read a `Result`; `try` does not
   convert error types. Goldshelf's app uses `Result` nowhere.

4. **An `await` inside a called function is invisible at the call.** Breaks code.
   Undecided.

   ```
   if balance >= n { audit(); balance -= n }   // audit awaits
   ```

   Two withdrawals of 80 from 100 leave -60. The review wants `await f()` at such
   calls; against it: that marks every caller, which utu has avoided. There is
   also no way to start utu work without waiting for it: `let p: Promise[I32] = load(3)`
   is an error.

## Types

5. **One `fun` value changes what another may do.** Breaks code. Undecided. Using an
   awaiting function as a `fun(I32) I32` value makes an unrelated `cl` that calls
   any `fun(I32) I32` an error ("A cl cannot await"). Idea: say "may await" in the
   `fun` type.

6. **Your own mods have no private fields.** Breaks code. Undecided. From another
   file, `a._balance = -500` and `a._audit()` work. Idea: std's rule for `_` names,
   for every mod.

7. **A pipeline's index is a U64.** Breaks code. Undecided. `xs map |x, i| { x * i }` is
   "No * for I32 and U64", though `len()` and literals are I32. Idea: an I32 index.

8. **`StrMap.get` has no answer for "not there".** Breaks code. Undecided. It needs a
   default, so a map of structs needs a dummy or a `has` first. Idea: `get(key) ?V`,
   with `orelse` for the default.

## Compiler bugs

9. **An unwritten closure type can build invalid Wasm.** Fixed 2026-12-23. With
   `fn apply(x: I32, f: cl(I32) $R) R`, calling `apply(3, cl(x) { return "s" })`
   passes `utu check` and then does not load. Writing `cl(x: I32) Str` avoids it.

10. **A generic type's method cannot have a `$R` of its own.** Fixed 2026-12-23.
    `fn &.map |t| (f: cl(T) $R) Box[R]` says "map takes cl(I32) I32, got cl(I32) Str".

## From Goldshelf's app

Reported by its agent on 2026-12-23, from the 35 `@es` blocks it still needs. Not
reproduced here yet. Undecided; none blocks it, and none breaks code to add later.

- **No public way to run a callback without a Wutu redraw** (6 blocks; matters most
  to it): keydown, resize and blur listeners that usually do nothing, and a
  `requestAnimationFrame` drag loop. Its app reaches into
  `globalThis.__utuWutu.quietly`; std's `wutu.quietly` cannot be called from utu code.
- **`Str.replace` and `Str.split` do not take a `RegExp`** (7 blocks). `Str.match` does,
  and so does `new Browser.String(s).replace(re, "x")`.
- **`alt` does not narrow an `Externref`** (3 blocks). `alt n { Browser.Element |e| => … }`
  works on a `Browser.Node`, but a `wn` gives an `Externref`.
- `for (entries) |e|` does not read a host array (`Browser.IntersectionObserverEntry[]`).

## Can wait

- A null check does not narrow: after `if x == null { return 0 }`, `x + 1` is "No + for ?I32".
- A call through a `cl` costs about 40 to 60 ns, one through a `fun` far less (the
  engine may remove the test loop, so the ratio is not reliable). Idea: make the JS
  function only when a closure crosses to JS.
- `a?.n orelse 0` on a number makes its `?` and takes it apart again, where the same
  `promote` does not: `utu check --fix` on Goldshelf's app (33 rewrites) added 283 bytes.
- No `==` for structs, arrays or plain enums; no `match` on strings.
- A caught error is an `Externref`: `e.message` is "Externref has no field message".
- Generic code nothing uses is not checked in a program, only warned about in a library (deliberate).
- Messages that did not help: "Takes 2, given 1" does not name the missing argument;
  "Unclosed string" does not mention `\\` strings; "Expected Job, got ?Job" after a null
  check does not say that checks do not narrow.
- Opinion: `alt` and `match` could be one word.
