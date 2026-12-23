import { wasmImports } from './wasm-imports.js';

// runtime/host-imports.js — the host half of utu's runtime contract
//
// The compiler's spec of a module says what runtime it needs; this builds the
// matching import object. Kept dependency-free and separate from the compiler
// because very different callers need it:
//
//   • the self-hosted driver's `instantiate` (src/selfhost/compiler.js)
//   • the standalone launcher `utu build-exe` generates, which is compiled by
//     `bun build --compile` and must not drag the compiler in
//
// Before this module existed the launcher carried its own copy, and adding the
// closure runtime to one did not add it to the other — `build-exe` on any
// program using a closure failed at instantiation with a missing import.

// The runtime is split into independent pieces on purpose. Bundlers cannot
// tree-shake across a runtime branch, so while this was one function with
// `if (closureSpec)` inside it, every program shipped the promise code, the
// JSPI code, and the closure code whether or not it used any of them —
// measured at 949 B gzipped for DeltaBlue, which uses none of the three.
// Importing only the needed piece brings that to ~134 B. Generated loaders
// should call the specific builders; `utuRuntimeImports` remains for callers
// that hold a document and want everything decided for them.

/**
 * Promise subscription. `p` is a real JS promise and `f` a real JS function, so
 * these are the identity — the platform call is written out in full only
 * because wasm cannot name `.then` itself.
 */
export function promiseImports(promiseSpec, utu = {}) {
  for (const op of promiseSpec?.ops ?? []) {
    if (op === 'promise_then') utu.promise_then = promiseThen;
    if (op === 'promise_catch') utu.promise_catch = promiseCatch;
  }
  return utu;
}

// `then` returns nothing to utu, so its derived promise is unreachable. A
// rejection of `p` passes through it only when `p` has no `catch`: with one,
// the derived promise would reject unhandled although the user handled it.
// A throw inside `f` (a trap) still rejects the derived promise unhandled.
const caught = new WeakSet();
export const promiseThen = (p, f) => { p.then(f, e => { if (!caught.has(p)) throw e; }); };
export const promiseCatch = (p, f) => { caught.add(p); p.catch(f); };

/**
 * `await` — the import is wrapped in WebAssembly.Suspending, which is what
 * actually suspends the wasm stack until the promise settles. There is no
 * compiler-side transform: utu emits an ordinary call and the host does the
 * work. One import per awaited value type, since wasm imports are monomorphic.
 */
export function awaitImports(promiseSpec, utu = {}) {
  for (const type of promiseSpec?.awaits ?? []) utu[`await_${type}`] = awaitImport(type.startsWith('null_'));
  return utu;
}

/** One `await_*` import; `await_null_N`'s value is nullable, so undefined is null. */
export function awaitImport(absent = false) {
  return suspending(absent ? async (p) => (await p) ?? null : async (p) => await p);
}

/** An import whose promise the wasm stack waits for. */
export function suspending(f) {
  if (typeof WebAssembly.Suspending !== 'function') {
    throw new Error(
      'utu: `await` needs JS Promise Integration (WebAssembly.Suspending), ' +
      'which this host does not provide — use `.then` instead, or run on a ' +
      'JSPI-capable host (Chrome 126+, Safari 27+, Node 23+, Bun)',
    );
  }
  return new WebAssembly.Suspending(f);
}

/**
 * Closure construction and invocation.
 *
 * `closure_new` closes a JS function over a wasm function reference and its
 * environment. The funcref arrives already callable, so there is no table
 * lookup — the result is an ordinary JS function, which is what makes a utu
 * closure usable as a JS callback anywhere. A null environment marks a decayed
 * `fun`, which has no environment parameter to prepend, unless flag 2 says
 * the environment is a capture (which may be null).
 *
 * The closure also keeps `record`, a wasm struct of the funcref and the
 * environment, under a symbol. A call from utu reads it back (`closure_rec`)
 * and calls the body itself with `call_ref`: the import returns at once, so
 * no JS frame stays on the stack and an `await` in the body can suspend. The
 * JS function stays the closure's identity (`===`, removeEventListener).
 *
 * Every `closure_call_*` field is the *same* function — invoking a JS callable,
 * for a JS function utu did not make (`closure_rec` gives null for it).
 * They differ only in wasm signature, since wasm imports are monomorphic, so one
 * shared implementation is aliased under every name the program needs. That
 * makes the cost of an extra arity one property assignment, not one function.
 */
const CLOSURE_REC = Symbol('utu.closure');

export function closureImports(closureSpec, utu = {}) {
  if (!closureSpec) return utu;
  if (closureSpec.new) utu.closure_new = closureSpec.sigs ? (a, b, c, d) => closureNew(a, b, c, d, closureSpec.sigs) : closureNew;
  utu.closure_rec = closureRec;
  for (const field of closureSpec.calls ?? []) utu[field] = field.startsWith('closure_await_') ? suspending(closureApply) : closureApply;
  return utu;
}

// flags: 1, the result is a Bool; 2, the environment is there even when
// null (a closure whose one capture is its environment); 4 and 8, a U32 or U64
// result (unsigned in JS); the rest, from bit 4, one plus an index into the
// module's `sigs`, a string of one letter per argument: b, a Bool (as 0 or 1);
// h (safe builds), a handle, never null (wasm would take null); n, nullable
// (undefined is null, as for host calls); 1 << 30, the body may await: its
// JS function is async, and gives its result as a promise. A decayed `fun` is
// one closure per function (a funcref is one JS function per wasm function),
// so `removeEventListener` finds the one `addEventListener` was given.
// (A fun given as a cl and as a pm is one of each.)
const DECAYED = [new WeakMap(), new WeakMap()];
const ASYNC = 1 << 30;
export const closureNew = (fn, env, flags, record, sigs) => {
  const fun = env == null && !(flags & 2);
  const known = fun && DECAYED[flags >>> 30].get(fn);
  if (known) return known;
  const body = flags & ASYNC ? promising(fn) : fn;
  const call = fun ? (...args) => body(...args) : (...args) => body(env, ...args);
  const kinds = sigs?.[((flags & ~ASYNC) >> 4) - 1];
  const invoke = kinds ? (...args) => {
    for (let k = 0; k < kinds.length; k++) {
      const c = kinds[k];
      if (c === 'b') args[k] = args[k] ? 1 : 0;
      else if (c === 'n') { if (args[k] === undefined) args[k] = null; }
      else if (c === 'h' && args[k] == null) throw new TypeError(`Wrong type from JavaScript: a closure's argument ${k + 1} is ${args[k]}`);
    }
    return call(...args);
  } : call;
  const plain = flags & ASYNC ? (flags & 13 ? (...args) => invoke(...args).then(v => flags & 1 ? !!v : flags & 4 ? v >>> 0 : BigInt.asUintN(64, v)) : invoke)
    : flags & 1 ? (...args) => !!invoke(...args)
    : flags & 4 ? (...args) => invoke(...args) >>> 0
    : flags & 8 ? (...args) => BigInt.asUintN(64, invoke(...args))
    : invoke;
  // (JavaScript calling it may change what a Wutu page shows: std:wutu redraws after it.)
  const closure = (...args) => {
    let result;
    try { return result = plain(...args); } finally { globalThis.__utuWutu?.touched?.(flags & ASYNC ? result : undefined); }
  };
  closure[CLOSURE_REC] = record;
  if (fun) DECAYED[flags >>> 30].set(fn, closure);
  return closure;
};
export const closureRec = closure => closure?.[CLOSURE_REC] ?? null;
export const closureApply = (closure, ...args) => closure(...args);

// The typed array each mem kind reads as.
const MEM_ARRAYS = {
  U8: 'Uint8Array', I8: 'Int8Array', U16: 'Uint16Array', I16: 'Int16Array', I32: 'Int32Array',
  U32: 'Uint32Array', I64: 'BigInt64Array', U64: 'BigUint64Array', F32: 'Float32Array', F64: 'Float64Array',
};

/**
 * Mems the host reads and writes (`copy_in`, `view`). Their memories are
 * created here and imported by the module, so these functions hold the memory
 * itself and need no reference to the instance.
 *
 *   copy_in(bytes)    copy an ArrayBuffer, a typed array, or a string (as UTF-8)
 *                     into the mem from element 0; returns the new length
 *   view(start, end)  a typed array over elements [start, end), sharing memory
 *
 * @param {Array<{name: string, kind: string, host?: boolean}>} mems  parsed `data-mems`
 */
export function memoryImports(mems, utu = {}) {
  const PAGE = 65536;
  for (const { name, kind, host, data } of mems ?? []) {
    if (!host) continue;
    // An initialized mem's data segment must fit when the module instantiates.
    const initial = Math.max(1, Math.ceil((data ? (data.length * 3) / 4 : 0) / PAGE));
    const memory = new WebAssembly.Memory({ initial, maximum: 65535 });
    const View = globalThis[MEM_ARRAYS[kind]];
    const size = View.BYTES_PER_ELEMENT;
    const fit = bytes => {
      const pages = Math.ceil(bytes / PAGE) - memory.buffer.byteLength / PAGE;
      if (pages > 0) memory.grow(pages);
    };
    utu[`mem_${name}`] = memory;
    utu[`mem_copy_in_${name}`] = value => {
      if (typeof value === 'string') {
        fit(value.length * 3);
        return Math.floor(new TextEncoder().encodeInto(value, new Uint8Array(memory.buffer)).written / size);
      }
      const bytes = value instanceof ArrayBuffer ? new Uint8Array(value)
        : new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
      fit(bytes.byteLength);
      new Uint8Array(memory.buffer).set(bytes);
      return Math.floor(bytes.byteLength / size);
    };
    utu[`mem_view_${name}`] = (start, end) => new View(memory.buffer, start * size, end - start);
  }
  return utu;
}

/** True when some mem is created by the host. */
export function memoriesAreHosted(mems) {
  return (mems ?? []).some(mem => mem.host);
}

/** `try`/`catch` catches host exceptions through the engine's JS exception tag. */
export function exceptionImports(utu = {}) {
  utu.js_tag = WebAssembly.JSTag;
  return utu;
}

/**
 * Build the whole `utu` import namespace from the stamped specs.
 *
 * Convenience for callers that have a document in hand and are not shipping the
 * result over the wire. Size-sensitive loaders should import the specific
 * builders above so the unused ones can be shaken.
 *
 * @param {object|null} closureSpec  parsed `data-closure-runtime`
 * @returns {Record<string, Function>} the `utu` module's fields
 */
export function utuRuntimeImports(closureSpec, promiseSpec = null) {
  const utu = {};
  promiseImports(promiseSpec, utu);
  awaitImports(promiseSpec, utu);
  closureImports(closureSpec, utu);
  return utu;
}

/** True when a program needs no `utu` runtime namespace at all. */
export function runtimeIsEmpty(closureSpec, promiseSpec) {
  return !closureSpec?.new
    && (closureSpec?.calls ?? []).length === 0
    && (promiseSpec?.ops ?? []).length === 0
    && (promiseSpec?.awaits ?? []).length === 0;
}

/**
 * Wrap every export that can await so calling it returns a promise.
 *
 * JSPI can only suspend a wasm stack that was entered through a `promising`
 * wrapper, so this has to happen before any async entry point is called. The
 * compiler records which exports qualify.
 *
 * @returns {Record<string, Function>} exports, with async ones promisified
 */
export function promisifyExports(instance, promiseSpec) {
  const names = promiseSpec?.asyncExports ?? [];
  if (names.length === 0) return instance.exports;
  const exports = { ...instance.exports };
  for (const name of names) {
    if (typeof exports[name] === 'function') exports[name] = promising(exports[name]);
  }
  return exports;
}

/** An export that can await, as a function that returns a promise. */
export function promising(f) {
  // Its length stays the function's arity (Bun's promising() gives 1).
  return Object.defineProperty(WebAssembly.promising(f), 'length', { value: f.length });
}

/**
 * Give exports' results as JavaScript has them, and check their arguments.
 * Wasm returns a Bool as 1 or 0, and a U32 or U64 as signed; the compiler
 * records which exports return one, by name: `{ main: 'U32' }`, or
 * `{ f: { r: ['U32', '', 'Bool'], p: ['Str', '?'] } }` for a tuple result
 * (a kind per element) or checked arguments. Wasm wraps a JS number or
 * BigInt to its bits, and `true` to 1, but takes any value as a reference.
 * A Bool argument is any value, by its truthiness ('Bool', in every build);
 * safe builds record what the others must be:
 *   'int'  an integer number (I32, U32: low bits kept)
 *   'big'  a BigInt (I64, U64)  'num'   a number (F32, F64)
 *   'Str'  a string            '?Str'  a string or null (undefined is null)
 *   'ref'  not null            '?'     anything (undefined is null)
 *   'cl'   a function (a closure); 'cl:ARGS:RESULT' one wrapped as an `@es` function is
 *          (ARGS a letter each: B a Bool, U a U32, W a U64, . as is; RESULT b a Bool, S a Str, n nullable)
 * A promised result converts when it settles; an async export's bad argument rejects.
 *
 * @returns {Record<string, Function>} exports, with those results converted
 */
export function convertExports(exports, exportSpec, asyncExports = []) {
  if (!exportSpec) return exports;
  const scalar = { Bool: v => v !== 0, U32: v => v >>> 0, U64: v => BigInt.asUintN(64, v) };
  const same = v => v;
  const fail = (name, i, what, v) => {
    // A number that is no integer by its value (`not 1.5`), anything else by its kind.
    throw new TypeError(`${name}: argument ${i + 1} must be ${what}, not ${v === null ? 'null' : what === 'an integer' && typeof v === 'number' ? v : typeof v}`);
  };
  const wrongStr = s => { throw new TypeError(`Wrong type from JavaScript: a Str, not ${s === null ? 'null' : s instanceof Promise ? 'a Promise (await it: Promise[Str])' : typeof s}`); };
  const param = (name, kind, i) => {
    if (kind === 'Bool') return v => !!v;
    if (kind === 'int') return v => (Number.isInteger(v) ? v : fail(name, i, 'an integer', v));
    if (kind === 'big') return v => (typeof v === 'bigint' ? v : fail(name, i, 'a BigInt', v));
    if (kind === 'num') return v => (typeof v === 'number' ? v : fail(name, i, 'a number', v));
    if (kind === 'Str') return v => (typeof v === 'string' ? v : fail(name, i, 'a string', v));
    if (kind === '?Str') return v => (v == null ? null : typeof v === 'string' ? v : fail(name, i, 'a string or null', v));
    if (kind === 'ref') return v => (v == null ? fail(name, i, 'a value', v) : v);
    if (kind === 'cl') return v => (typeof v === 'function' ? v : fail(name, i, 'a function', v));
    if (kind.startsWith('cl:')) {
      const [, a, r] = kind.split(':');
      const into = [...a].map(c => c === 'B' ? x => !!x : c === 'U' ? x => x >>> 0 : c === 'W' ? x => BigInt.asUintN(64, x) : same);
      const back = r === 'b' ? x => (x ? 1 : 0) : r === 'S' ? x => (typeof x === 'string' ? x : wrongStr(x)) : r === 'n' ? x => x ?? null : same;
      return v => (typeof v === 'function' ? (...args) => back(v(...args.map((x, k) => into[k](x)))) : fail(name, i, 'a function', v));
    }
    if (kind === '?') return v => (v === undefined ? null : v);
    return same;
  };
  const out = { ...exports };
  for (const [name, spec] of Object.entries(exportSpec)) {
    const f = exports[name];
    if (typeof f !== 'function') continue;
    const r = typeof spec === 'string' ? spec : spec.r;
    const each = Array.isArray(r) ? r.map(k => scalar[k] ?? same) : null;
    const convert = each ? v => v.map((x, i) => each[i](x)) : scalar[r] ?? same;
    const checks = (typeof spec === 'string' ? [] : spec.p ?? []).map((k, i) => param(name, k, i));
    const run = (...args) => {
      for (let i = 0; i < checks.length; i++) args[i] = checks[i](args[i]);
      const result = f(...args);
      return result instanceof Promise ? result.then(convert) : convert(result);
    };
    // (a bad argument of an async export is a rejected promise)
    out[name] = asyncExports.includes(name) ? (...args) => { try { return run(...args); } catch (e) { return Promise.reject(e); } } : run;
    // Its parameters, as the export's (a caller may count them).
    Object.defineProperty(out[name], 'length', { value: f.length });
  }
  return out;
}

// ---------------------------------------------------------------------------
// `@es` glue
//
// An `@es` body is a JavaScript *expression*. Emitting those expressions as
// exports of a real ES module — rather than evaluating each one through
// `new Function` — is what lets a body reach the npm ecosystem, because module
// scope is the only place `import` and top-level `await` are legal:
//
//     let chunk: fun(Externref, I32) Externref =
//         @es/\(await import('lodash-es')).chunk\/;
//
// `new Function` cannot express that at any level of cleverness: its body is a
// function body, so a static `import` is a syntax error and a dynamic `import()`
// yields a promise rather than the module. Hence the module form, and hence
// every consumer of the import object being async.

// A body may open with `import` declarations, which are hoisted to module
// scope. This is the *preferred* spelling, and not only for looks:
//
//     @es/\ import { valid } from 'semver'; (v) => valid(v) \/
//
// A named import lets the bundler tree-shake inside the package. The
// `(await import('pkg')).member` form pulls in the whole namespace and defeats
// that — measured at 125x more bundled bytes for a package with independent
// exports. See docs/compiler/minification.md.
const IMPORT_DECL = /^(?:\s|\/\/.*|\/\*[\s\S]*?\*\/)*import\s[^;]*;/;

/**
 * The glue's one helper, when a body calls it: the compiler wraps a `fun` or
 * `cl` binding's body that is not plainly a function in `$utuFn("name", …)`,
 * so a value that is not one fails as the glue loads, naming the binding.
 */
export const FUN_CHECK = "const $utuFn = (n, f) => { if (typeof f != 'function') throw new TypeError(`${n}: @es gave ${f === null ? 'null' : typeof f}, not a function`); return f; };";
const usesFunCheck = expr => expr.includes('$utuFn(');

/** Split a body into its hoistable import declarations and its expression. */
export function splitBody(body) {
  const imports = [];
  let rest = body;
  for (let m = rest.match(IMPORT_DECL); m; m = rest.match(IMPORT_DECL)) {
    imports.push(m[0].trim());
    rest = rest.slice(m[0].length);
  }
  return { imports, expr: rest.trim() };
}

/**
 * Render the `@es` import spec as ES module source, one export per import.
 *
 * Field names are compiler-generated (`__es_1`, …; `0`, … when optimized),
 * so they are export names directly, or by glueName. Bodies are wrapped in
 * parentheses to keep them in expression position, and any leading `import`
 * declarations are hoisted above every export and deduplicated.
 *
 * @param {Record<string, Record<string, string>>} importSpec  parsed `data-dsl-imports-js`
 * @param {Set<string>} [live]  if given, only these field names are emitted
 * @returns {string} module source
 */
export function glueModuleSource(importSpec, live = null) {
  const hoisted = new Set();
  const lines = [];
  let check = false;
  for (const fields of Object.values(importSpec ?? {})) {
    for (const [field, body] of Object.entries(fields ?? {})) {
      if (live && !live.has(field)) continue;
      const { imports, expr } = splitBody(body);
      for (const decl of imports) hoisted.add(decl);
      check ||= usesFunCheck(expr);
      lines.push(`export const ${glueName(field)} = (\n${expr}\n);`);
    }
  }
  if (lines.length === 0) return '';
  const prologue = (hoisted.size ? `${[...hoisted].join('\n')}\n\n` : '') + (check ? `${FUN_CHECK}\n\n` : '');
  return `${prologue}${lines.join('\n\n')}\n`;
}

/** A field's export in the glue module: optimized builds number them (`0` is `$0`). */
export function glueName(field) {
  return /^\d/.test(field) ? `$${field}` : field;
}

/**
 * Field names the emitted binary actually imports.
 *
 * Codegen already drops unused `@es` bindings from the wasm — a program with
 * 100 declared and 1 used emits a binary byte-identical to declaring 1 — but the
 * stamped spec still lists all 100, so without this filter the glue module
 * carries dead bodies and loads their packages at runtime.
 *
 * @returns {Promise<Set<string>>} live import field names
 */
export async function liveGlueFields(wasm) {
  // Engine-provided strings/builtins need no JS glue. Their names may even
  // coincide with a dead host binding, so do not let them keep wrappers alive.
  return new Set(wasmImports(wasm)
    .filter(entry => entry.module !== "'" && entry.module !== 'wasm:js-string')
    .map(entry => entry.name));
}

/** True when the spec declares no `@es` imports, so no glue module is needed. */
export function glueIsEmpty(importSpec) {
  return Object.values(importSpec ?? {}).every(fields => Object.keys(fields ?? {}).length === 0);
}

/**
 * Assemble wasm import namespaces from an evaluated glue module.
 *
 * A non-function import is a *value* import, which the compiler represents as a
 * zero-arg accessor (see `buildValueWrapper`), so it is wrapped in a thunk here.
 * This rule is shared with the eval path so the two cannot disagree.
 */
export function importObjectFromGlue(importSpec, glue) {
  const imports = {};
  for (const [module, fields] of Object.entries(importSpec ?? {})) {
    imports[module] = {};
    for (const field of Object.keys(fields ?? {})) {
      // Absent means the binding was shaken out of both the wasm and the glue,
      // so there is nothing for the host to supply.
      if (!(glueName(field) in glue)) continue;
      const value = glue[glueName(field)];
      imports[module][field] = typeof value === 'function' ? value : () => value;
    }
  }
  return imports;
}

/**
 * Assemble wasm import namespaces by evaluating each body in isolation.
 *
 * The pre-module fallback, kept for hosts with no module loader (the VS Code
 * web extension, sandboxed embedders). Bodies that use `import` or top-level
 * `await` do not work here — that is precisely what the glue module exists for.
 */
export function importObjectFromEval(importSpec) {
  const imports = {};
  for (const [module, fields] of Object.entries(importSpec ?? {})) {
    imports[module] = {};
    for (const [field, body] of Object.entries(fields ?? {})) {
      const value = new Function(`${usesFunCheck(body) ? FUN_CHECK : ''}return (${body});`)();
      imports[module][field] = typeof value === 'function' ? value : () => value;
    }
  }
  return imports;
}

/** Read a JSON spec stamped on the document root, tolerating absence. */
export function readRuntimeSpec(root, key) {
  try {
    return JSON.parse(root?.dataset?.[key] || 'null');
  } catch {
    return null;
  }
}
