![White highlighter and swatch on a pastel background](public/logo.svg)

# Accessible Highlights and Font Palettes

Make RemNote’s built-in inline highlights and text colors easier to tell apart without switching themes or editing notes. Choose a palette for light mode and a different one for dark mode. Existing inline highlights pick up the new colors, too.

![Light Soft and Dark High Contrast examples: blue for mussels and depth, green for sea lettuce and growth, yellow for algae and sunlight.](public/palettes.svg)

*Illustration using the actual palette colors, not a screenshot. The same words appear on both sides.*

## Try it on a note

1. In a sentence, select just the word **Mussels**. Use the inline **Highlight** menu to color it blue. Repeat with **Sea lettuce** in green and **Algae** in yellow. Give **Depth**, **Growth** and **Sunlight** the matching text colors.
2. Run **Preview Accessible Highlights and Font Palettes** from the command menu. Compare **Mode** and **Preset** with Tab and the arrow keys. Press Escape or choose **Close**. The preview changes only the sample.
3. Open **Settings → Plugin Settings → Accessible Highlights and Font Palettes**. Set **Light mode** to **Soft** and **Dark mode** to **High Contrast**. Switch RemNote’s appearance and compare the same note with the illustration.

| Setting | Effect in the selected mode |
| --- | --- |
| **Default** | Keep your theme’s own colors. This is the starting choice for both modes. |
| **Soft** | Use muted highlights and distinct text colors. |
| **High Contrast** | Use stronger fills and darker or lighter text, depending on the mode. |

Want to customize **individual highlights** instead of choosing a whole palette? Try the [Build A Theme Plugin](https://github.com/coldenate/build-a-theme).

## Install locally

Use a desktop or web version of RemNote that supports local plugins. Mobile is not enabled. You need either an installation ZIP or a local build; no marketplace listing is required.

1. Extract the installation ZIP. Serve the folder containing `manifest.json` on a loopback HTTP server with cross-origin requests enabled. If building from source, the preview server below already does this.
2. In **Settings → Plugins → Build**, open the local development dialog. Enter the folder URL with a trailing slash, such as `http://127.0.0.1:4313/dist/` for the preview server. Choose **Develop** and review the permission request.
3. Keep the server running while using the local plugin.

### Build from source

Use Node.js 22.15 or newer and npm. From the extracted source root:

```sh
npm ci
npm run build
npm run preview
```

The build produces `PluginZip.zip` and `dist/`. The preview server’s root at `http://127.0.0.1:4313/` is a synthetic note for testing, **not** the installation URL. Set `PORT` to use another free port.

## Color scope and troubleshooting

- **The picker looks unchanged.** Native highlight buttons keep their own fills. Check the text in the note or open the labeled preview. Some editors offer fewer than the nine sample colors.
- **The note looks unchanged.** Check the active mode’s setting and try a built-in inline color. Coloring an entire bullet from the command menu leaves that highlight under your theme’s control. Custom colors, ordinary links, PDFs and handwriting aren’t targeted. Another theme or custom CSS can override these styles.
- **The samples all look alike.** Forced colors in your operating system or browser can replace the preview colors. The swatch names remain visible.
- **The preview looks different from my theme.** It uses white with `#292936` text and `#232329` with white text. The 4.5:1 contrast target covers the supplied presets on those surfaces, not every theme, custom combination, selection or Default color. Keep meaningful labels alongside colors.
- **Local loading fails.** Check that the server is running, that the folder URL ends in `/`, and that appending `manifest.json` opens the manifest, not the example note. Verify that the server allows cross-origin requests.

To restore your theme, set **both modes to Default**. To remove the plugin, disable or uninstall it in RemNote’s plugin settings, then stop the local server. No note cleanup is needed.

## Privacy and permissions

The plugin runs in a sandbox. It requests **FocusedSubtree / Read** for the SDK calls that register settings, listen for changes, display the preview and apply styles. RemNote manages the settings. The plugin does not read or write notes or cards, use native execution or send data to external services.

## Developer checks

Run `npm run typecheck`, `npm test` and `npm run validate`. After building, open the synthetic note and select **Run checks** to compare both modes, mixed formatting, reset and reactivation. This fixture does not verify installation in RemNote.

The styles rely on `body.light` and `body.dark`, built-in `.highlight-color--NAME` and `.text-color--NAME` spans inside `.rem-text`, and matching text-color icons inside `.rn-popup__content`. A RemNote markup change can affect those selectors.

## License

Copyright © 2026 coldenate. This plugin is available under the [MIT License](LICENSE.txt). Bundled dependencies retain their own licenses. See the [third-party notices](THIRD-PARTY.txt).
