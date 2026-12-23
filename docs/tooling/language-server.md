# The language server

`utu lsp` is a language server on stdin and stdout, for any editor that speaks
LSP. It is the self-hosted compiler (`dist/utu.wasm`) answering the editor's
questions; there is no second analyzer ([principles](../compiler/principles.md)).

```sh
node cli/utu.mjs lsp
```

## What it answers

| request | answer |
|---|---|
| diagnostics | both builds `utu check` makes (the exports' and the tests'), with what could be simpler (a quick fix each), on every edit; an edit to an open file, or closing one, also rechecks the other open files |
| hover | a declaration's first line (a module's type `&` by the module's name), a local's or parameter's checked type, and its `///` doc comment |
| go to definition | names, fields, and methods (a method by its receiver's type, as checked) |
| find references, highlights | every name that resolves to the declaration, in the program and in the files that import its file (open or not, directly or through another); a protocol's member, the functions implementing it (`fn P[T].m`), and the fields satisfying a getter or setter (`struct S[P]: \| w: I32` for `get w`) are one name |
| rename | the same names; refused when the file would then make a mistake it did not (a keyword, a type's name, a name already there), or when a name would then mean another declaration (one renamed, captured by a closure's parameter or a local nearer it; another's, captured by the renamed one), in every program it edits; refused, not made in part, when a file that imports the name's file cannot be read, does not parse, or stops at an import that does not resolve; the standard library and `main` are not renamed |
| outline | the file's types, functions, globals, fields, and variants, nested |
| formatting | the whole file, as `utu format` lays it out (the editor's tab options do not apply); a file that does not parse is left as is |
| semantic tokens | each name colored by what it names (function, parameter, field, …) |
| completion | after `e.` (a name, a field, a call, an index), the fields of e's type and its methods; after `e?.`, those of what a nullable e holds; after `M.`, what module M holds; after `T.`, a type's variants, functions and methods; elsewhere, the function's locals, the file's declarations, the prelude's types, and the keywords |

## How it works

Every answer is read from a build of the program whose entry is the file
asked about. A build takes a few milliseconds (1 to 20 for the programs in
`examples/`), so nothing is incremental: the compiler holds one program, and
a question about another file, or after an edit, builds again. The names come
from the compiler's resolution tables (`node_decl`, `decl_node`), read in
place through `src/selfhost/query.js`; types come from the last check
(`decl_checked_type`).

A file that does not parse shows each broken declaration's first error, up to 20.

While a file does not parse (or an import does not resolve), hover,
definition, references, highlights, the outline and semantic tokens answer
from the file's last text that did, built again, its places moved to the
lines they are on now (a line edited since has none). Rename waits until the
file parses.

Text being typed rarely parses, so completion builds the text with a name
where the one being typed is (followed by `;`, `);` or ` }` when that is what
it takes to parse), and reads the receiver's type from that build.

`src/selfhost/lsp.js` touches no file system or stream: the host gives it the
compiler, a compile host per program, the mapping between URIs and file keys,
a function to send messages, and the `.utu` files under the workspace's
folders (else the open files' folders; not in `node_modules` or a hidden
folder; a link to a folder is followed, each folder once). Rename and
references read those once each, for the files
importing the name's file (by their `using … from "…"` paths, not one in a
comment), and build only those. A file outside the workspace's folders that
imports the name's file is not found: rename does not edit it. Rename is
refused when a folder there cannot be listed or a `.utu` file read (either
may import it; a link to no file is no file), or when an importer's build
stops at an import that does not resolve. `cli/utu.mjs` is the host for Node (LSP's
framing on stdio). Definitions in the standard library open its file in
`std/` when this repository is where the server runs; that file is its `std:`
module (its mistakes are not shown: built alone, it would declare the
prelude's types twice). An unsaved buffer (`untitled:`) keeps its URI.

## Editors

Neovim (0.11+):

```lua
vim.lsp.config('utu', { cmd = { 'node', '/path/to/utu/cli/utu.mjs', 'lsp' }, filetypes = { 'utu' } })
vim.lsp.enable('utu')
vim.filetype.add({ extension = { utu = 'utu' } })
```

Helix: `node editors/helix/install.mjs` installs the language server, the
tree-sitter grammar, and highlight, injection, text-object, and indent queries
(see [editors/helix](../../editors/helix/README.md)). By hand, `languages.toml`:

```toml
[language-server.utu]
command = "node"
args = ["/path/to/utu/cli/utu.mjs", "lsp"]

[[language]]
name = "utu"
scope = "source.utu"
file-types = ["utu"]
language-servers = ["utu"]
```

Zed, Sublime (LSP package), Emacs (eglot), and Kakoune take the same command.
