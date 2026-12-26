import { AppEvents, declareIndexPlugin, WidgetLocation } from '@remnote/plugin-sdk';
import { createController } from '../controller.ts';

let stop: (() => void) | undefined;

declareIndexPlugin(async plugin => {
  const controller = createController(plugin, AppEvents.SettingChanged);
  stop = controller.stop;
  await controller.start();
  if (controller.stopped) return;
  await plugin.app.registerWidget('preview', WidgetLocation.Popup, {
    dimensions: { width: '100%', height: 'auto' },
  });
  if (controller.stopped) return;
  await plugin.app.registerCommand({
    id: 'preview-palettes',
    name: 'Preview Accessible Highlights and Font Palettes',
    action: () => plugin.widget.openPopup('preview'),
  });
}, async () => {
  stop?.();
  stop = undefined;
});
