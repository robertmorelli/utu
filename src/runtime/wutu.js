// Small DOM reconciler shared by compiled Wutu views. No virtual DOM or proxy state.
//
// The functions below ship to the browser through Function.prototype.toString
// (see scripts/sync-wutu-runtime.mjs) or the app loader's bundle, so they must
// stay self-contained: no imports and no references to anything outside their
// own bodies. Each ships only to the pages that use it.
//
// A view is a render callback plus the element or fragment it produced. Rendering
// walks the template again; enter()/leave() bracket each element and reuse the
// element that had the same identity last time. Identity is the template site
// plus the active key stack, so keyed loops move existing nodes instead of
// recreating them. An element's static attributes come with it, in its shell,
// and a subtree with nothing dynamic in it is still(): made once, then kept as
// it is. Both are described as JSON, `[tag, {attributes}, ...children]` (a
// child is text or another), and built as enter() builds, so the DOM is the
// same as written: no HTML parser rearranges it.
export function createWutuRuntime() {
  // A DocumentFragment is the public transport; its anchors retain the live range
  // after the browser consumes its children. Single-element templates need neither.
  const fragments = new WeakMap();
  const ranges = new WeakMap();
  function rangeNodes(range, inclusive = true) {
    // Deferred removals are still in the DOM until the enclosing render ends.
    // A returned fragment contains only this render's wanted nodes.
    if (range.pending) return inclusive ? [range.start, ...range.pending, range.end] : range.pending;
    const nodes = [];
    for (let node = inclusive ? range.start : range.start.nextSibling; node; node = node.nextSibling) {
      if (node === range.end) { if (inclusive) nodes.push(node); break; }
      nodes.push(node);
    }
    return nodes;
  }
  function connected(value) {
    if (Array.isArray(value)) return value.every(connected);
    const range = fragments.get(value);
    return range ? range.start.isConnected && range.end.isConnected : !!value?.isConnected;
  }
  function descendants(root) {
    const range = fragments.get(root);
    if (!range) return root?.querySelectorAll?.('[data-wutu]') ?? [];
    return rangeNodes(range, false).flatMap(node => node.nodeType === 1
      ? [node, ...node.querySelectorAll('[data-wutu]')] : []);
  }
  function fragment() {
    const parent = frames.at(-1);
    let from = 0, global = false, explicit = false;
    for (let i = 0; i < keys.length; i++) {
      if (keys[i].global) { from = i; global = keys[i].depth === frames.length; }
      if (keys[i].explicit) explicit = keys[i].depth === frames.length;
    }
    const key = parent ? keys.slice(from).map(k => `${k.explicit ? 'k' : 'c'}${k.value.length}:${k.value}`).join(':') : active?.scope ?? '';
    const identity = `wutu:${run.h}:${encodeURIComponent(key)}`;
    claimIdentity(parent, identity, global, explicit);
    // Index sibling boundaries once, so a list of fragments reconciles linearly.
    const index = nodes => {
      const result = new Map();
      for (const node of nodes) if (node.nodeType === 8 && node.data.startsWith('wutu:')) {
        let queue = result.get(node.data);
        if (!queue) result.set(node.data, queue = { nodes: [], index: 0 });
        queue.nodes.push(node);
      }
      return result;
    };
    const take = map => {
      const queue = map.get(identity);
      while (queue && queue.index < queue.nodes.length) {
        const node = queue.nodes[queue.index++];
        if (!parent?.used.has(node) && !loose?.used.has(node)) return node;
      }
    };
    let start = parent && take(parent.ranges ??= index(parent.old));
    if (!start && !parent) start = fragments.get(active?.root)?.start;
    if (!start) {
      const outer = frames[0]?.node;
      if (!loose || loose.root !== outer) loose = { root: outer, index: null, used: new Set() };
      if (!loose.comments) {
        const comments = [];
        const scan = node => {
          if (node.nodeType === 8 && (parent || !ranges.has(node))) comments.push(node);
          for (const child of node.childNodes ?? []) scan(child);
        };
        const outerRange = fragments.get(outer);
        if (outerRange) for (const node of rangeNodes(outerRange, false)) scan(node);
        else scan(outer ?? document);
        loose.comments = index(comments);
      }
      start = take(loose.comments);
    }
    let range = start && ranges.get(start);
    if (!range && start) {
      let end = start.nextSibling;
      while (end && !(end.nodeType === 8 && end.data === '/' + identity)) end = end.nextSibling;
      if (end) range = { start, end, value: document.createDocumentFragment() };
    }
    if (!range) {
      const value = document.createDocumentFragment();
      range = { value, start: document.createComment(identity), end: document.createComment('/' + identity) };
      value.append(range.start, range.end);
    }
    fragments.set(range.value, range);
    ranges.set(range.start, range);
    if (parent) parent.used.add(range.start);
    loose?.used.add(range.start);
    run.fragment = range;
    frames.push({ node: range.value, range, old: rangeNodes(range, false), used: new Set(), wanted: [], byKey: null, keyed: null });
  }
  const metadata = new WeakMap();   // element -> { attrs, view }
  const listeners = new WeakMap();  // element -> Map(event -> record)
  const views = new Set();          // WeakRef<view> for every mounted root
  const scopes = new Map();         // island name -> WeakRef<view>
  const dirty = new Set();
  const afterRender = [];
  const mounted = new WeakSet();    // elements whose `on mount` has run
  let memoNode = null;              // the element memoHit() found
  /** Where a hole is: its call key and the keys around it (each length-prefixed, so none collide). */
  const here = () => keys.map(k => k.value.length + ':' + k.value).join('|');
  const identities = new WeakMap(); // element -> its identity (its data-wutu attribute)
  let frames = [], active = null, keys = [], scheduled = false, generation = 0;
  // The element (and its view) whose `on mount` or event handler is running: interval()'s owner outside a render.
  let owner = null;
  const timers = new Map();         // intervals no view owns
  // A component's root, claimed loose: { root, index, used } for the render under `root`.
  let loose = null;

  function autoSave() {
    api.autoSave?.();
  }

  // > 0 while Wutu itself calls utu (a redraw and its after-render callbacks, a
  // timer, a store's encode or apply): that call is no change from outside.
  let calling = 0, touching = false;
  function quietly(f) {
    calling++;
    try { return f(); } finally { calling--; }
  }

  function invalidate(name) {
    const view = scopes.get(name)?.deref();
    if (!view) return;
    view.dirty = true;
    schedule(view);
  }

  const NO_ATTRS = new Set();
  const selectValues = new WeakMap(); // select -> the value a render gave it

  /** A select's value (`bind:value`): set now, and again once its options are in place. */
  function selectValue(node, value) {
    selectValues.set(node, value);
    if (node.value !== value) node.value = value;
  }

  /** An element's identity, from its attribute the first time (a prerendered one). */
  function identityOfNode(node) {
    let identity = identities.get(node);
    if (identity === undefined) identities.set(node, identity = node.getAttribute('data-wutu'));
    return identity;
  }

  /** Make `parent`'s children exactly `wanted`, moving nodes and keeping focus. */
  function place(parent, wanted, range = null) {
    // Usually they already are.
    const children = range ? rangeNodes(range, false) : parent.childNodes;
    if (children.length === wanted.length) {
      let same = true;
      for (let i = 0; same && i < wanted.length; i++) same = children[i] === wanted[i];
      if (same) return;
    }
    const focused = document.activeElement;
    const selection = focused && 'selectionStart' in focused
      ? [focused.selectionStart, focused.selectionEnd, focused.selectionDirection]
      : null;
    const keep = new Set(wanted), end = range ? range.end : null;
    let cursor = range ? range.start.nextSibling : parent.firstChild;
    for (const node of wanted) {
      while (cursor && cursor !== end && !keep.has(cursor)) cursor = cursor.nextSibling;
      if (node === cursor) { cursor = cursor.nextSibling; continue; }
      if (parent.moveBefore && node.parentNode === parent) parent.moveBefore(node, cursor);
      else parent.insertBefore(node, cursor);
    }
    for (const node of [...children]) {
      if (keep.has(node)) continue;
      // The page's <head> (an `html { }` template may not write one) and Wutu's own
      // stylesheets in it are no template's to drop.
      if (node.nodeType === 1 && (node.nodeName === 'HEAD' || node.hasAttribute('data-wutu-style'))) continue;
      // During a render, removal waits: a globally keyed node may reappear elsewhere.
      if (active) active.removals.add(node);
      else { dispose(node); node.remove(); }
    }
    if (focused?.isConnected && document.activeElement !== focused) {
      focused.focus({ preventScroll: true });
      if (selection?.[0] != null) focused.setSelectionRange(...selection);
    }
  }

  function claimIdentity(parent, identity, global, explicit) {
    if (global && active) {
      if (active.globalClaims.has(identity)) throw new Error('Duplicate global Wutu key: ' + identity);
      active.globalClaims.add(identity);
    }
    if (explicit && parent) {
      parent.keyed ??= new Set();
      if (parent.keyed.has(identity)) throw new Error('Duplicate Wutu key: ' + keys.findLast(k => k.explicit).value);
      parent.keyed.add(identity);
    }
  }

  /** The previous render's element for this identity, if one can be reused. */
  function reusable(parent, identity, tag, global) {
    // Usually it is where it was last time. (Not one a component root took:
    // one call site's two cards have insides of one identity.)
    const taken = node => parent.used.has(node) || looseTaken(node);
    const at = parent?.old[parent.wanted.length];
    if (at?.nodeType === 1 && at.localName === tag && identityOfNode(at) === identity && !taken(at)) return at;
    const queue = parent && byKey(parent).get(identity);
    while (queue && queue.index < queue.nodes.length) {
      const candidate = queue.nodes[queue.index++];
      if (!taken(candidate) && candidate.localName === tag) return candidate;
    }
    return global ? globalNode(identity) : undefined;
  }

  /** A frame's previous child elements by identity (indexed when first asked). */
  function byKey(frame) {
    if (frame.byKey) return frame.byKey;
    frame.byKey = new Map();
    for (const child of frame.old) {
      if (child.nodeType !== 1) continue;
      const identity = identityOfNode(child);
      let queue = frame.byKey.get(identity);
      if (!queue) frame.byKey.set(identity, queue = { nodes: [], index: 0 });
      queue.nodes.push(child);
    }
    return frame.byKey;
  }

  /** The view's element of a global identity, from before this render (indexed when first asked). */
  function globalNode(identity) {
    if (!active) return undefined;
    if (!active.globalNodes) {
      active.globalNodes = new Map();
      for (const node of descendants(active.root)) active.globalNodes.set(identityOfNode(node), node);
    }
    return active.globalNodes.get(identity);
  }

  /**
   * A component's root from the last render, wherever it was placed: an
   * argument to another component lands inside it, not in the frame open
   * while it is made. (By identity, from the outermost element's subtree.)
   */
  /** This render's loose lookup, under its root. */
  function looseState() {
    const root = frames[0]?.node;
    if (loose?.root !== root) loose = { root, index: null, used: new Set() };
    return loose;
  }
  const looseTaken = node => loose?.root === frames[0]?.node && loose.used.has(node);

  function looseNode(identity, tag, parent) {
    looseState();
    // Each identity's elements in document order: one call site that makes a
    // component twice (`pair(side("x"), side("y"))`) takes them in turn.
    if (!loose.index) {
      loose.index = new Map();
      for (const node of descendants(loose.root)) {
        const id = identityOfNode(node);
        if (loose.index.has(id)) loose.index.get(id).push(node);
        else loose.index.set(id, [node]);
      }
    }
    // (One inside the frame it is made in first: its own card's.)
    const nodes = loose.index.get(identity) ?? [];
    const node = nodes.find(node => !loose.used.has(node) && parent?.node?.contains(node)) ?? nodes.find(node => !loose.used.has(node));
    if (!node || node.localName !== tag) return undefined;
    loose.used.add(node);
    return node;
  }

  /**
   * The element for `site` here: last render's, a prerendered one, or what
   * `make()` makes. It joins its parent's children where it is entered,
   * except a component's root (`isLoose`): it joins those of the frame its
   * value is put in (append()).
   */
  function claim(site, key, tag, make, isLoose) {
    const parent = frames.at(-1);
    // Identity: the site, then the keys pushed since the last global key.
    let identity = site + (key ? ':' + key : ''), global = false, explicit = false;
    if (keys.length) {
      // Keys are checked for duplicates where they are pushed: below that,
      // an identity is unique when its key is.
      let from = 0;
      for (let i = 0; i < keys.length; i++) {
        if (keys[i].global) { from = i; global = keys[i].depth === frames.length; }
        if (keys[i].explicit) explicit = keys[i].depth === frames.length;
      }
      for (let i = from; i < keys.length; i++) {
        const k = keys[i];
        identity += `:${k.explicit ? 'k' : 'c'}${k.value.length}:${k.value}`;
      }
    }
    claimIdentity(parent, identity, global, explicit);
    let node = reusable(parent, identity, tag, global);
    if (node && parent) looseState().used.add(node);
    if (isLoose && parent) node ??= looseNode(identity, tag, parent);
    else if (node) active?.retained.add(node);
    // A root reuses its own previous element, or adopts prerendered markup:
    // its controls, disabled until now, take input again (but a lazy
    // placeholder's, until its chunk replaces them).
    if (!parent) node = active?.root ?? document.querySelector(`[data-wutu-root="${site}"][data-wutu-prerender]`);
    if (node?.hasAttribute('data-wutu-prerender')) {
      node.removeAttribute('data-wutu-prerender');
      for (const control of [node, ...node.querySelectorAll('[data-wutu-pending]')]) {
        if (!control.hasAttribute('data-wutu-pending') || control.parentNode?.closest('[data-wutu-lazy]')) continue;
        control.disabled = false;
        control.removeAttribute('data-wutu-pending');
      }
    }
    if (!node || node.localName !== tag) node = make();
    if (parent) parent.used.add(node);
    if (parent && !isLoose) { parent.wanted.push(node); parent.appended?.add(node); }
    if (identities.get(node) !== identity) {
      node.setAttribute('data-wutu', identity);
      identities.set(node, identity);
    }
    if (!parent) {
      if (node.getAttribute('data-wutu-root') !== site) node.setAttribute('data-wutu-root', site);
      if (active) active.root = node;
    }
    return node;
  }

  /**
   * Begin an element's children; `kept` names the attributes it has from its
   * shell, which no render sets, and `set` (when known) those a render may set.
   * (`old` is the live child list: they move only when this frame leaves.)
   */
  function open(node, kept, set) {
    // An element first seen (made, or prerendered) has had no render set its
    // attributes: those it has now that a render may set (else all but its
    // shell's) are what this render may drop. (A prerendered style or
    // property-set attribute stays: no render sets it as an attribute.)
    const meta = metadata.get(node);
    const before = meta ? null : new Set([...node.attributes].map(a => a.name)
      .filter(name => set ? set.has(name) : !name.startsWith('data-wutu') && !kept.includes(name)));
    frames.push({ node, meta, before, old: node.childNodes, used: new Set(), wanted: [], attrs: null, byKey: null, keyed: null });
    return node;
  }

  function enter(tag, svg, site, key) {
    return open(claim(site, key, tag, () =>
      svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag)), []);
  }

  // A description already parsed (a template program's): by the array itself.
  const trees = new WeakMap();
  function prototypeOfTree(tree, svg) {
    let entry = trees.get(tree);
    if (!entry) trees.set(tree, entry = prototypeOf(tree, svg));
    return entry;
  }

  function prototypeOf(tree, svg) {
    const build = ([tag, attributes, ...children], svg) => {
      svg = svg || tag === 'svg';
      const element = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
      for (const name in attributes) setAttr(element, name, attributes[name]);
      const childSvg = svg && tag !== 'foreignObject';
      for (const child of children) element.append(typeof child === 'string' ? child : build(child, childSvg));
      return element;
    };
    return [build(tree, svg), Object.keys(tree[1])];
  }

  /** Append a node (a component or slot) or text, reusing the text node in this position. */
  function append(value) {
    const frame = frames.at(-1);
    const range = fragments.get(value);
    if (range || Array.isArray(value) || value?.nodeType === 11) {
      for (const child of range ? rangeNodes(range) : Array.isArray(value) ? value : [...value.childNodes]) append(child);
      return;
    }
    if (value?.nodeType) {
      frame.appended ??= new Set(frame.wanted);
      if (!frame.appended.has(value)) { frame.appended.add(value); frame.used.add(value); frame.wanted.push(value); }
      // (Moved here from its old parent: that parent's place() must not remove it.)
      active?.retained.add(value);
      return;
    }
    const text = String(value ?? '');
    let node = frame.old[frame.wanted.length];
    if (!node || node.nodeType !== 3 || frame.used.has(node)) node = document.createTextNode(text);
    else if (node.data !== text) node.data = text;
    frame.used.add(node);
    frame.wanted.push(node);
  }

  /** Set an attribute for this render; null/false remove it, true sets it empty. */
  function attr(node, name, value) {
    (frames.at(-1).attrs ??= new Set()).add(name);
    if (value === null || value === false || !safe(node, name, value)) {
      node.removeAttribute(name);
      return;
    }
    const text = value === true ? '' : String(value);
    if (node.getAttribute(name) !== text) setAttr(node, name, text);
  }

  /** setAttribute, in its namespace for `xlink:href`, `xml:lang`, `xmlns:xlink`. */
  function setAttr(node, name, text) {
    const ns = { xlink: 'http://www.w3.org/1999/xlink', xml: 'http://www.w3.org/XML/1998/namespace',
      xmlns: 'http://www.w3.org/2000/xmlns/' }[name.split(':', 1)[0]];
    if (ns && name.includes(':')) node.setAttributeNS(ns, name, text);
    else node.setAttribute(name, text);
  }

  // Attributes (and their properties) a browser follows or loads as a URL.
  const URLS = new Set(['href', 'xlink:href', 'src', 'action', 'formaction', 'poster', 'cite', 'data',
    'background', 'codebase', 'longdesc', 'manifest']);
  // Attributes that hold several URLs, apart at whitespace (or commas).
  const LISTS = new Set(['ping', 'srcset', 'imagesrcset']);
  /**
   * Whether a value from a render may go in attribute `name` (a name the
   * compiler checked: no event handler's): srcdoc (HTML) takes none; a URL
   * one takes no javascript: or vbscript: URL, and a data: URL only of an
   * image, audio or video (an SVG one only in an img or SVG image, where it
   * runs no script), or any in the href of an a or area with a download (it
   * is saved, not opened);
   * ping and srcset check each of theirs; a meta's content (a refresh's URL)
   * has none of these schemes anywhere. A URL is read as a browser reads it:
   * in any case, whitespace and control characters dropped.
   */
  function safe(node, name, value) {
    name = name.toLowerCase();
    if (name === 'srcdoc') return false;
    if (value === true) return true;
    value = String(value);
    if (URLS.has(name)) return scheme(node, name, value);
    if (LISTS.has(name)) return value.split(/[ ,]+/).every(u => scheme(node, name, u));
    return name !== 'content' || node.localName !== 'meta' || !/javascript:|vbscript:|data:/.test(bare(value));
  }

  /** value's first n characters past whitespace and controls, which it drops, in lower case. */
  function bare(value, n = 1 / 0) {
    let s = '';
    for (const c of value) if (c > ' ' && (s += c).length >= n) break;
    return s.toLowerCase();
  }

  /** Whether one URL's scheme may go in node's attribute `name` (see safe). */
  function scheme(node, name, value) {
    const s = bare(value, 16), tag = node.localName;
    if (/^(java|vb)script:/.test(s)) return false;
    if (!s.startsWith('data:') || name === 'href' && (tag === 'a' || tag === 'area') && node.hasAttribute('download')) return true;
    if (s.startsWith('data:image/svg')) return tag === 'img' || tag === 'image';
    return /^data:(image|audio|video)[/]/.test(s);
  }

  /** A URL property set by a render (`.href = …`): as its attribute is, else the attribute goes. */
  function url(node, name, value) {
    if (safe(node, name, value)) node[name] = value;
    else node.removeAttribute(name.toLowerCase());
  }

  /**
   * One DOM listener per element and event; each render replaces the handlers
   * it calls, so closures always see the latest captures. Handling an event
   * saves stores and schedules the owning view, unless every handler that ran
   * was quiet (`~event`: it changed only DOM the template does not read).
   * `mount` is no DOM event: its handler runs once per element, after the
   * render that made it. A handler that awaits gives a promise: when it
   * settles, every view redraws.
   */
  function listen(node, event, handler) {
    if (event === 'mount') {
      if (mounted.has(node)) return;
      mounted.add(node);
      const view = active;
      queueMicrotask(() => {
        if (!node.isConnected) { mounted.delete(node); return; }
        const outer = owner;
        owner = [node, view];
        let result;
        try { result = handler(new Event('mount')); } finally { owner = outer; }
        autoSave();
        if (view) schedule(view);
        if (result?.then) result.then(refresh, error => { refresh(); setTimeout(() => { throw error; }); });
      });
      return;
    }
    const quiet = event[0] === '~';
    if (quiet) event = event.slice(1);
    // `=event`: a binding's. One on input reads back on change too, and every one as its form is submitted: autofill may fire neither.
    const bound = event[0] === '=';
    if (bound) event = event.slice(1);
    if (bound && event === 'input') listen(node, 'change', handler);
    let map = listeners.get(node);
    if (!map) listeners.set(node, map = new Map());
    let record = map.get(event);
    if (!record) {
      record = { handlers: [], generation: -1, view: active };
      map.set(event, record);
      node.addEventListener(event, e => {
        let loud = false;
        const outer = owner;
        owner = [node, record.view];
        try {
          for (const [current, isQuiet] of [...record.handlers]) {
            if (!isQuiet) loud = true;
            const result = current(e);
            if (result?.then) result.then(refresh, error => { refresh(); setTimeout(() => { throw error; }); });
          }
        } finally {
          owner = outer;
          if (loud) {
            autoSave();
            // (A checkbox or radio is checked once its click ends: the render waits, so as not to undo that.)
            const view = record.view;
            if (view && e.type === 'click' && ['checkbox', 'radio'].includes(e.target.type)) setTimeout(() => schedule(view));
            else if (view) schedule(view);
          }
        }
      });
    }
    if (record.generation !== generation) {
      record.handlers = [];
      record.generation = generation;
    }
    record.handlers.push([handler, quiet, bound]);
    record.view = active;
  }

  function leave() {
    const frame = frames.pop(), node = frame.node, attrs = frame.attrs ?? NO_ATTRS;
    // `@unmanaged`: its children, and attributes the template does not set, are JavaScript's.
    if (node.hasAttribute('data-wutu-unmanaged')) {
      // (Prerendered, what JavaScript drew is drawn again by its `on mount`.)
      if (!frame.meta) node.replaceChildren();
      metadata.set(node, { ...metadata.get(node), attrs });
      return node;
    }
    // The attributes a render set last time and not this time go.
    const meta = frame.meta;
    for (const name of meta ? meta.attrs : frame.before) if (!attrs.has(name)) node.removeAttribute(name);
    if (meta) meta.attrs = attrs;
    else metadata.set(node, { attrs });
    place(node, frame.wanted);
    const value = selectValues.get(node);
    if (value !== undefined && node.value !== value) node.value = value;
    return node;
  }

  // ── Template programs ──────────────────────────────────────────────────────
  //
  // A template compiled to data: its structure as a program of ops (JSON),
  // run here as the module supplies its values, in order. Static ops run
  // as soon as they are reached; a hole waits for its call:
  //
  //   ["s", i, tree, svg?]   a still subtree, element i
  //   ["o", i, tree, svg?]   open element i from its shell; ["c"] closes it
  //   ["t", text]            written text
  //   ["a", name] ["m", classes] ["b", name] ["y", property]
  //                          an attribute, a class merged after the static
  //                          ones, a boolean attribute, a style value: put()
  //   ["x", p] ["w"]         a value (with a call key, from slot()), a text: put()
  //   ["v", i, event]        a listener on element i (`~event` quiet, `mount`
  //                          once): put()
  //   ["n", i]               element i, to the module: node()
  //   ["i", then, else]      an if: arm()
  //   ["f", mode, p, body]   a loop (mode 0 by index, 1 keyed, 2 globally
  //                          keyed): item() per iteration, end() after
  const programs = new Map();      // program text -> [its ops, its hash]
  const BODY_END = ['end'];
  let run = null;                  // the template running: { h, nodes, stack, loop }

  /**
   * A template begins. It is known by its program's hash (FNV-1a, base 36):
   * the same on every render and in prerendered markup. (Two templates alike
   * to the byte would share it, and could only share elements alike too.)
   */
  function begin(text) {
    let program = programs.get(text);
    if (!program) {
      let n = 2166136261;
      for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619);
      programs.set(text, program = [JSON.parse(text), (n >>> 0).toString(36)]);
    }
    run = { h: program[1], nodes: [], stack: [{ ops: program[0], pc: 0, kind: 'top' }], outer: run, pending: null, depth: frames.length, fragment: null };
  }

  /** The attributes the ops after an 'o' (at `pc`) set: its a, m and b ops (by op list, then index). */
  const settables = new WeakMap();
  function settable(ops, pc) {
    let byPc = settables.get(ops);
    if (!byPc) settables.set(ops, byPc = []);
    let names = byPc[pc];
    if (!names) {
      names = byPc[pc] = new Set();
      for (let i = pc; i < ops.length; i++) {
        const [kind, name] = ops[i];
        if (kind === 'a' || kind === 'b') names.add(name);
        else if (kind === 'm') names.add('class');
        else if (kind !== 'n' && kind !== 'y') break;
      }
    }
    return names;
  }

  /** Run static ops up to the next hole, and return it (BODY_END at a loop body's end, null at the end). */
  function advance() {
    for (;;) {
      const top = run.stack.at(-1);
      if (top.pc >= top.ops.length) {
        if (top.kind === 'arm') { run.stack.pop(); continue; }
        return top.kind === 'body' ? BODY_END : null;
      }
      const op = top.ops[top.pc++];
      switch (op[0]) {
        case 'r': fragment(); break;
        case 's': {
          const [element] = prototypeOfTree(op[2], !!op[3]);
          run.nodes[op[1]] = claim(`v${run.h}:${op[1]}`, '', element.localName, () => element.cloneNode(true), frames.length === run.depth);
          break;
        }
        case 'o': {
          const [element, names] = prototypeOfTree(op[2], !!op[3]);
          run.nodes[op[1]] = open(claim(`v${run.h}:${op[1]}`, '', element.localName, () => element.cloneNode(false), frames.length === run.depth), names, settable(top.ops, top.pc));
          break;
        }
        case 'c': leave(); break;
        case 't': append(op[1]); break;
        default: return op;
      }
    }
  }

  /** A value for the next hole. */
  function put(value) {
    if (run?.pending) {
      run.pending = null;
      append(value);
      keys.pop();
      return;
    }
    if (!run) { append(value); keys.pop(); return; }  // (from code made before programs)
    const op = advance(), node = frames.at(-1)?.node;
    switch (op[0]) {
      case 'a': attr(node, op[1], value); break;
      case 'm': attr(node, 'class', op[1] + value); break;
      case 'b': attr(node, op[1], !!value); break;
      case 'y': (frames.at(-1).attrs ??= new Set()).add('style'); node.style.setProperty(op[1], value); break;
      case 'w': append(value); break;
      case 'v': listen(run.nodes[op[1]], op[2], value); break;
      default: throw new Error('Wutu: a value where the template has ' + JSON.stringify(op?.[0]));
    }
  }

  /** Before a value that may render (a component): its call key. */
  function slot() {
    const op = advance();
    keys.push({ value: `call:${run.h}:${op[1]}`, explicit: false });
    run.pending = op;
  }

  /** An if takes its then (1) or else (0) arm; a match takes arm `which`. */
  function arm(which) {
    const op = advance();
    run.stack.push({ ops: op[0] === 'k' ? op[1][which] : (which ? op[1] : op[2]), pc: 0, kind: 'arm' });
  }

  /** Ends the current iteration, if any; returns the loop. */
  function iteration() {
    const op = advance();
    if (op !== BODY_END) return [op, null];
    const body = run.stack.at(-1);
    keys.pop();
    if (body.loop[1] === 0) keys.pop();
    return [body.loop, body];
  }

  /** The next iteration of a loop, known by `key` (its index, unkeyed). */
  function item(key) {
    const [loop, body] = iteration();
    if (body) body.pc = 0;
    else run.stack.push({ ops: loop[3], pc: 0, kind: 'body', loop });
    const value = String(key), mode = loop[1];
    if (mode === 0) {
      keys.push({ value: `loop:${run.h}:${loop[2]}`, explicit: false });
      keys.push({ value, explicit: false });
    } else {
      keys.push({ value, explicit: true, global: mode === 2, depth: frames.length });
    }
  }

  /** After a loop's last iteration. */
  function end() {
    const [, body] = iteration();
    if (body) run.stack.pop();
  }

  /** The element a node op names. */
  function node() { return run.nodes[advance()[1]]; }

  /** The template's end: its element or retained fragment range. */
  function done() {
    while (advance() !== null) { /* (only static ops remain) */ }
    let root = run.nodes[0];
    if (run.fragment) {
      const frame = frames.pop(), range = run.fragment;
      place(range.start.parentNode, frame.wanted, range);
      if (active) { range.pending = frame.wanted; (active.pendingRanges ??= new Set()).add(range); }
      root = range.value;
      if (run.depth === 0) {
        for (const node of frame.wanted) if (node.nodeType === 1) node.setAttribute('data-wutu-root', `fragment:${run.h}`);
      }
    }
    run = run.outer;
    if (!run) loose = null;
    return root;
  }

  function render(view) {
    const previous = [frames, active, keys, loose, run], focused = document.activeElement;
    view.cleanupIndex = 0;
    view.cleanupCallbacks ??= [];
    view.intervalsSeen = new Set();
    view.removals = new Set();
    view.pendingRanges = null;
    view.retained = new Set();
    view.globalNodes = null;
    view.globalClaims = new Set();
    frames = [];
    active = view;
    keys = [];
    loose = null;
    generation++;
    try {
      view.root = view.render();
      // cleanup() registrations are positional: ones not repeated this render run now.
      for (const callback of view.cleanupCallbacks.splice(view.cleanupIndex)) callback();
      // So are intervals: one not started again this render stops.
      for (const [key, timer] of view.effects) if (!timer.node && !view.intervalsSeen.has(key)) { clearInterval(timer.id); view.effects.delete(key); }
      for (const node of view.removals) {
        if (view.retained.has(node)) continue;
        dispose(node);
        node.remove();
      }
      if (focused?.isConnected && document.activeElement !== focused) focused.focus({ preventScroll: true });
    } finally {
      [frames, active, keys, loose, run] = previous;
      view.globalNodes = null;
      if (view.pendingRanges) for (const range of view.pendingRanges) range.pending = null;
      view.pendingRanges = null;
      view.removals.clear();
      view.retained.clear();
    }
    return view.root;
  }

  /**
   * Render a view. Inside another render, an unnamed view simply joins its
   * parent. A named island renders once and is then reused until invalidated.
   */
  function mount(factory, scope = '') {
    if (active && !scope) return factory();
    if (scope) {
      const existing = scopes.get(scope)?.deref();
      if (existing && connected(existing.root)) {
        if (existing.dirty) { existing.dirty = false; render(existing); }
        return existing.root;
      }
    }
    const view = { render: factory, root: null, scope, dirty: false, cleanupCallbacks: [], effects: new Map() };
    const root = render(view);
    views.add(new WeakRef(view));
    if (scope) scopes.set(scope, new WeakRef(view));
    const owner = fragments.get(root)?.start ?? root;
    metadata.set(owner, { ...metadata.get(owner), view });
    return root;
  }

  // The event being dispatched when views last rendered: a later listener of
  // the same event (Wutu's hashchange, after the app's) need not render again.
  let renderedFor = null;

  function drain() {
    scheduled = false;
    const batch = [...dirty];
    dirty.clear();
    if (batch.length) renderedFor = globalThis.event ?? null;
    quietly(() => {
      for (const view of batch) {
        if (!connected(view.root)) continue;
        view.dirty = false;
        render(view);
      }
      for (const callback of afterRender.splice(0)) callback();
    });
  }

  /** Synchronously re-render every connected view. */
  function refresh() {
    for (const ref of views) {
      const view = ref.deref();
      if (!view) { views.delete(ref); continue; }
      if (connected(view.root)) dirty.add(view);
    }
    autoSave();
    drain();
  }

  /** Batch a re-render into the next microtask. */
  function schedule(view) {
    if (view) dirty.add(view);
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(drain);
  }

  /** Run cleanups for views rooted at or below `node`. */
  function dispose(node) {
    const view = metadata.get(node)?.view;
    if (view) {
      for (const callback of view.cleanupCallbacks.splice(0)) callback();
      for (const timer of view.effects.values()) clearInterval(timer.id);
      view.effects.clear();
      if (view.scope) scopes.delete(view.scope);
    }
    for (const child of node.childNodes ?? []) dispose(child);
  }

  // A form's bound fields are read back before its own submit handlers run.
  globalThis.document?.addEventListener('submit', e => {
    for (const field of e.target.elements ?? []) {
      for (const record of listeners.get(field)?.values() ?? []) {
        for (const [handler, , bound] of record.handlers) if (bound) { handler(e); schedule(record.view); }
      }
    }
    autoSave();
  }, true);

  // (Where there is a window: a DOM without one, in tests, has no routes.)
  // Back or Forward across a hash fires popstate, then hashchange: one render, at the hashchange.
  let lastHash = globalThis.location?.hash;
  // (An app's own hashchange listener, added first, has drawn the new route already.)
  globalThis.addEventListener?.('hashchange', () => { lastHash = globalThis.location.hash; if (!renderedFor || renderedFor !== globalThis.event) refresh(); });
  globalThis.addEventListener?.('popstate', () => { if (globalThis.location.hash === lastHash) refresh(); });

  const api = {
    enter, append, attr, url, listen, leave, mount, refresh, invalidate, selectValue, here,
    put, begin, slot, arm, item, end, node, done,
    nodes(value) {
      const range = fragments.get(value);
      return range ? rangeNodes(range) : Array.isArray(value) ? value.flatMap(api.nodes)
        : value?.nodeType === 11 ? [...value.childNodes] : [value];
    },
    storageError: '',
    notify() {
      for (const ref of views) {
        const view = ref.deref();
        if (view && connected(view.root)) schedule(view);
      }
    },
    quietly,
    /** `wutu.redraw()`: every view, once, after what runs now (nothing from a render). */
    redraw() {
      if (active) return;
      autoSave();
      api.notify();
    },
    /**
     * JavaScript called a utu closure (a promise's `.then`, a subscription's
     * callback, a listener utu added): it may have changed state, so every
     * view redraws once after it, and stores save; one whose body awaits
     * (`promise`), again as it settles. Not when Wutu called it (a render, a
     * handler, `on mount`, a timer): those redraw as they need.
     */
    touched(promise) {
      if (active || owner || calling) return;
      if (!touching) {
        touching = true;
        queueMicrotask(() => { touching = false; autoSave(); api.notify(); });
      }
      promise?.then(() => api.touched(), error => { api.touched(); setTimeout(() => { throw error; }); });
    },
    /**
     * A timer, started once per key. Started by a render, the view owns it:
     * the first render that does not start it again stops it. Started by an
     * `on mount` or event handler, its element does: it stops once the
     * element is gone. Either stops when the view goes.
     */
    interval(key, milliseconds, callback) {
      const [node, view] = active ? [null, active] : owner ?? [];
      if (!node) {
        if (!view) return;
        view.intervalsSeen.add(key);
      }
      const effects = view?.effects ?? timers, effect = effects.get(key);
      if (effect?.node === node) { effect.callback = callback; return; }
      // (Another element's is replaced: the same `on mount`, on an element made again.)
      if (effect) clearInterval(effect.id);
      const entry = { callback, id: 0, node };
      entry.id = setInterval(() => {
        if (node && !node.isConnected) { clearInterval(entry.id); effects.delete(key); return; }
        const result = quietly(entry.callback);
        autoSave(); schedule(view);
        // (One that awaits: again as it settles.)
        result?.then?.(() => { autoSave(); schedule(view); }, error => { autoSave(); schedule(view); setTimeout(() => { throw error; }); });
      }, Math.max(16, milliseconds));
      effects.set(key, entry);
    },
    /**
     * A hole that calls a function (`= f(a, b);`) with a key the compiler
     * made from its arguments: if the call at this place in this view made
     * its element last time with the same key, it is put back without the
     * call. ("" is never reused.)
     */
    memoHit(key) {
      if (!key || !active) return false;
      const entry = active.memo?.get(here());
      if (entry?.key !== key || !connected(entry.node)) return false;
      memoNode = entry.node;
      return true;
    },
    memoLast() { return memoNode; },
    memoKeep(key, node) { if (key && active) (active.memo ??= new Map()).set(here(), { key, node }); },
    after(callback) { afterRender.push(callback); schedule(); },
    focus(id) { afterRender.push(() => document.getElementById(id)?.focus()); schedule(); },
    cleanup(callback) { if (active) active.cleanupCallbacks[active.cleanupIndex++] = callback; },
    pushGlobal: key => keys.push({ value: String(key), explicit: true, global: true, depth: frames.length }),
    pushKey: key => keys.push({ value: String(key), explicit: true, depth: frames.length }),
    pushCall: key => keys.push({ value: key, explicit: false }),
    popKey: () => keys.pop(),
  };
  return api;
}

// A shared stylesheet (`@style`, `@document`): std:wutu's `style`, shipped
// only to pages that have one. Self-contained, as the runtime is.
export function wutuStyle(sheet) {
  /** A shared sheet joins the `wutu.document` layer, below element styles; its `@import`s go first. */
  function layered(css) {
    // (No regex here: this source ships inside an @es envelope, where a slash
    // next to a backslash would end it.)
    let imports = '', rest = '', i = 0;
    for (let at = css.indexOf('@import', i); at >= 0; at = css.indexOf('@import', i)) {
      // (The `;` outside strings and parentheses: a font URL may have some.)
      let end = -1, quote = '', depth = 0;
      for (let j = at; j < css.length && end < 0; j++) {
        const c = css[j];
        if (quote) { if (c === '\\') j++; else if (c === quote) quote = ''; }
        else if (c === '"' || c === "'") quote = c;
        else if (c === '(') depth++;
        else if (c === ')') depth--;
        else if (c === ';' && depth <= 0) end = j;
      }
      if (end < 0) break;
      const rule = css.slice(at, end);
      rest += css.slice(i, at);
      imports += rule.includes('layer(') ? rule + ';' : rule + ' layer(wutu.document);';
      i = end + 1;
    }
    rest += css.slice(i);
    return imports + (rest.trim() ? '@layer wutu.document{' + rest + '}' : '');
  }

  const installed = globalThis.__wutuStyles ??= new Set();
  const css = layered(sheet);
  if (installed.has(css)) return;
  installed.add(css);
  // Prerendered pages already contain their sheets.
  if ([...document.querySelectorAll('style')].some(node => node.textContent === css)) return;
  const node = document.createElement('style');
  node.setAttribute('data-wutu-style', '');
  node.textContent = css;
  document.head.append(node);
}

// Lazy modules' calls (`using m lazy from "…"`): the page's loader installs
// this as globalThis.__wutuLazy when it has chunks. Self-contained.
export function createWutuLazy() {
  const lazies = new Map();         // lazy call's place -> { key, node, tries }: its placeholder
  let loading = 0;                  // chunks loading
  prefetchWutuChunks();
  /**
   * A lazy module's function (`using m lazy from "…"`), called with `args`:
   * its placeholder, which the element the function makes fills once the
   * module's chunk has loaded (a prerendered placeholder keeps its markup
   * until then). One placeholder per place in the view, made again when
   * the arguments change. A chunk that fails marks its placeholder
   * data-wutu-lazy-error and is tried again by the next render. While
   * chunks load, <html> has data-wutu-loading (a prerenderer waits for it).
   */
  return (path, name, args) => {
    // Outside a render (or before any template ran) the call's place is the page.
    const where = (globalThis.__utuWutu?.here() ?? '') + '|' + path + '|' + name;
    const key = where + '|' + args.map(arg => arg !== null && typeof arg === 'object' ? '#' : String(arg)).join('\u001f');
    const known = lazies.get(where);
    const same = known?.key === key && known.args.length === args.length && known.args.every((arg, i) => Object.is(arg, args[i]));
    if (same && !known.node.hasAttribute('data-wutu-lazy-error')) return known.node;
    const node = same ? known.node : known ? document.createElement('div')
      : [...document.querySelectorAll('[data-wutu-lazy]')].find(n => n.getAttribute('data-wutu-lazy') === key) ?? document.createElement('div');
    node.setAttribute('data-wutu-lazy', key);
    node.removeAttribute('data-wutu-lazy-error');
    lazies.set(where, { key, node, args: [...args] });
    const url = globalThis.__wutuChunks?.[path];
    if (!url) {
      console.error('Wutu: no chunk was built for ' + path);
      return node;
    }
    const tries = same ? (known.tries ?? 0) + 1 : 0;
    lazies.get(where).tries = tries;
    loading++;
    document.documentElement.setAttribute('data-wutu-loading', '');
    import(tries ? url + '?retry=' + tries : url).then(chunk => {
      const make = chunk.exports?.[name];
      if (typeof make !== 'function') throw chunk.error ?? new Error('Wutu: chunk for ' + path + ' has no ' + name);
      const value = make(...args);
      node.replaceChildren(...(globalThis.__utuWutu?.nodes(value) ?? [value]));
      for (const control of node.querySelectorAll('[data-wutu-pending]')) {
        if (control.closest('[data-wutu-lazy]') !== node) continue;
        control.disabled = false;
        control.removeAttribute('data-wutu-pending');
      }
    }).catch(error => {
      node.setAttribute('data-wutu-lazy-error', '');
      console.error(error);
    }).finally(() => {
      if (--loading === 0) document.documentElement.removeAttribute('data-wutu-loading');
    });
    return node;
  };
}

/**
 * Once the page has loaded and the browser is idle, import every lazy chunk
 * (its JS, which fetches its Wasm), one at a time, so a later call finds its
 * module ready: navigating to a lazy page then waits for no network. The
 * module stays cached, and the call's own import() of the same URL resolves
 * at once. Skipped when the visitor asked to save data; a failed prefetch is
 * left for the call to try again.
 */
function prefetchWutuChunks() {
  if (typeof window === 'undefined' || navigator.connection?.saveData) return;
  const idle = callback => (window.requestIdleCallback ?? (f => setTimeout(f, 200)))(callback, { timeout: 3000 });
  const start = () => idle(async () => {
    for (const url of new Set(Object.values(globalThis.__wutuChunks ?? {}))) {
      await import(url).catch(() => {});
    }
  });
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}

// Installed only by typed persistence. DOM-only applications do not ship codecs
// or storage listeners merely because they use reactive templates.
//
// Writes are debounced and skipped when unchanged. A change from another tab is
// applied immediately unless this tab has unsaved edits; then the store is in
// conflict and stops writing until the user explicitly saves or reloads.
export function installWutuStorage(api) {
  if (api.store) return;
  // A non-finite F64 becomes null in JSON; keep the other stored fields.
  api.storageReviveF64 = value => value === null ? 0 : value;
  const stores = new Map();
  // The stored text the reader last refused, given once.
  const refused = () => { const bad = api.storageBad; api.storageBad = ''; return bad; };
  const DEBOUNCE_MS = 180;
  let timer;

  function report(cause) {
    const message = String(cause.message ?? cause);
    if (api.storageError === message) return;
    api.storageError = message;
    api.notify();
  }

  function flush() {
    clearTimeout(timer); timer = 0;
    for (const [key, store] of stores) {
      if (!store.dirty || store.conflict) continue;
      try {
        const value = api.quietly(store.encode);
        if (value !== store.last) {
          // What could not be read is put aside, not lost.
          if (store.bad) {
            localStorage.setItem(key + ':unread', store.bad);
            console.warn(`@stored "${key}" could not be read (${api.storageError}): kept as "${key}:unread"`);
            store.bad = '';
          }
          localStorage.setItem(key, value);
          store.last = value;
        }
        store.dirty = false;
      } catch (cause) {
        report(cause);
      }
    }
  }

  function save(key) {
    const store = stores.get(key);
    if (!store) return;
    store.conflict = false;
    store.dirty = true;
    // (A timer already waiting is kept: one every render restarts never fires while a clock ticks.)
    if (!timer) timer = setTimeout(flush, DEBOUNCE_MS);
  }

  api.flush = flush;
  api.save = save;
  api.autoSave = () => {
    for (const [key, store] of stores) if (!store.manual && !store.conflict) save(key);
  };
  api.store = (key, encode, manual = false, apply = null) => {
    let last = null;
    try { last = localStorage.getItem(key); } catch { /* no store: reads '' */ }
    stores.set(key, { encode, manual, apply, last, dirty: false, bad: refused() });
  };
  api.reload = key => {
    const store = stores.get(key);
    if (!store) return;
    try {
      const raw = localStorage.getItem(key);
      api.storageError = '';
      api.quietly(() => store.apply?.(raw ?? ''));
      store.last = raw;
      store.bad = refused();
      store.dirty = false;
      store.conflict = false;
      api.refresh();
    } catch (cause) {
      report(cause);
    }
  };

  const on = (...a) => globalThis.addEventListener?.(...a); on('pagehide', flush);
  on('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  on('storage', event => {
    // A null key is another tab's clear(): every store is removed.
    for (const store of event.key === null ? [...stores.values()] : [stores.get(event.key)]) {
      if (!store) continue;
      if (store.dirty) {
        store.conflict = true;
        clearTimeout(timer); timer = 0;
        report('Unsaved local changes conflict with another tab. Reload or explicitly save to keep this tab.');
        continue;
      }
      try {
        api.storageError = '';
        api.quietly(() => store.apply?.(event.newValue ?? ''));
        store.last = event.newValue;
        store.bad = refused();
        api.refresh();
      } catch (cause) {
        report(cause);
      }
    }
  });
}
