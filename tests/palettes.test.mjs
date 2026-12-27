import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createController } from '../src/controller.ts';
import { modes, names, palettes, stylesheet } from '../src/palettes.ts';

function channels(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/);
  return hex.slice(1).match(/../g).map(s => parseInt(s, 16));
}
function luminance(hex) {
  const [r, g, b] = channels(hex).map(n => n / 255).map(n => n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}
function contrast(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

for (const mode of modes) {
  const [paper, text] = mode === 'light' ? ['#ffffff', '#292936'] : ['#232329', '#ffffff'];
  for (const [choice, palette] of Object.entries(palettes[mode])) {
    test(`${mode} ${choice}: every foreground on every supported background`, () => {
      const fills = names.map(name => palette[name][0]);
      const inks = names.map(name => palette[name][1]);
      const groups = {
        'body / fill': fills.map(fill => contrast(text, fill)),
        'font / page': inks.map(ink => contrast(ink, paper)),
        'font / fill': inks.flatMap(ink => fills.map(fill => contrast(ink, fill))),
      };
      for (const [pair, ratios] of Object.entries(groups)) {
        const worst = Math.min(...ratios);
        console.log(`${mode} ${choice} ${pair} min ${worst.toFixed(2)}:1`);
        assert.ok(worst >= 4.5, `${pair}: ${worst}`);
      }
      for (const index of [0, 1]) {
        const [br, bg, bb] = channels(palette.blue[index]);
        const [gr, gg, gb] = channels(palette.green[index]);
        const [yr, yg, yb] = channels(palette.yellow[index]);
        assert.ok(bb > Math.max(br, bg) && gg > Math.max(gr, gb) && Math.min(yr, yg) > yb);
      }
    });
  }
}

test('invalid settings cannot become selectors, declarations or prototype lookups', () => {
  for (const value of [undefined, null, 'default', '__proto__', 'constructor', 'red;} body {color:red', ['soft']]) {
    assert.equal(stylesheet({ light: value, dark: value }), '');
    assert.equal(stylesheet({ light: value, dark: 'soft' }), stylesheet({ light: 'default', dark: 'soft' }));
  }
});

function host() {
  const values = { 'palette-light': 'soft', 'palette-dark': 'contrast' };
  const listeners = new Map();
  const sheets = new Map();
  const writes = [];
  const plugin = {
    settings: {
      async registerDropdownSetting(setting) { values[setting.id] ??= setting.defaultValue; },
      async getSetting(key) { return values[key]; },
    },
    event: {
      addListener(event, id, fn) { listeners.set(id, fn); },
      removeListener(event, id, fn) { if (listeners.get(id) === fn) listeners.delete(id); },
    },
    app: {
      async registerCSS(id, css) { writes.push(css); sheets.set(id, css); },
    },
  };
  return { values, listeners, sheets, writes, plugin };
}

test('repeated switches retain one contribution, clear both defaults, and reactivate from saved settings', async () => {
  const { values, listeners, sheets, plugin } = host();
  for (let i = 0; i < 2; i++) {
    const controller = createController(plugin, 'setting.changed');
    await controller.start();
    assert.equal([...sheets.values()][0], stylesheet({ light: 'soft', dark: 'contrast' }));
    for (const next of ['contrast', 'soft', 'default']) {
      for (const key of ['palette-dark', 'palette-light']) {
        values[key] = next;
        await listeners.get(key)();
        assert.equal(sheets.size, 1);
        assert.equal([...sheets.values()][0], stylesheet({ light: values['palette-light'], dark: values['palette-dark'] }));
      }
    }
    assert.equal([...sheets.values()][0], '');
    controller.stop();
    assert.equal(listeners.size, 0);
    sheets.clear(); // The host owns the contribution lifetime.
    values['palette-light'] = 'soft';
    values['palette-dark'] = 'contrast';
  }
});

for (const disable of [false, true]) {
  test(`pending settings read cannot overwrite ${disable ? 'disable' : 'a newer choice'}`, async () => {
    const { plugin, listeners, writes, values } = host();
    const controller = createController(plugin, 'setting.changed');
    await controller.start();
    writes.length = 0;
    const { promise, resolve } = Promise.withResolvers();
    const normal = plugin.settings.getSetting;
    plugin.settings.getSetting = id => id === 'palette-light' ? promise : normal(id);
    const pending = listeners.get('palette-light')();
    plugin.settings.getSetting = normal;
    values['palette-light'] = 'default';
    await listeners.get('palette-light')();
    if (disable) controller.stop();
    resolve('contrast');
    await pending;
    assert.deepEqual(writes, disable ? [] : [stylesheet({ light: 'default', dark: 'contrast' })]);
  });
}

for (const failure of ['read', 'write']) {
  test(`a rejected ${failure} cannot discard a queued reset`, async () => {
    const { values, listeners, plugin, sheets } = host();
    const messages = [];
    plugin.app.toast = async text => messages.push(text);
    const controller = createController(plugin, 'setting.changed');
    await controller.start();

    const started = Promise.withResolvers();
    const delayed = Promise.withResolvers();
    const [api, method] = failure === 'read'
      ? [plugin.settings, 'getSetting']
      : [plugin.app, 'registerCSS'];
    const original = api[method];
    api[method] = () => {
      api[method] = original;
      started.resolve();
      return delayed.promise;
    };
    values['palette-light'] = 'contrast';
    const pending = listeners.get('palette-light')();
    await started.promise;
    values['palette-light'] = values['palette-dark'] = 'default';
    await listeners.get('palette-dark')();
    delayed.reject(new Error('interrupted'));
    await pending;
    assert.equal(sheets.get('inline-palettes'), '');
    assert.deepEqual(messages, []);
  });
}

test('retrying a previous selection repairs an unacknowledged CSS write', async () => {
  const { values, listeners, plugin, sheets } = host();
  const controller = createController(plugin, 'setting.changed');
  await controller.start();
  const before = sheets.get('inline-palettes');

  const register = plugin.app.registerCSS;
  plugin.app.registerCSS = async (id, css) => {
    plugin.app.registerCSS = register;
    await register(id, css);
    throw Error('acknowledgement lost');
  };
  let errors = 0;
  plugin.app.toast = async () => { errors++; };
  values['palette-light'] = 'contrast';
  await listeners.get('palette-light')();
  assert.notEqual(sheets.get('inline-palettes'), before);
  values['palette-light'] = 'soft';
  await listeners.get('palette-light')();
  assert.equal(sheets.get('inline-palettes'), before);
  assert.equal(errors, 1);
});

test('disable during a rejected CSS write drops queued work and notifications', async () => {
  const { values, listeners, plugin, writes } = host();
  const controller = createController(plugin, 'setting.changed');
  await controller.start();

  const started = Promise.withResolvers();
  const delayed = Promise.withResolvers();
  const messages = [];
  plugin.app.toast = async text => messages.push(text);
  plugin.app.registerCSS = () => {
    started.resolve();
    return delayed.promise;
  };
  values['palette-light'] = 'contrast';
  const pending = listeners.get('palette-light')();
  await started.promise;
  values['palette-dark'] = 'default';
  await listeners.get('palette-dark')();
  controller.stop();
  delayed.reject(new Error('disabled'));
  await pending;
  assert.equal(listeners.size, 0);
  assert.equal(writes.length, 1);
  assert.deepEqual(messages, []);
});

test('a failed notification does not block the next setting change', async () => {
  const { values, listeners, plugin, sheets } = host();
  const controller = createController(plugin, 'setting.changed');
  await controller.start();
  const read = plugin.settings.getSetting;
  plugin.settings.getSetting = async () => { throw Error('unavailable'); };
  plugin.app.toast = async () => { throw Error('notifications unavailable'); };
  await listeners.get('palette-light')();
  plugin.settings.getSetting = read;
  values['palette-light'] = values['palette-dark'] = 'default';
  await listeners.get('palette-dark')();
  assert.equal(sheets.get('inline-palettes'), '');
});
