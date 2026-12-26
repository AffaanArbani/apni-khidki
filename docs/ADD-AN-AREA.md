# Adding another area of Mumbai

Each area has its own folder, so Byculla's data stays separate from Worli's or Parel's.

**What's ready:** the folder layout, the settings in `js/config.js`, and the map maths, which works from each area's centre.

**What isn't built yet:** the site shows one area at a time, and there's no area switcher. Some words in `index.html` are about Byculla, including the home page, price dates and history. Rani Baug and the sea labels in `js/scene.js` are also fixed.

## Steps

1. Copy `areas/byculla` to, say, `areas/worli`.
2. Add it in `js/config.js` with the centre of its map:

```js
worli: { name: 'Worli', dir: 'areas/worli', lat: 19.0, lng: 72.815 },
```

3. Collect the projects, towers, prices and sources, and replace the data in `data.js`. This is most of the work.
4. Make a new `city.js` from OpenStreetMap: building outlines plus a street map picture, in metres east and south of the centre.
5. Replace the pictures, and credit them in `CREDITS.md`.
6. Point `AREA` in `js/config.js` and the `data.js` line in `index.html` at the new area, then run `node scripts/check.mjs`.

When the second area is ready, the next job is a switcher in the menu that loads the chosen area's `data.js`, with the fixed Byculla wording moved into each area's folder.
