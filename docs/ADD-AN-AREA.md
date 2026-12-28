# Adding another area of Mumbai

Each area has its own data, and the site loads only the one somebody picks. Links look like `#girgaon-projects`.

1. Make a folder in `areas`, with a `data.js` and a `city.js`. Neighbouring areas can share a folder, the way Girgaon and Grant Road do.
2. Add the area to `AREAS` in `js/config.js`: name, folder, data files, centre of the map, first tower, featured projects, project count and card picture. The menu, home page cards and search box pick it up from there.
3. In the data file, define `S` (sources), `P` (projects), `T` (towers), `NEAR`, `PRICE`, `STREET`, `SMAP`, `PHOTO`, `OLD`, `PAGEOF`, `SCENE` (sea, park and place names) and `TEXT` (words for that area only). Copying `areas/agripada` is the easiest start.
4. `city.js` holds building outlines and a street map picture from OpenStreetMap, in metres east and south of the centre.
5. Put a `street.jpg` in `images/places`, and one picture per project in `images/models`. Set `np: 1` on a project that has none.
6. Run `node scripts/check.mjs`.

Only add real projects with a source. If something can't be found, leave it out and the page says "not found".
