import type { RNPlugin } from '@remnote/plugin-sdk';
import { labels, modes, stylesheet } from './palettes.ts';

const ids = { light: 'palette-light', dark: 'palette-dark' };
const options = Object.entries(labels).map(([value, label]) => ({ key: value, value, label }));

export function createController(plugin: RNPlugin, changedEvent: string) {
  let stopped = false;
  let busy = false;
  let dirty = false;
  let applied: string | undefined;

  async function refresh() {
    if (stopped) return;
    dirty = true;
    if (busy) return;
    busy = true;
    try {
      while (dirty && !stopped) {
        dirty = false;
        const [light, dark] = await Promise.all(modes.map(mode => plugin.settings.getSetting(ids[mode])));
        if (dirty || stopped) continue;
        const css = stylesheet({ light, dark });
        if (css !== applied) {
          await plugin.app.registerCSS('inline-palettes', css);
          applied = css;
        }
      }
    } catch {
      if (!stopped) await plugin.app.toast('Could not refresh palettes. Reopen plugin settings and try again.');
    } finally {
      busy = false;
    }
  }

  return {
    async start() {
      await Promise.all(modes.map(mode => plugin.settings.registerDropdownSetting({
        id: ids[mode],
        title: mode === 'light' ? 'Light mode' : 'Dark mode',
        description: mode === 'light'
          ? 'Choose colors for inline highlights and text. Default uses your theme.'
          : 'Default uses your theme. To customize individual highlights, try the Build A Theme Plugin.',
        defaultValue: 'default', options,
      })));
      if (stopped) return;
      for (const mode of modes) plugin.event.addListener(changedEvent, ids[mode], refresh);
      await refresh();
    },
    stop() {
      stopped = true;
      for (const mode of modes) plugin.event.removeListener(changedEvent, ids[mode], refresh);
      // The host drops all contributions on disable. Do not re-register during teardown.
    },
    get stopped() { return stopped; },
  };
}
