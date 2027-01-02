# Apni Khidki

**Pehle view, phir flat.**

![Looking west from floor 36 of Piramal Aranya](docs/screens/window.jpg)

A property website for South Mumbai, area by area: Byculla, Girgaon, Grant Road, Agripada, Mazgaon and Dongri so far. You pick a tower and a floor and see what's outside the window, including towers that haven't been built yet.

I started with Byculla because it's full of new launches right now, and they're going up close to each other. The brochure shows you the pool. It doesn't tell you that another 60 floors are coming up in front of your balcony in 2029. That's the part I wanted to be able to check.

There are 250 projects so far, both upcoming and already built: 28 in and around Byculla, 39 in Girgaon, 29 in Grant Road, 51 in Agripada, 68 in Mazgaon and 35 in Dongri. Towers stand in 3D on the real street map. Each area loads only its own data, so adding more doesn't slow the others down.

Built using [Claude](https://claude.ai).

## What's in it

**360° view.** Stand at any floor and look around, or fly around the tower from outside. Move the year from 2026 to 2030 and the upcoming towers appear. Clicking a tower selects it. Press Sun to move through the day, and Find sun to look up at it: the sun and shadows follow the real position for the area, and it tells you when that side gets sunlight and whether a tower blocks the sunset.

![Flying around Piramal Aranya](docs/screens/view.jpg)

**Project pages.** Prices, carpet areas, facilities, possession date (and whether it has slipped), how many flats are actually sold, court cases the builder has disclosed, and an EMI calculator.

![Piramal Aranya](docs/screens/project.jpg)

**Compare.** Up to four projects next to each other.

![Compare page](docs/screens/compare.jpg)

**Street view.** Opens Google Street View on the road outside the building. Linking to the tower's own location kept opening black screens and, once, somebody's bathroom, so each spot is set by hand.

**Time machine.** A slider from 1854 to 2030. Almost nothing tall happens until 2010, and then all of it does.

![Time machine at 2026](docs/screens/time.jpg)

**Prices.** Asking rates and rents for each area. Type in a quote you've been given and it tells you if it's high for the area.

It works on phones, and there's a dark mode that follows your device.

<details>
<summary>Byculla’s projects</summary>

Starting prices are what was advertised on 26 December 2026.

This table is Byculla's. The other lists are on the site, and in the `areas` folder. I haven't read the full MahaRERA records for those areas yet, so their pages don't show court cases, complaints or sales figures.

| Project | Builder | Sold as | Homes | From | Status |
|---|---|---|---|---:|---|
| Seventh Avenue | Rubberwala Group and AVA Group | Byculla | 1, 2 BHK | ₹1.41 Cr | Under construction |
| Piramal Aranya | Piramal Realty | Byculla | 2, 3, 4, 5 BHK | ₹2.99 Cr | Two towers delivered, two under way |
| Monte South | Adani Realty and Marathon Group | Byculla | 2, 3 BHK | ₹3.25 Cr | Part ready, part under construction |
| Ruparel Vivanza | Ruparel Realty | Byculla | 1, 2, 3 BHK | ₹1.46 Cr | Under construction |
| The Aga Hall Estate | The Aga Hall Estate | Byculla | 2, 3 BHK | ₹3.63 Cr | Under construction |
| KSA Square | Faber Constructions | Byculla | 1, 2 BHK | ₹1.55 Cr | Completed |
| The Baya Victoria | The Baya Company | Byculla | 1, 2 BHK | ₹1.68 Cr | Sales on hold |
| Vida Crest | Vida Realty | Byculla | 1, 2 BHK | ₹1.75 Cr | Early construction |
| Ufasa Fortune Star | Ufasa Realtors | Byculla | 1, 2 BHK | ₹1.60 Cr | Under construction |
| AR Al Madina CHS | AR Group Realty | Byculla | 1, 2 BHK | ₹1.77 Cr | Early construction |
| KGN Residency | KGN Developers | Byculla | 1, 2 BHK | ₹1.27 Cr | Under construction |
| Sayed Residency | Sayed Sahab & Sons Realty | Byculla | 2 BHK | ₹1.80 Cr | Under construction |
| Salsette 27 | Peninsula Land | Byculla | 2, 3 BHK | ₹5.39 Cr | Completed |
| Prestige Jasdan Classic | Prestige Group | Mahalaxmi | 2, 3, 4 BHK | ₹5.39 Cr | Completed |
| Lodha Bellevue | Lodha Group | Mahalaxmi | 3, 4, 5 BHK | ₹5.04 Cr | Under construction |
| Planet Godrej | Godrej Properties | Mahalaxmi | 2, 3, 4, 5 BHK | ₹7.80 Cr | Ready, resale only |
| Raheja Vivarea | K Raheja Corp | Mahalaxmi | 3, 4 BHK | ₹13.50 Cr | Ready, resale only |
| Belvedere Court | Mahindra Lifespaces | Mahalaxmi | 3, 4 BHK | ₹7.00 Cr | Ready, resale only |
| Piramal Mahalaxmi | Piramal Realty | Mahalaxmi | 2, 3, 4 BHK | ₹5.52 Cr | Part ready |
| Continental Heights | Continental Group and Sarah Housing | Byculla | 1, 2, 3 BHK | ₹1.86 Cr | Not marked complete on MahaRERA |
| Eiffel Tower | Neumec Group | Mazgaon | 1, 2, 3 BHK | ₹2.73 Cr | Sold out, resale only |
| Orchid Enclave | DB Realty | Mumbai Central | 2, 3 BHK | ₹3.75 Cr | Ready, resale only |
| Lokhandwala Minerva | Lokhandwala Infrastructure | Mahalaxmi | 3, 4, 5 BHK | ₹12.47 Cr | Ready to move in |
| Lodha Bellissimo | Lodha Group | Mahalaxmi | 3, 4 BHK | ₹6.00 Cr | Ready, resale only |
| Nathani Heights | Nathani Supariwala Realty | Mumbai Central | 3, 4 BHK | ₹6.50 Cr | Ready to move in |
| Bhoomi Simana | Bhoomi Group | Lalbaug | 2, 3, 4, 5 BHK | ₹4.80 Cr | Part ready |
| Magnum Tower | Magnum Developers | Lalbaug | 2, 3, 4, 5 BHK | ₹5.31 Cr | Ready, resale only |

</details>

### Inside a building

`inside/seventh-avenue/` is a 3D walk-through of Seventh Avenue's typical floor. Its button shows on the project page because of the `INSIDE` list at the end of `js/config.js`. To take it off the site, delete that line and the folder.

## Running it

Download it and open `index.html`. That's it, there's no build step and nothing to install.

If you'd rather use a local server:

```bash
python -m http.server 8000
```

To host it, I'm using Cloudflare Pages on the free plan. Build command `exit 0`, output directory left empty. The full steps are in [docs/DEPLOY.md](docs/DEPLOY.md).

## The code

Plain HTML, CSS and JavaScript, plus Three.js for the 3D. No API keys and no backend.

```
index.html              every page is in here
js/app.js               page switching, filters, compare, calculators
js/scene.js             the 3D city
js/config.js            site name, motto, area
areas/byculla/              projects, towers, prices, sources and the map for Byculla
areas/girgaon-grantroad/    the same for Girgaon and Grant Road, each with its own map
areas/agripada/             the same for Agripada
areas/mazgaon/              the same for Mazgaon
areas/dongri/               the same for Dongri
js/prices.js                area prices and rents, worked out the same way everywhere
js/common.js                icons and licences used by every area
css/style.css
scripts/check.mjs       checks the data for mistakes
```

Most edits happen in `data.js`. It's one big file, and [docs/DATA.md](docs/DATA.md) explains the fields. After changing it, run this:

```bash
node scripts/check.mjs
```

It catches missing files, duplicate ids and sources that don't exist. GitHub runs it on every push as well.

Each page has its own link: `#seventh` opens a project, `#compare-seventh-aranya` opens a comparison, `#view-aranya` opens the 3D view from that tower.

Adding another area means a new folder in `areas` and one line in `js/config.js`. Notes are in [docs/ADD-AN-AREA.md](docs/ADD-AN-AREA.md).

## Where the data comes from

- Registration numbers, sales, dates and court cases are from [MahaRERA](https://maharera.maharashtra.gov.in/). 14 projects have been checked there so far. The other nearby ones use property sites, and their pages say so.
- Prices and facilities are from builder and property sites, linked on each page.
- Heights of existing towers are from [Wikipedia](https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Mumbai). New ones are estimated at 3.2 m a floor.
- Streets and building shapes are from [OpenStreetMap](https://www.openstreetmap.org/copyright).
- Photos are free-licence ones from Wikimedia Commons. If there wasn't one, the site shows its own 3D picture.

The "horizon hidden" figure in the 3D view looks at a 70° slice in front of you and counts how much of it is blocked by mapped towers within 1.5 km that are taller than your floor.

The cost calculator adds stamp duty, GST and registration. It leaves out parking, floor rise, maintenance and legal fees.

## What's wrong with it

- Small and mid-rise buildings are all drawn 14 m tall, so real views will be more blocked than they look here.
- Prices don't update by themselves. They were last checked on 26 December 2026.
- Vivanza and Vida Crest are placed by street name, so they could be off by a plot or two. Fortune Star has no location at all, so it isn't in the 3D view.
- Google sees the whole site as one page, so individual projects won't show up in search.

## Next

- Schools, hospitals and markets near each project
- WhatsApp sharing
- MahaRERA records for the remaining projects
- Proper URLs for each project
- A second area

## Licence

The code isn't open source for now, see [LICENSE.md](LICENSE.md). Photos, map data and libraries have their own licences, listed in [CREDITS.md](CREDITS.md).

This is an independent project with no link to any builder, broker or MahaRERA. Check the official record and talk to a lawyer before you pay anyone.
