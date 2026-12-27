import { AppEvents, declareIndexPlugin, WidgetLocation } from '@remnote/plugin-sdk';
import { createController, notify } from '../controller.ts';

let stop: (() => void) | undefined;

declareIndexPlugin(async plugin => {
  if (stop) return;
  const controller = createController(plugin, AppEvents.SettingChanged);
  stop = controller.stop;
  try {
    await controller.start();
    if (controller.stopped) return;
    await plugin.app.registerWidget('preview', WidgetLocation.Popup, {
      dimensions: { width: '100%', height: 'auto' },
    });
    if (controller.stopped) return;
    await plugin.app.registerCommand({
      id: 'preview-palettes',
      name: 'Preview Accessible Highlights and Font Palettes',
      action: async () => {
        if (controller.stopped) return;
        try {
          await plugin.widget.openPopup('preview');
        } catch {
          if (!controller.stopped) notify(plugin, 'Could not open the palette preview. Try the command again.');
        }
      },
    });
  } catch {
    if (!controller.stopped) notify(plugin, 'Some palette controls failed to load. Disable and re-enable the plugin to retry.');
  }
}, async () => {
  stop?.();
  stop = undefined;
});
