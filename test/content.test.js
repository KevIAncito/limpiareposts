// Pruebas con un DOM falso y un reloj simulado. Ejecutar: node --test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const code = fs.readFileSync(path.join(__dirname, '..', 'content.js'), 'utf8');

function load() {
  let now = 0;
  let listener;
  const timers = [];
  const clicks = [];
  const repost = {
    offsetParent: {},
    getAttribute: () => 'Remove repost',
    click: () => clicks.push(now),
  };
  vm.runInNewContext(code, {
    window: {},
    location: { href: 'https://www.tiktok.com/@yo/video/1' },
    document: {
      querySelectorAll: () => [repost],
      querySelector: () => null,
      dispatchEvent: () => {},
    },
    KeyboardEvent: class {},
    Date: { now: () => now },
    setTimeout: (fn, ms) => timers.push({ at: now + ms, fn }),
    chrome: { runtime: { onMessage: { addListener: (f) => { listener = f; } } } },
  });
  const send = (cmd) => {
    let out;
    listener({ cmd }, null, (s) => { out = s; });
    return out;
  };
  const advance = async (ms) => {
    const end = now + ms;
    for (;;) {
      await new Promise((r) => setImmediate(r));
      timers.sort((a, b) => a.at - b.at);
      if (!timers.length || timers[0].at > end) break;
      const t = timers.shift();
      now = t.at;
      t.fn();
    }
    now = end;
  };
  return { send, advance, clicks };
}

const minGap = (xs) => Math.min(...xs.slice(1).map((x, i) => x - xs[i]));

test('Detener e Iniciar rápido no duplica el ritmo', async () => {
  const x = load();
  x.send('start');
  await x.advance(500);
  x.send('stop');
  x.send('start');
  await x.advance(60_000);
  assert.ok(x.clicks.length > 5);
  assert.ok(minGap(x.clicks) >= 4200, `separación mínima: ${minGap(x.clicks)} ms`);
});

test('pausa 3 minutos tras 100 reposts', async () => {
  const x = load();
  x.send('start');
  await x.advance(20 * 60_000);
  assert.ok(x.clicks.length > 100);
  assert.ok(x.clicks[100] - x.clicks[99] >= 180_000);
});

test('detenerse durante la pausa no la salta', async () => {
  const x = load();
  x.send('start');
  while (x.send('status').phase !== 'waiting') await x.advance(1000);
  x.send('stop');
  await x.advance(2000);
  x.send('start');
  await x.advance(60_000);
  assert.strictEqual(x.clicks.length, 100);
});
