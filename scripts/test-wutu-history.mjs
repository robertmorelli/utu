// One render per step in Chromium and WebKit: Back and Forward across `#`
// routes (popstate, then hashchange, fire for one step) and a link, with the
// app's own hashchange listener, which redraws first, then Wutu's.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium, webkit } from 'playwright';

const out = await fs.mkdtemp(path.join(os.tmpdir(), 'wutu-history-'));
const browsers = [];
try {
  const entry = path.join(out, 'main.utu');
  await fs.writeFile(entry, await fs.readFile('examples/wutu-history/main.utu', 'utf8'));
  const build = spawnSync('node', ['cli/utu.mjs', 'build', entry, '--out', out], { encoding: 'utf8' });
  assert.equal(build.status, 0, build.stderr || build.stdout);
  for (const engine of [chromium, webkit]) {
    let browser;
    try { browser = await engine.launch(); }
    catch (error) {
      if (!/mach_port_rendezvous|Permission denied \(1100\)/.test(String(error))) throw error;
      console.log(`Wutu history: ${engine.name()} blocked by the sandbox; skipped`);
      continue;
    }
    browsers.push(browser);
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error));
    await page.route('http://wutu.local/**', async route => {
      const name = new URL(route.request().url()).pathname.slice(1) || 'index.html';
      const body = await fs.readFile(path.join(out, name));
      await route.fulfill({ body, contentType: name.endsWith('.wasm') ? 'application/wasm' : name.endsWith('.js') ? 'text/javascript' : 'text/html' });
    });
    await page.goto('http://wutu.local/');
    await page.waitForFunction(() => document.documentElement.hasAttribute('data-utu-ready'));
    const name = engine.name();
    const route = () => page.locator('.route').textContent();
    const renders = () => page.evaluate(() => globalThis.renders);
    // (Settled: a late second render would land here.)
    const settle = () => page.evaluate(() => new Promise(r => setTimeout(r, 50)));
    await page.click('.one');
    await page.waitForFunction(() => document.querySelector('.route').textContent === '/one');
    await settle();
    let before = await renders();
    await page.click('.two');
    await page.waitForFunction(() => document.querySelector('.route').textContent === '/two');
    await settle();
    assert.equal(await renders(), before + 1, `${name}: a link renders once`);
    assert.equal(await page.locator('.seen').textContent(), '/two', `${name}: the app's listener ran first`);
    before = await renders();
    await page.goBack();
    await page.waitForFunction(() => document.querySelector('.route').textContent === '/one');
    await settle();
    assert.equal(await renders(), before + 1, `${name}: Back across a hash renders once`);
    before = await renders();
    await page.goForward();
    await page.waitForFunction(() => document.querySelector('.route').textContent === '/two');
    await settle();
    assert.equal(await renders(), before + 1, `${name}: Forward across a hash renders once`);
    assert.equal(await route(), '/two');
    assert.deepEqual(errors, []);
    console.log(`Wutu history: ${name} links, Back and Forward render once each`);
  }
} finally {
  for (const browser of browsers) await browser.close();
  await fs.rm(out, { recursive: true, force: true });
}
