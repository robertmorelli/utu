// cli/version.mjs — which utu this is: its version, and the commit it was built from.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

/**
 * The commit of this repository, with `+changes` when a file of utu's own is
 * not as committed; in a package, the one `bun run build` recorded; else null.
 */
export function commit() {
  if (existsSync(path.join(ROOT, '.git'))) {
    try {
      const git = (...args) => execFileSync('git', ['-C', ROOT, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      const changed = git('status', '--porcelain', '--', 'cli', 'selfhost', 'src', 'std', 'tools', 'package.json');
      return `${git('rev-parse', '--short=8', 'HEAD')}${changed ? '+changes' : ''}`;
    } catch {}
  }
  try { return readFileSync(path.join(ROOT, 'dist', 'utu.commit'), 'utf8').trim() || null; } catch { return null; }
}

/** `utu 0.1.0 (3c6e81c0)`. */
export function versionText() {
  const { version } = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const at = commit();
  return `utu ${version}${at ? ` (${at})` : ''}`;
}
