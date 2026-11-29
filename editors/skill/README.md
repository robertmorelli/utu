# utu skills for Claude Code

`writing-utu/SKILL.md` teaches an agent idiomatic utu: tagged data, nullables, pipelines, interop, the low-level parts (mem/vec, `@ir`, `@wat`, directives, operator overloads, `std:Simd`), the CLI, and the common mistakes with what the compiler says. `writing-wutu/SKILL.md` covers Wutu sites: pages, components, state, and the markup and CSS rules. Agents load them before writing or reviewing `.utu` code.

```sh
for s in writing-utu writing-wutu; do ln -s "$PWD/editors/skill/$s" ~/.claude/skills/$s; done                  # every project
for s in writing-utu writing-wutu; do ln -s "$PWD/editors/skill/$s" /path/to/project/.claude/skills/$s; done   # one project
```

Run from this repository. A link keeps the skills current with the checkout. They name docs by their path here (`docs/language/…`).
