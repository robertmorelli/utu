// examples/wutu-regressions, built prerendered and hydrated in Chromium (and
// WebKit with --webkit): behaviors once broken (hydration, reuse, bindings,
// timers, @unmanaged, custom elements, SVG roots).
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chromium, webkit } from 'playwright';

const out = await fs.mkdtemp(path.resolve('.tmp-wutu-regressions-'));
let server, browser;
try {
  execFileSync('node', ['cli/utu.mjs', 'build', 'examples/wutu-regressions/main.utu', '--out', out], { stdio: 'pipe' });
  // A component passed to another lands inside it, prerendered too.
  const nested = (await fs.readFile(path.join(out, 'index.html'), 'utf8')).match(/<div id="nested"[^>]*>(.*?)<\/div>/)[1];
  assert.equal(nested.replace(/ (data-wutu|class)="[^"]*"/g, ''),
    ['0', 'a', 'a|b'].map(w => `<figure><header>Title</header><span>${w}</span></figure>`).join(''));
  server = http.createServer(async (req, res) => {
    try {
      const name = req.url === '/' ? 'index.html' : req.url.slice(1);
      res.setHeader('Content-Type', name.endsWith('.wasm') ? 'application/wasm' : name.endsWith('.js') ? 'text/javascript' : 'text/html');
      res.end(await fs.readFile(path.join(out, name)));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const engine = process.argv.includes('--webkit') ? webkit : chromium;
  browser = await engine.launch();
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-utu-ready'));
  const result = await page.evaluate(async () => {
    const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const o = {};
    o.pending = $$('[data-wutu-pending],[data-wutu-prerender]').length;
    o.enabled = !$('#q').disabled && !$('#go').disabled;
    o.hydrated = [$('#hid').hidden, $('#fill').style.width, $('#tip').title];
    o.label = $('label').htmlFor;
    o.card = $('my-card').textContent;
    o.chart = $('#chart').textContent;
    o.circle = $('circle').getAttribute('r');
    o.xlink = [$('#ns').getAttributeNS('http://www.w3.org/1999/xlink', 'href'), $('#ns').getAttributeNS('http://www.w3.org/XML/1998/namespace', 'space')];
    o.rows = $$('.row').map(r => r.children.length);
    o.method = $('#method').textContent;
    const clock = $('#clock').textContent;
    const shape = () => $$('#nested > *').map(f => f.localName + ':' + [...f.children].map(c => c.localName).join(',') + ':' + f.textContent).join(' ');
    o.nested = shape();
    const spans = $$('#nested span');
    o.inputs = [$('#number').value, $('#pick').value];
    $('#bump').click(); await sleep(20);
    o.rowsAfter = $$('.row').map(r => r.children.length);
    o.methodAfter = $('#method').textContent;
    o.nestedAfter = shape();
    o.nestedKept = $$('#nested span').every((s, i) => s === spans[i]);
    o.clockChanged = $('#clock').textContent !== clock;
    $('#go').click(); await sleep(20);
    o.submitted = $('#n').textContent;
    $('#numbers').click(); await sleep(20);
    o.numbers = [$('#number').value, $('#capped').value];
    // An I32 binds too: its value, and an entry read back as an I32.
    o.count = $('#count').value;
    $('#count').value = '12'; $('#count').dispatchEvent(new Event('input')); await sleep(20);
    o.counted = [$('#n').textContent, $('#count').value];
    $('#more').click(); await sleep(20);
    o.pickAfter = $('#pick').value;
    // A multiple select with only the empty value chosen is one pick, not none.
    const multi = $('#multi'), optionsOf = () => [...multi.options].map(o => o.selected);
    o.template = $('#tpl').textContent;
    o.multiStart =[optionsOf(), $('#picks').textContent];
    multi.options[0].selected = false; multi.dispatchEvent(new Event('change')); await sleep(20);
    o.multiNone = [optionsOf(), $('#picks').textContent];
    multi.options[0].selected = true; multi.dispatchEvent(new Event('change')); await sleep(20);
    o.multiEmpty = [optionsOf(), $('#picks').textContent];
    $('#stop').click(); await sleep(30);
    const beats = $('#beats').textContent;
    await sleep(150);
    o.beatsStill = $('#beats').textContent === beats;
    o.chartAfter = $('#chart').textContent;
    return o;
  });
  // Trusted clicks: renders run between their events. A sibling of an if that
  // closes on blur keeps its click; a checkbox or radio under an `on click`
  // stays checked; an `on mount` runs only on a connected element.
  await page.click('#field'); await page.click('#pa');
  await page.click('#field'); await page.click('#pb');
  await page.click('#cb'); await page.click('#rb'); await page.waitForTimeout(20);
  Object.assign(result, await page.evaluate(() => ({
    clicks: document.querySelector('#clicks').textContent,
    checks: [document.querySelector('#cb').checked, document.querySelector('#rb').checked, document.querySelector('#checked').textContent],
    mounts: document.querySelector('#mounts').textContent,
  })));
  assert.deepEqual(result, {
    pending: 0, enabled: true, hydrated: [true, '40%', 'tip'], label: 'q', card: 'custom', chart: 'drawn;', circle: '0', xlink: ['#c0', 'preserve'],
    rows: [1, 1], method: 'm0',
    nested: 'figure:header,span:Title0 figure:header,span:Titlea figure:header,span:Titlea|b',
    nestedAfter: 'figure:header,span:Title1 figure:header,span:Titlea figure:header,span:Titlea|b', nestedKept: true, inputs: ['2.5', 'c'],
    rowsAfter: [1, 1], methodAfter: 'm1', clockChanged: true, submitted: '2',
    numbers: ['7', '20'], count: '2', counted: ['12', '12'], pickAfter: 'd',
    template: 'ab;', multiStart: [[true, false], '1'], multiNone: [[false, false], '0'], multiEmpty: [[true, false], '1'], beatsStill: true, chartAfter: 'drawn;',
    clicks: 'AB', checks: [true, true, 'true b 2'], mounts: '1;',
  });
  // A tick that awaits redraws as it settles, not at the next tick. (Its own page: nothing else redraws.)
  const ticking = await browser.newPage();
  await ticking.goto(`http://127.0.0.1:${server.address().port}`);
  await ticking.waitForFunction(() => document.documentElement.hasAttribute('data-utu-ready'));
  await ticking.evaluate(() => document.querySelector('#stop').click());
  if (await ticking.evaluate(() => 'promising' in WebAssembly)) {
    await ticking.waitForFunction(() => document.querySelector('#late').textContent === '7', null, { timeout: 2700, polling: 10 });
  }
  await ticking.close();
  // A password manager sets a field with no event: a redraw keeps it, and the state reads it.
  const login = await browser.newPage();
  login.on('pageerror', e => errors.push(e.message));
  const shown = () => login.evaluate(() => ['mail', 'pass', 'digits', 'level'].map(id => document.getElementById(id).value).concat(document.querySelector('#filled').textContent));
  const fill = values => login.evaluate(values => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    for (const [id, value, event] of values) { const field = document.getElementById(id); set.call(field, value); if (event) field.dispatchEvent(new Event(event, { bubbles: true })); }
  }, values);
  const press = async id => { await login.evaluate(id => document.getElementById(id).click(), id); await login.waitForTimeout(40); };
  await login.goto(`http://127.0.0.1:${server.address().port}`);
  await login.waitForFunction(() => document.documentElement.hasAttribute('data-utu-ready'));
  await fill([['mail', 'a@b.c'], ['pass', 'secret']]); await press('bump');
  assert.deepEqual(await shown(), ['a@b.c', 'secret', '', '20', 'a@b.c:secret'], 'both filled, then a redraw');
  await login.evaluate(() => document.querySelector('#login').reset()); await press('bump');
  assert.deepEqual((await shown()).slice(0, 2), ['a@b.c', 'secret'], 'a reset form shows the state');
  await press('clear');
  assert.deepEqual(await shown(), ['', '', '', '30', ':'], 'the state still clears a filled field');
  await fill([['pass', 'other'], ['mail', 'd@e.f', 'input']]); await login.waitForTimeout(40);
  assert.deepEqual(await shown(), ['d@e.f', 'other', '', '30', 'd@e.f:other'], 'both filled, an event on one');
  await fill([['digits', '1x', 'input']]); await login.waitForTimeout(40);
  assert.equal((await shown())[2], '1', 'a handler that corrects what is typed');
  await fill([['digits', '1x', 'input']]); await login.waitForTimeout(40);
  assert.equal((await shown())[2], '1', 'and corrects it to what the state already was');
  await login.addInitScript(() => new MutationObserver((_, seen) => {
    const mail = document.getElementById('mail'), pass = document.getElementById('pass');
    if (mail && pass) { seen.disconnect(); mail.value = 'g@h.i'; pass.value = 'early'; }
  }).observe(document, { childList: true, subtree: true }));
  await login.reload();
  await login.waitForFunction(() => document.documentElement.hasAttribute('data-utu-ready')); await press('bump');
  assert.deepEqual(await shown(), ['g@h.i', 'early', '', '20', 'g@h.i:early'], 'filled as the page loads');
  assert.deepEqual(errors, []);
  console.log(`${engine.name()}: Wutu regressions (hydration, reuse, bindings, timers, @unmanaged, custom elements, SVG roots) passed`);
} finally {
  await browser?.close();
  if (server) await new Promise(r => server.close(r));
  await fs.rm(out, { recursive: true, force: true });
}
