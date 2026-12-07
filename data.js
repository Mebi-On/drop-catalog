/* =========================================================================
   CATALOG DATA — the only file you need to edit.
   -------------------------------------------------------------------------
   IMAGES
   - Set `image` / `headshot` to a path (e.g. "images/pieces/cap-black.jpg").
     Leave it null (or point at a missing file) and a placeholder is drawn.
   - Final fit photos are NOT listed here. They are looked up by file name:

        fits/{model}_{hat}_{top}_{bottom}_{shoes}.jpg

     using each item's `id`, and "none" for a skipped hat or shoes.
     e.g.  fits/ada_none_tee-white_cargo-olive_runner-black.jpg
     Presets use the same pattern from their pieces, unless you give the
     preset its own `image`.

   LINKS
   - `url`: where the piece is sold. null shows "Coming soon".

   IDs
   - Lowercase, no spaces or underscores (use dashes). They become file names.
   ========================================================================= */

window.CATALOG = {
  dropName: "XXX-XXX",
  subtitle: "catalog",

  fitsFolder: "fits/",
  fitExtension: "jpg",

  models: [
    { id: "ada",   name: "ADA",   headshot: null },
    { id: "kobi",  name: "KOBI",  headshot: null },
    { id: "zuri",  name: "ZURI",  headshot: null },
    { id: "tayo",  name: "TAYO",  headshot: null },
  ],

  // Shared pool — every model picks from the same pieces.
  pieces: {
    hat: [
      { id: "cap-black",    name: "Logo Cap — Black",   image: null, url: null },
      { id: "cap-cream",    name: "Logo Cap — Cream",   image: null, url: null },
      { id: "beanie-grey",  name: "Rib Beanie — Grey",  image: null, url: null },
      { id: "bucket-olive", name: "Bucket Hat — Olive", image: null, url: null },
      { id: "durag-red",    name: "Silk Durag — Red",   image: null, url: null },
    ],
    top: [
      { id: "tee-white",    name: "Box Tee — White",    image: null, url: null },
      { id: "tee-black",    name: "Box Tee — Black",    image: null, url: null },
      { id: "hoodie-grey",  name: "Heavy Hoodie — Grey",image: null, url: null },
      { id: "jersey-blue",  name: "Mesh Jersey — Blue", image: null, url: null },
      { id: "jacket-tan",   name: "Work Jacket — Tan",  image: null, url: null },
    ],
    bottom: [
      { id: "cargo-olive",  name: "Cargo Pant — Olive", image: null, url: null },
      { id: "denim-wash",   name: "Wide Denim — Wash",  image: null, url: null },
      { id: "short-black",  name: "Nylon Short — Black",image: null, url: null },
      { id: "jogger-grey",  name: "Jogger — Grey",      image: null, url: null },
      { id: "trouser-cream",name: "Pleat Trouser — Cream", image: null, url: null },
    ],
    shoes: [
      { id: "runner-black", name: "Runner — Black",     image: null, url: null },
      { id: "runner-white", name: "Runner — White",     image: null, url: null },
      { id: "boot-brown",   name: "Work Boot — Brown",  image: null, url: null },
      { id: "slide-grey",   name: "Slide — Grey",       image: null, url: null },
      { id: "court-cream",  name: "Court Low — Cream",  image: null, url: null },
    ],
  },

  // Presets per model (keyed by model id). Use piece ids, or "none" for hat/shoes.
  presets: {
    ada: [
      { id: "night-run",  name: "Night Run",  hat: "cap-black",    top: "tee-black",   bottom: "short-black",  shoes: "runner-black", image: null },
      { id: "soft-days",  name: "Soft Days",  hat: "none",         top: "hoodie-grey", bottom: "jogger-grey",  shoes: "slide-grey",   image: null },
      { id: "studio",     name: "Studio",     hat: "beanie-grey",  top: "jacket-tan",  bottom: "trouser-cream",shoes: "court-cream",  image: null },
    ],
    kobi: [
      { id: "field",      name: "Field",      hat: "bucket-olive", top: "jacket-tan",  bottom: "cargo-olive",  shoes: "boot-brown",   image: null },
      { id: "matchday",   name: "Matchday",   hat: "none",         top: "jersey-blue", bottom: "denim-wash",   shoes: "runner-white", image: null },
      { id: "all-black",  name: "All Black",  hat: "cap-black",    top: "tee-black",   bottom: "cargo-olive",  shoes: "runner-black", image: null },
    ],
    zuri: [
      { id: "red-line",   name: "Red Line",   hat: "durag-red",    top: "tee-white",   bottom: "denim-wash",   shoes: "court-cream",  image: null },
      { id: "cream",      name: "Cream",      hat: "cap-cream",    top: "tee-white",   bottom: "trouser-cream",shoes: "court-cream",  image: null },
      { id: "cold-front", name: "Cold Front", hat: "beanie-grey",  top: "hoodie-grey", bottom: "cargo-olive",  shoes: "boot-brown",   image: null },
    ],
    tayo: [
      { id: "weekend",    name: "Weekend",    hat: "none",         top: "jersey-blue", bottom: "short-black",  shoes: "slide-grey",   image: null },
      { id: "utility",    name: "Utility",    hat: "bucket-olive", top: "tee-black",   bottom: "cargo-olive",  shoes: "runner-black", image: null },
      { id: "clean",      name: "Clean",      hat: "cap-cream",    top: "jacket-tan",  bottom: "jogger-grey",  shoes: "runner-white", image: null },
    ],
  },
};
