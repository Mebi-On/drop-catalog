# XXX-XXX Catalog

Open `index.html` in a browser. Everything you edit is in **data.js**.

## Adding photos
- **Model headshots:** put them in `images/models/` and set `headshot` in data.js.
- **Pieces:** put them in `images/pieces/` and set `image` in data.js.
- **Final fits:** drop them in `fits/`. You don't list them anywhere; the site finds them by name:

      fits/{model}_{hat}_{top}_{bottom}_{shoes}.jpg

  Use the `id`s from data.js, and `none` for a skipped hat or shoes.
  Example: `fits/ada_none_tee-white_cargo-olive_runner-black.jpg`
  Each placeholder fit card shows the exact file name it's looking for, at the bottom.
- Presets use the same naming, or give a preset its own `image`.

## Links
Set `url` on a piece to show BUY →. Leave it `null` to show "Coming soon".

## Controls
Desktop: arrow keys, Enter to confirm, Esc to go back. Phone/touch: tap, swipe the piece rows.

## Note
Download saves a PNG when the site is hosted. If you open it straight from your file system,
the browser may save the original photo file instead. Both work.
# drop-catalog
