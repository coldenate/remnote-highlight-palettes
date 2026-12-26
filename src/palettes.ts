export const modes = ['light', 'dark'] as const;
export type Mode = typeof modes[number];
export const names = ['gray', 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'brown', 'pink'] as const;
export const labels = { default: 'Default', soft: 'Soft', contrast: 'High Contrast' };
export type Preset = keyof typeof labels;
export type Choice = Exclude<Preset, 'default'>;
type Pair = readonly [highlight: string, font: string];
type Palette = Record<typeof names[number], Pair>;

export const palettes: Record<Mode, Record<Choice, Palette>> = {
  light: {
    soft: {
      gray:   ['#e6e8ee', '#484d5d'],
      red:    ['#ffd9dc', '#962537'],
      orange: ['#ffdfc6', '#914006'],
      yellow: ['#fff09a', '#725600'],
      green:  ['#bcefcf', '#126138'],
      blue:   ['#c4e2ff', '#164f9b'],
      purple: ['#e9d9ff', '#673799'],
      brown:  ['#eddccc', '#70432b'],
      pink:   ['#ffd8ef', '#982262'],
    },
    contrast: {
      gray:   ['#cbd0da', '#25283a'],
      red:    ['#ffabb4', '#79001c'],
      orange: ['#ffbf86', '#762b00'],
      yellow: ['#ffe03e', '#5b4000'],
      green:  ['#7be4a0', '#004923'],
      blue:   ['#92c9ff', '#003488'],
      purple: ['#d4b6ff', '#4d1284'],
      brown:  ['#dfbb98', '#562b14'],
      pink:   ['#ffafe1', '#79004c'],
    },
  },
  dark: {
    soft: {
      gray:   ['#404550', '#d4d8e3'],
      red:    ['#622f3b', '#ffb6be'],
      orange: ['#603a23', '#ffc089'],
      yellow: ['#544715', '#ffe475'],
      green:  ['#154e37', '#8ce7ad'],
      blue:   ['#203e69', '#a4caff'],
      purple: ['#483266', '#d7baff'],
      brown:  ['#50392f', '#e7c4a6'],
      pink:   ['#5e2d51', '#ffb4e2'],
    },
    contrast: {
      gray:   ['#484854', '#f4f6ff'],
      red:    ['#841332', '#ffd7db'],
      orange: ['#7b3900', '#ffd199'],
      yellow: ['#655200', '#fff472'],
      green:  ['#00582d', '#a1ffc5'],
      blue:   ['#003f87', '#c1e3ff'],
      purple: ['#57208a', '#ecd4ff'],
      brown:  ['#623a22', '#ffdab7'],
      pink:   ['#801058', '#ffd3ee'],
    },
  },
};

export function preset(value: unknown): Preset {
  return value === 'soft' || value === 'contrast' ? value : 'default';
}

export function stylesheet(settings: Record<Mode, unknown>): string {
  const rules: string[] = [];
  for (const mode of modes) {
    const choice = preset(settings[mode]);
    if (choice === 'default') continue;
    for (const name of names) {
      const [fill, ink] = palettes[mode][choice][name];
      // Shadow only the variable consumed by this mark, not the theme or PDF layer.
      rules.push(
        `body.${mode} .rem-text span.highlight-color--${name}{--highlight-color-${name}:${fill}}`,
        `body.${mode} .rem-text span.text-color--${name},` +
        `body.${mode} .rn-popup__content [data-icon="a-letter"].text-color--${name}{--text-color-${name}:${ink}}`,
      );
    }
  }
  return rules.join('\n');
}
