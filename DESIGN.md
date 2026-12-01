# Design: anatomy wall chart

The app is a plate from the muscular-system poster on a gym wall. Light ground (used under gym lights and on the floor at home).

## Palette (style.css `:root`)
- Paper `#eceee9`, paper-2 `#e0e3dd` (figure silhouette, hover), unprinted muscle `#cdd1ca`
- Ink `#1c1e21`, ink-2 `#4b5056` (secondary text), hairline `#b9beb7`
- Rank inks (core.js `TIERS`): ברזל `#6c7177`, ברונזה `#a5562b`, כסף `#97a1aa`, זהב `#c99a1e`, פלטינה `#277a73`, יהלום `#2f6db0`, אליט `#7a3e9e`, אגדה `#b3202a` (chart red, reserved for the top tier, also the focus ring and caret)
- Silver and gold tags take ink text; the rest take white. Tier names on paper are ink with a colour swatch, never coloured text.

## Type
Rubik variable, one body size (16px); hierarchy by weight. Tabular numerals everywhere. The overall score numeral's weight follows the score (300→900).

## Form
- Square corners, 1.5px ink rules and frames, 1px hairlines between rows.
- Muscles are flat fills, no outlines or gradients; the paper between them is the only divider. Focused muscle gets an ink stroke, others fade.
- Numbered circle markers on the figures match the key below; key rows use dot leaders to their rank tag.
- Buttons: ink frame; primary is ink-filled. Chips: hairline frame, ink-filled when on.
- Motion: tabs settle up 6px over 280ms, dialog rises as a bottom sheet; both off under reduced motion.
