// Synthetic host for the two built sandbox entries. Never connects to a knowledge base.
const $ = selector => document.querySelector(selector);
const theme = $('#theme'), settings = $('#settings'), status = $('#status');
const preview = $('#preview'), toggle = $('#toggle'), run = $('#run');
const dialog = $('dialog'), popup = $('iframe');
const root = new URL('/dist/', location.href).href;
const index = document.createElement('iframe');
index.hidden = true;
index.sandbox = 'allow-scripts';
index.title = 'Palette background widget';
document.body.append(index);
const marks = ['blue', 'green', 'yellow', 'red', 'orange', 'purple', 'gray', 'brown', 'pink'];
const defaults = document.createElement('style');
for (const name of marks) {
  defaults.textContent += `
    .highlight-color--${name} { background: var(--highlight-color-${name}, #e1eee8) }
    .text-color--${name} { color: var(--text-color-${name}, #4f5c79) }
    .dark { --highlight-color-${name}: #3a4955; --text-color-${name}: #b3c5d8 }`;
  const pair = document.createElement('div');
  for (const kind of ['highlight', 'text']) {
    const span = document.createElement('span');
    span.className = `${kind}-color--${name}`;
    span.textContent = name[0].toUpperCase() + name.slice(1);
    pair.append(span);
  }
  $('#swatches').append(pair);
}
// A low-separation theme, not a reconstruction of RemNote's default colors.
defaults.textContent += `
  .light { --highlight-color-blue:#d4f1f8; --highlight-color-green:#d3f4ee; --highlight-color-yellow:#f7f6d6;
    --text-color-blue:#457aa3; --text-color-green:#508682; --text-color-yellow:#9b8437;
    --highlight-color-red:#ffe9ed; --highlight-color-orange:#ffe4ce; --highlight-color-purple:#efe6f8;
    --highlight-color-gray:#ebebeb; --highlight-color-brown:#eee4db; --highlight-color-pink:#ffedf8;
    --text-color-red:#b94555; --text-color-orange:#b76628; --text-color-purple:#8863ab;
    --text-color-gray:#696970; --text-color-brown:#915d46; --text-color-pink:#ba5ea4 }
  .dark { --highlight-color-blue:#355465; --highlight-color-green:#395a59; --highlight-color-yellow:#625d36;
    --text-color-blue:#89aebf; --text-color-green:#84b7ac; --text-color-yellow:#c1b681;
    --highlight-color-red:#73434a; --highlight-color-orange:#815338; --highlight-color-purple:#533d6a;
    --highlight-color-gray:#52555c; --highlight-color-brown:#59463a; --highlight-color-pink:#693a58;
    --text-color-red:#de828b; --text-color-orange:#d48341; --text-color-purple:#b18cd4;
    --text-color-gray:#a4a4a8; --text-color-brown:#b27a5e; --text-color-pink:#c984b0 }`;
document.head.append(defaults);

const values = new Map(), sheets = new Map();
let command, registeredPopup, onApplied;
function send(frame, data) {
  frame.contentWindow.postMessage({ ...data, isIntendedForRemNoteAPIPlugin: true }, '*');
}
function changeMode() {
  document.body.className = theme.value;
  for (const frame of [index, popup]) if (frame.hasAttribute('src')) {
    send(frame, { eventId: 'setDarkMode', args: { darkMode: theme.value === 'dark' } });
  }
}
theme.onchange = changeMode;
function load(frame, name) {
  frame.src = `${root}index.html?widgetName=${name}&pluginId=remnote-highlight-palettes`;
}
function dropdown(args) {
  const select = document.createElement('select');
  select.id = args.id;
  for (const item of args.options) select.add(new Option(item.label, item.value));
  select.value = values.get(args.id) ?? args.defaultValue;
  values.set(args.id, select.value);
  select.onchange = () => {
    values.set(args.id, select.value);
    send(index, { eventId: 'setting.changed', listenerKey: args.id, args: { value: select.value } });
  };
  const label = document.createElement('label');
  label.append(args.title, select);
  settings.append(label);
}
window.addEventListener('message', event => {
  const frame = [index, popup].find(frame => frame.contentWindow === event.source);
  if (!frame || !event.data?.isIntendedForRemNoteAPIMain) return;
  const { args, methodName, messageId } = event.data;
  let response;
  switch (methodName) {
    case 'askToActivate':
      send(frame, { eventId: 'onActivate', args: { rootURL: root, widgetInstanceId: frame === index ? 1 : 2,
        inSandbox: true, styleSheetHREFs: [], widgetOptions: frame === index ? {} : registeredPopup.options } });
      send(frame, { eventId: 'setDarkMode', args: { darkMode: theme.value === 'dark' } });
      break;
    case 'activateCompleted': break;
    case 'settings.registerDropdownSetting': dropdown(args); break;
    case 'settings.getSetting': response = values.get(args.settingId); break;
    case 'registerCSS': {
      const sheet = sheets.get(args.id) ?? document.createElement('style');
      sheet.textContent = args.css;
      if (!sheet.isConnected) document.head.append(sheet);
      sheets.set(args.id, sheet);
      status.value = `${sheet.sheet.cssRules.length} rules · ${sheets.size} CSS contribution`;
      onApplied?.();
      break;
    }
    case 'registerWidget': registeredPopup = args; break;
    case 'registerCommand':
      command = args.id;
      preview.disabled = toggle.disabled = run.disabled = false;
      break;
    case 'widget.openPopup':
      if (args.widgetFileName !== registeredPopup.fileName) throw Error('Unknown popup');
      dialog.showModal();
      load(popup, args.widgetFileName);
      break;
    case 'widget.closePopup': dialog.close(); break;
    case 'widgetEvents.updateWidgetContainerDimension': popup.height = args.height; break;
    case 'events.addListener': case 'events.removeListener': break;
    default: status.value = `Unexpected SDK call: ${methodName}`; throw Error(status.value);
  }
  send(frame, { messageId, response });
});
dialog.onclose = () => { popup.removeAttribute('src'); preview.focus(); };
preview.onclick = () => send(index, { callbackId: command, args: {} });
function disable() {
  for (const sheet of sheets.values()) sheet.remove();
  sheets.clear();
  send(index, { eventId: 'onDeactivate', args: {} });
  index.removeAttribute('src');
  settings.replaceChildren();
  status.value = 'Disabled · 0 contributions';
  preview.disabled = run.disabled = true;
  toggle.textContent = 'Enable';
}
toggle.onclick = () => {
  if (index.hasAttribute('src')) return disable();
  toggle.textContent = 'Disable';
  toggle.disabled = true;
  load(index, 'index');
};

function snapshot() {
  const styles = nodes => Array.from(document.querySelectorAll(nodes), node => {
    const style = getComputedStyle(node);
    return [style.color, style.backgroundColor, style.fontWeight, style.fontStyle, style.textDecorationLine].join('/');
  });
  return {
    unchanged: styles('article, h1, a, article [style], .pdf-theme-dark span, .handwriting span, div[hidden] > span'),
    marks: styles('#swatches span'),
    icon: styles('[data-icon]')[0],
    bold: styles('strong em')[0],
    ink: styles('a span')[0],
    combined: styles('.text-color--purple.highlight-color--yellow')[0],
  };
}
function check(ok, reason) { if (!ok) throw Error(reason); }
function applied() {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('No CSS update')), 3500);
    onApplied = () => { clearTimeout(timer); onApplied = undefined; resolve(); };
  });
}
async function setPreset(mode, value) {
  const select = $(`#palette-${mode}`);
  if (select.value === value) return;
  const updated = applied();
  select.value = value;
  select.onchange();
  await updated;
  check(sheets.size === 1, 'Stacked styles');
}
run.onclick = async () => {
  const note = $('article').innerHTML;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  try {
    const modes = ['light', 'dark'];
    const before = {};
    for (const mode of modes) await setPreset(mode, 'default');
    for (const mode of modes) {
      theme.value = mode; changeMode(); before[mode] = snapshot();
    }
    for (const choice of ['soft', 'contrast', 'soft']) {
      for (const mode of modes) {
        await setPreset(mode, choice);
        theme.value = mode; changeMode();
        const old = before[mode], now = snapshot();
        check(same(old.unchanged, now.unchanged), 'Unstyled, link, custom or out-of-scope content changed');
        check(now.marks.every((mark, i) => mark !== old.marks[i]), 'Missed mark');
        check(new Set(now.marks).size === 18, 'Indistinguishable swatches');
        check(now.ink !== old.ink && now.icon !== old.icon && now.bold === old.bold, 'Nested formatting or icon mismatch');
        const [color, fill] = now.combined.split('/');
        check(color === now.marks[11].split('/')[0] && fill === now.marks[4].split('/')[1], 'Mixed colors');
      }
    }
    const active = snapshot();
    disable();
    check(same(before.dark, snapshot()) && !sheets.size, 'Disable did not restore theme');
    const restored = applied();
    toggle.click(); await restored;
    check(same(active, snapshot()), 'Reactivation failed');
    for (const mode of modes) {
      await setPreset(mode, 'default');
      theme.value = mode; changeMode();
      check(same(before[mode], snapshot()), 'Default did not restore theme');
    }
    check([...sheets.values()][0].sheet.cssRules.length === 0, 'Rules left behind');
    check($('article').innerHTML === note, 'Note markup changed');
    status.value = 'Passed · 6 mode/preset checks, disable, reactivate, both defaults · 0 rules';
  } catch (error) { status.value = `Failed: ${error.message}`; throw error; }
};
load(index, 'index');
