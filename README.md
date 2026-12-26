<img src="brand/favicon.svg" width="72" alt="">

# Apni Khidki

**Pehle view, phir flat.** See the view before you buy.

A property website for Mumbai that lets you look out of a tower's window before you buy the flat, or even before the tower is built. It starts with **Byculla**: 27 projects and 42 towers.

![Home page](docs/screens/home.jpg)

## What it does

| Page | What you can do |
|---|---|
| **Projects** | Search and filter 27 projects. Each opens on its own page with homes, prices, facilities, location, sales figures and an EMI calculator |
| **Compare** | Put up to four projects side by side |
| **360° view** | Pick a tower and a floor, then look around. Click any tower to select it |
| **Street view** | Open Google Street View on the road outside 26 of the projects |
| **Time machine** | Drag from 1854 to 2030 and watch the skyline rise |
| **Prices** | Check a quote against local asking prices, and see rents and nearby areas |

![360° view](docs/screens/view.jpg)

## Run it on your computer

There's nothing to install or build. Download the folder and open `index.html` in a browser, or run a small local server:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Put it online for free

Follow [docs/DEPLOY.md](docs/DEPLOY.md). It uses Cloudflare Pages.

## What's in the folder

```
index.html              All the pages
404.html                "Page not found" page
_headers                Security and caching rules for Cloudflare Pages
robots.txt              Lets search engines in
css/style.css           The look
js/
  config.js             Name, motto and areas. Start here
  app.js                Pages, filters, compare, prices, calculators
  scene.js              The 3D scene
  vendor/three.min.js   Three.js r128, the 3D library
areas/byculla/
  data.js               Every project, tower, price, source and photo credit
  city.js               Building outlines and street map
  images/               projects = photos, models = our 3D pictures, places = the rest
brand/                  Logo, app icon and sharing image
docs/                   Guides
scripts/check.mjs       Finds missing files and data mistakes
.github/workflows/      Runs that check on every push
```

It's plain HTML, CSS and JavaScript, with no framework, no server, no API keys and no paid services.

## Change things

- **A price, date or facility:** edit `areas/byculla/data.js`. See [docs/DATA.md](docs/DATA.md).
- **The name or motto:** edit `js/config.js`, then the title in `index.html`, `404.html` and this file.
- **Add another area of Mumbai:** see [docs/ADD-AN-AREA.md](docs/ADD-AN-AREA.md).

After any change, run `node scripts/check.mjs` (needs Node 18 or newer).

## Good to know

- Prices are advertised prices, checked on 26 December 2026. They go out of date, so recheck them.
- MahaRERA records were read for 14 projects. The other nearby ones rely on property sites, and their pages say so.
- The 3D view is a model, not a promise. Smaller buildings have real outlines but are all drawn 14 m tall.
- A court case or complaint isn't proof of wrongdoing.
- Apni Khidki is independent. It isn't linked to any builder, broker or MahaRERA, and it isn't property, legal or financial advice.

## Licence and credits

Photos, maps and libraries have their own licences, listed in [CREDITS.md](CREDITS.md). No licence has been chosen for the site's own code and text, so all rights are reserved for now. See [LICENSE.md](LICENSE.md).
