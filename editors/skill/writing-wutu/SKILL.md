---
name: writing-wutu
description: Load before writing or reviewing a Wutu site or component (html { }, wn, @wutu, @reactive, @document CSS). Covers pages, components, state, events, bindings, and the markup and CSS rules for every Wutu UI. Load writing-utu too for the language itself.
---

Authority: what `bun cli/utu.mjs check FILE` accepts > docs/language/wutu.md > examples/wutu-five, examples/wutu-reactive. Check every snippet; preview with `bun cli/utu.mjs FILE`, build with `bun cli/utu.mjs build FILE -o dir`.

## A page

```utu
using List from std:List

struct Todo:
    | id: I32
    | title: Str
    | done: Bool

struct State:
    | draft: Str
    | todos: Array[Todo]

let state = State { draft: "", todos: [Todo { id: 0, title: "Write utu", done: false }] }

wn sheet() {
    @document {
        :root {
            --space: 1rem
            --ink: oklch(25% 0.02 260)
        }
        ul.todos {
            display: grid
            gap: var(--space)
        }
        li {
            display: grid
            grid-template-columns: auto 1fr
            gap: var(--space)
            color: var(--ink)
        }
    }
}

wn row(t: Todo) {
    li {
        input {
            type = "checkbox"
            .checked = t.done
            on change {
                t.done = not t.done
            }
        }
        | t.title
    }
}

html {
    head {
        title {
            "Todos"
        }
        | sheet()
    }
    body {
        main {
            form {
                on submit |e| {
                    e.preventDefault()
                    let next = Todo { id: state.todos.len(), title: state.draft, done: false }
                    state.todos = List[Todo].append(state.todos, next)
                    state.draft = ""
                }
                input {
                    bind:value = state.draft
                }
                button {
                    "Add"
                }
            }
            ul.todos {
                for state.todos |t| key t.id.str() {
                    | row(t)
                }
            }
        }
    }
}
```

## Pages, components, state

- Page: top-level `html { head { … } body { … } }`, reactive by default; an optional `@document { … }` CSS block goes first inside it (`html { @document { … } head { … } … }`), never at the file's top level. A sheet shared by pages is a `wn sheet() { @document { … } }` rendered with `| sheet()` in head.
- Components: `wn name(params) { template }`, or a struct listing `Component`/`C` with `wn C[T].render |t| () { … }`. Insert with `| value` or `|> expr`.
- Elements `tag.class#id { … }`; inside, `prop: value` is CSS, `name = "v"` an attribute, `.prop = e` a DOM property (`.indeterminate = some`), `"text"` literal text, `| value` computed text (`| `${n} selected``: a template string needs the `|`).
- Events `on click { … }` or `on click |e| { … }`; bindings `bind:value = s.text` (`checked number group values files`): `group` is a radio group's one `Str`; checkboxes bind `bind:checked` each (or `.checked = has(x)` with `on change { toggle(x) }`).
- `tag as name { … }` names an element, typed (`dialog as box` is an HTMLDialogElement): `on click { box.showModal() }`, `box.close()`, `input as field` then `field.focus()`. Prefer it to `getElementById`, which gives a plain HTMLElement. Name the element before any `for` whose handlers use it (a loop's body is built where it stands).
- Children: `if c { … } else { … }`, `for items |item| key item.id { … }`; the index is the second capture, a U64, `for items |item, i| key i.str() { … }` (`i.i32()` to pass it on) (not utu's `for (xs, 0 ..< n)`).
- A computed CSS value goes in braces: `li { --h: { `${h}%` } }` sets the custom property per element; the sheet reads `var(--h)`.
- In `@reactive` views mutate state, not managed nodes; handlers re-render automatically, and a handler that awaits re-renders again when it settles (`on click { … }` may await as it is; a closure you write out that awaits is a `pm`: `on submit = pm(e) { … }`, `let load = pm() Void { … }`) (load with `await` in a `try … catch`; after it, check the answer is still wanted: `if state.query == query { state.hits = text }`). A `.then`, subscription or other callback JavaScript calls (timers, `requestAnimationFrame`, observers too) re-renders after it too: never call `wutu.refresh()` for it. A helper that wants a redraw calls `wutu.redraw()` (one, after what runs now), not `refresh()` (at once, so a second one from a handler). Timers: `on mount { wutu.interval("tick", 1000.0, cl() Void { s.n += 1 }) }` re-renders its owner each tick (no `refresh()` needed) and stops when the element goes. Once, later: `let later: fun(cl() Void, F64) Void = @es/\ (f, ms) => setTimeout(f, ms) \/`, then `later(cl() Void { … }, 800.0)`.
- `@wutu/\ … \/` is the template as an expression; `@style sheet()` installs a `@css` sheet, before the root or in any element (not in an `if`, `for` or `match`).
- A template is a `wn`; a `let` goes at the top of its body, or in the element, `if`, `for` or `match` arm that uses it (`for xs |x| key x.id { let label = promote x.year { |y| => y.str(), ~> "none", } li { | label } }`, a statement a line), and is seen to the end of those braces. One that reads an `as` name beside it (`dialog as box { … }`, then `let show = cl() Void { box.showModal() }`) is set once that element is made: use it below the element or in a handler. Use `fn … Externref { …; return @wutu/\ … \/ }` only when it needs other statements first, and `fn … ?Externref` for a part that may be absent. Repeated markup is a `wn`, not copies.
- An attribute takes a `Str` (`data-kind = kind.str()`), or a `?Str` whose `null` leaves it off (`data-mode = mode`, `mode: ?Str`: one `wn` for both); a `match` works in an attribute value or a hole, and its arms are values (`| match s.phase { Phase.Scored => `Score: ${s.score}`, ~> "", }`), not elements: for elements use `if`. Don't name a `wn` parameter `on`.
- A checkbox or radio reports with `on change`, not `on click`. `bind:value` binds only a `Str`. A select of an enum: bind a `Str`, write the options from the enum, and read it back by name:

```utu
enum(U8) Sort:
    | price
    | name

struct State:
    | sort: Str

let state = State { sort: "price" }

fn chosen() Sort {
    for (0 ..< Sort.count()) |i| { if Sort.name(Sort(i)) == state.sort { return Sort(i) } }
    return Sort.price
}

html {
    body {
        select {
            bind:value = state.sort
            for (0 ..< Sort.count()) |i| key i.str() {
                option {
                    value = Sort.name(Sort(i))
                    | Sort.name(Sort(i))
                }
            }
        }
        p {
            | match chosen() { Sort.price => "by price", ~> "by name", }
        }
    }
}
```

- Page state is a global (`let state = State { … }`; one whose value does not start with its type says it, as with `@stored`: `let saved: Saved = @stored/\ … \/`); `@stored/\ T "key" default \/` persists it (wutu.md, Bindings and typed persistence); a field added later takes the default's value (in an array's element, a zero), and data that no longer fits is set aside in `key:unread`. A stored struct holds only structs, `Array`, `Str`, `Bool`, `I32`, `F64`: an enum field is an `I32` (`col.i32()` in, `Column(n)` out). Arrays in state are replaced, not pushed: `std:List` `append`/`remove_at` return copies; remove by key with `state.items = state.items filter |x| { x.id != id } collect`.
- In a Wutu template `for (xs filter |x| { … }) |x|` works; outside it, write `xs filter … each |x| { … }` ("Unfinished pipeline").
- A component's own static CSS goes in `@scoped { … }`, first in its `wn` (after any `@document`): it reaches the root (`:scope`) and what is inside, stops at a nested component with its own `@scoped`, and beats `@document` whatever the specificity. The `wn` needs one root element; a page's `html` takes `@document`, not `@scoped`.
- Sheets: `wn sheet() { @document { … } }`, rendered from the root. A site build minifies all `@document` CSS into `app.HASH.css`, in module order (a module after its imports), so don't rely on order across modules of the same specificity; use `@layer`. A declaration ends at its line's end; a value continues only when the line ends in `,`. Never close two blocks on one line (`} }`). Element-local `prop: value` is for per-element computed values; static CSS goes in the sheet: tokens, resets and page rules in `@document`, a component's rules in its `@scoped`.

## Markup and CSS rules

Apply by default for all Wutu UI output unless the user explicitly asks for legacy behavior. Primary objective: minimize DOM depth and element count while preserving semantics and accessibility.

- Every element carries content or is interactive: no wrapper `div`s. Lay out with grid/subgrid on the content elements themselves (the `li` is the grid, the `button` is the card). Decoration is `::before`/`::after`, counters and backgrounds.
- No `top/right/bottom/left` nudging when a layout primitive can do it. Never `position: relative` or `position: absolute`, in any case (overlays, popovers, fallbacks included): overlap is grid, floating UI is anchor positioning.
- Top-down and contained: grid. Top-down and out of flow (floating UI): anchor positioning with `position: fixed`. Bottom-up and contained: flexbox. Overlap (badges, markers, stacked layers) and known-aspect-ratio compositions: grid.
- Size and container queries are a last resort.
- Semantic elements (`main section article nav button` …). `background` images for decoration; `img` only for content.
- `stretch` sizing (`inline-size: stretch`, `block-size: stretch`) to fill a container, not `100%` plus `box-sizing` fixes. `rem` for sizing; `px` only for borders and hairlines. `clamp()` for fluid type and spacing over breakpoint steps. Logical properties (`margin-inline`, `padding-block`).
- `gap` over margins. On one layout boundary use margin or padding, not both, unless there is a strong, explicit reason.
- z-index scale `0, 1, 10, 100` only.
- Tokens as CSS variables for spacing, radius, color and type; no color literals in component rules. Author colors in `oklch()`/`oklab()`; derive them with `color-mix(in oklab, …)`.
- Animate `transform` and `opacity`, never `width height top left margin`. `will-change` only while animating. `contain`/`content-visibility` deliberately on large regions. No heavy `filter`, `backdrop-filter` or large blur shadows unless required.
- No `!important`, except documented utility escape hatches.
- Prefer cutting-edge CSS. Target Chrome and Safari only.
- Features worth reaching for. Before relying on one not listed here, check it in both (installed Chrome via Playwright's `channel: 'chrome'`, since bundled Chromium lags; Safari through Playwright WebKit).
  - Use these (both browsers have them):
    - Anchor positioning (`anchor-name`, `position-anchor`, `position-area`, `anchor()`, `position-try-fallbacks`, `@position-try`).
    - Scroll-driven animations (`animation-timeline: scroll()` / `view()`) instead of scroll listeners.
    - Cross-document view transitions (`@view-transition { navigation: auto }`).
    - `transition-behavior: allow-discrete` (with `@starting-style`) to animate `display`, `overlay` and popover/dialog enter and exit.
    - `stretch` sizing.
    - `margin-trim: block` (or `inline`) on a container, so its children's edge margins don't add jank or an extra scroll box.
    - `:past` and `:future` (`::cue(:past)`, `::cue(:future)`) to style timed text as it plays, not a JS `timeupdate` handler. Not `:current` (Safari lacks it).
    - The inline `if()` function (`padding: if(media(width > 40rem): 2rem; else: 1rem)`).
  - Suggested: `text-wrap: pretty` for body text (`balance` for headings).
  - Not these: `initial-letter` (Safari has only the prefixed form), `interpolate-size` and `calc-size()` (Chrome only), `fit-content()` outside grid (neither).
- No vendor prefixes (`-webkit-` …) unless there is truly no other way.
- All or nothing: gate the site's required features with one `@supports` query. A browser missing any of them gets an "unsupported browser" page, not a fallback layout; no second set of overlapping styles.
