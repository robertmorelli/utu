// `@scoped` CSS in Chromium and WebKit: it reaches its root (`:scope`) and
// what is inside, to a nested scoped component (not an unscoped one); it wins
// over the page's `@document` whatever the specificity, and loses to a style
// written on an element.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium, webkit } from 'playwright';

const source = await fs.readFile('examples/wutu-scoped/main.utu', 'utf8');

const out = await fs.mkdtemp(path.join(os.tmpdir(), 'wutu-scoped-'));
const browsers = [];
try {
  const entry = path.join(out, 'main.utu');
  await fs.writeFile(entry, source);
  const args = ['cli/utu.mjs', 'build', entry, '--out', out];
  let build = spawnSync('node', args, { encoding: 'utf8' });
  if (build.status !== 0 && /listen EPERM/.test(build.stderr)) build = spawnSync('node', [...args, '--no-prerender'], { encoding: 'utf8' });
  assert.equal(build.status, 0, build.stderr || build.stdout);
  const css = (await fs.readdir(out)).filter(name => name.endsWith('.css'));
  const sheet = (await Promise.all(css.map(name => fs.readFile(path.join(out, name), 'utf8')))).join('');
  assert.equal(sheet.match(/@scope/g)?.length, 2, `one @scope per component, not per use: ${sheet}`);
  for (const engine of [chromium, webkit]) {
    let browser;
    try { browser = await engine.launch(); }
    catch (error) {
      if (!/mach_port_rendezvous|Permission denied \(1100\)/.test(String(error))) throw error;
      console.log(`Wutu @scoped: ${engine.name()} blocked by the sandbox; skipped`);
      continue;
    }
    browsers.push(browser);
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error));
    await page.route('http://wutu.local/**', async route => {
      const name = new URL(route.request().url()).pathname.slice(1) || 'index.html';
      const body = await fs.readFile(path.join(out, name));
      const type = name.endsWith('.wasm') ? 'application/wasm' : name.endsWith('.js') ? 'text/javascript' : name.endsWith('.css') ? 'text/css' : 'text/html';
      await route.fulfill({ body, contentType: type });
    });
    await page.goto('http://wutu.local/');
    await page.waitForFunction(() => document.documentElement.hasAttribute('data-utu-ready'));
    const style = (selector, property) => page.locator(selector).first().evaluate((node, p) => getComputedStyle(node)[p], property);
    const name = engine.name();
    assert.equal(await page.locator('.outer').count(), 2, name);
    assert.equal(await style('.outer', 'borderTopWidth'), '3px', `${name}: :scope is the component's root`);
    assert.equal(await style('.inner', 'borderTopWidth'), '5px', `${name}: a nested scoped root has its own :scope`);
    assert.equal(await style('.own', 'color'), 'rgb(2, 2, 2)', `${name}: @scoped wins over @document`);
    assert.equal(await style('.plain', 'color'), 'rgb(2, 2, 2)', `${name}: an unscoped component is inside the scope`);
    assert.equal(await style('.in', 'color'), 'rgb(1, 1, 1)', `${name}: the scope stops at a nested scoped component`);
    assert.equal(await style('.local', 'color'), 'rgb(4, 4, 4)', `${name}: a style on the element wins over @scoped`);
    assert.equal(await style('.page', 'color'), 'rgb(1, 1, 1)', `${name}: outside every scope, the page's CSS`);
    assert.deepEqual(errors, []);
    console.log(`Wutu @scoped: ${name} root, limit, layers and element CSS passed`);
  }
} finally {
  for (const browser of browsers) await browser.close();
  await fs.rm(out, { recursive: true, force: true });
}
