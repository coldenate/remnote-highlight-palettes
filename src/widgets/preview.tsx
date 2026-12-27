import { renderWidget, usePlugin } from '@remnote/plugin-sdk';
import { useCallback, useEffect, useState } from 'react';
import { labels, names, palettes, type Choice, type Mode } from '../palettes.ts';

function Preview() {
  const plugin = usePlugin();
  const [mode, setMode] = useState<Mode>(() => document.body.classList.contains('dark') ? 'dark' : 'light');
  const [choice, setChoice] = useState<Choice>('soft');
  const colors = palettes[mode][choice];
  const [closeFailed, setCloseFailed] = useState(false);
  const close = useCallback(() => {
    void plugin.widget.closePopup(true).catch(() => setCloseFailed(true));
  }, [plugin]);

  useEffect(() => {
    // Clicking a sample can put focus on the sandbox body, outside the controls.
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        close();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [close]);

  return (
    <main className="palette-preview" onKeyDown={event => {
      if (event.key === 'Tab') {
        const controls = event.currentTarget.querySelectorAll<HTMLElement>('select, button');
        const first = controls[0];
        const last = controls[controls.length - 1];
        if ((event.shiftKey && event.target === first) || (!event.shiftKey && event.target === last)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }
    }}>
      <h1>Accessible Highlights and Font Palettes</h1>
      <p>Preview only. Apply a palette in settings or choose Default to use your theme.
        {' '}For individual highlights, try the <strong>Build A Theme Plugin</strong>.</p>
      <div className="palette-controls">
        <label>Mode
          <select autoFocus value={mode} onChange={e => setMode(e.currentTarget.value === 'dark' ? 'dark' : 'light')}>
            <option value="light">Light</option><option value="dark">Dark</option>
          </select>
        </label>
        <label>Preset
          <select value={choice} onChange={e => setChoice(e.currentTarget.value === 'contrast' ? 'contrast' : 'soft')}>
            <option value="soft">Soft</option><option value="contrast">High Contrast</option>
          </select>
        </label>
      </div>
      <div className={`palette-sheet palette-${mode}`}>
        <table aria-label={`${mode} mode, ${labels[choice]}`}>
          <thead><tr><th scope="col">Highlight</th><th scope="col">Font</th></tr></thead>
          <tbody>{names.map(name => {
            const [backgroundColor, color] = colors[name];
            const label = name[0].toUpperCase() + name.slice(1);
            return <tr key={name}>
              <td><span style={{ backgroundColor }}>{label}</span></td>
              <td style={{ color }}>{label}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>
      {closeFailed && <p role="alert">Could not close the preview. Try Close again.</p>}
      <button type="button" onClick={close}>Close</button>
    </main>
  );
}

renderWidget(Preview);
