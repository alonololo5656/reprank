# Design: anatomy wall chart

The app is a plate from the muscular-system poster on a gym wall. Light ground (used under gym lights and on the floor at home).

## Palette (style.css `:root`)
- Paper `#eceee9`, paper-2 `#e0e3dd` (figure silhouette, hover), unprinted muscle `#cdd1ca`
- Ink `#1c1e21`, ink-2 `#4b5056` (secondary text), hairline `#b9beb7`
- Rank inks (core.js `TIERS`), an ordered scale in OKLCH, metals then gems: ברזל `#5e646a`, ברונזה `#b76935`, כסף `#b1bcc5`, זהב `#ecb936`, פלטינה `#5eb6b0`, יהלום `#3689dd`, אליט `#7f43c1`, אגדה `#d4212d`. Each has hi/lo stops for a lit-from-above sheen on muscles, tags and swatches. Unranked muscles are hatched.
- Silver, gold and platinum tags take ink text; the rest take white. Tier names on paper are ink with a colour swatch, never coloured text.

## Type
Rubik variable, one body size (16px); hierarchy by weight. Tabular numerals everywhere. The overall score numeral's weight follows the score (300→900).

## Form
- Square corners, 1.5px ink rules and frames, 1px hairlines between rows.
- Muscles carry their rank sheen, no outlines; the paper between them is the only divider.
- The body map is display only, nothing to tap: a colour legend under the figures, then a muscle list with dot leaders to each rank tag.
- Buttons: ink frame; primary is ink-filled. Chips: hairline frame, ink-filled when on.
- Motion: tabs settle up 6px over 280ms, dialog rises as a bottom sheet; both off under reduced motion.
