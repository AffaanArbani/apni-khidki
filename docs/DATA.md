# Editing the data

Everything about Byculla is in `areas/byculla/data.js`. Girgaon and Grant Road are in `areas/girgaon-grantroad`, and Agripada, Mazgaon and Dongri each have a folder, in the same format. Area prices and rents are in `js/prices.js`. Prices are in crore rupees and sizes are carpet area in square feet.

## A project (list `P`)

| Key | Meaning |
|---|---|
| `id` | Short id used in links, such as `seventh`. Small letters and numbers only |
| `n`, `w`, `a` | Name, builder, address |
| `pl` | Area it's sold under, if that isn't Byculla |
| `b`, `c` | BHK sizes as digits (`'12'` = 1 and 2 BHK), smallest and largest carpet area |
| `p`, `ps` | Starting price and its source |
| `h`, `hn` | Homes as `[type, size, price, source]`, and a note |
| `r` | MahaRERA number |
| `o`, `t` | Overview, and things to know |
| `fac`, `fs` | Facilities by group, and their source |
| `sp`, `sps` | Building details and their source |
| `land`, `tw`, `fl` | Acres, towers, floors |
| `rd`, `rdo`, `y` | Ready date, the date given earlier, ready year |
| `st` | Status, such as `Under construction` |
| `un`, `u` | Total units, then `[sold, booked, unsold]` |
| `cs`, `cm` | Court cases disclosed, complaints |
| `ll` or `v` | Map position `[lat, lng]`, or the id of its tower |

## The other lists

| Name | Holds |
|---|---|
| `S` | Sources: short name to `[title, link]` |
| `T` | Towers in the 3D view: position, height, floors, year |
| `PHOTO`, `LIC` | Photos with their credits, and the licences |
| `NEAR` | Stations and landmarks used for distances |
| `PRICE` | The Prices page |
| `STREET` | Where Street View stands: `[lat, lng, direction, tilt, road, month]` |

## House rules

- Every price and fact needs a source. If we don't know, say so.
- When you recheck prices, change the "checked on" date in `index.html` too.
- Read MahaRERA records yourself on the official portal. Don't publish complainants' names.
- Don't copy pictures or listings from builders or property portals. Use free-licence photos and credit them here and in `CREDITS.md`.
