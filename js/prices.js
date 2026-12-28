// Area prices, worked out the same way for every area. Read on 28 December 2026.
// These are whole-area figures from property portals. They don't use the projects listed on this site, so a few big towers can't swing them.
// ready: average for finished homes, counted project by project [per sq ft, projects]. all: averages for every home on sale [source, link, per sq ft].
// rent: thousand rupees a month [home, lowest, highest, middle of the sources].
const SY = 'https://squareyards.com/property-rates/', N9 = 'https://www.99acres.com/', NB_ = 'https://www.nobroker.in/', REM = ['Real Estate Mumbai', 'https://www.realestatemumbai.com/property-rates-in-girgaon'];
const RATES = {
  byculla: { name: 'Byculla', ready: [38400, 99], band: [38400, 56000], psf: 189, reg: [25900, 282], sy: SY + 'byculla-mumbai',
    all: [['Square Yards', SY + 'byculla-mumbai', 49000], [...REM, 49100], ['99acres', N9 + 'property-rates-and-price-trends-in-byculla-south-mumbai-prffid', 48350], ['NoBroker', NB_ + 'locality-iq/byculla-mumbai-liqlt', 48150]],
    rent: [['1 BHK', 25, 70, 51], ['2 BHK', 50, 143, 135], ['3 BHK', 85, 208, 200], ['4 BHK', 283, 475, 379]], rs: ['Square Yards', 'Real Estate Mumbai', 'NoBroker'] },
  girgaon: { name: 'Girgaon', ready: [40100, 161], band: [40100, 100000], psf: 177, reg: [25900, 201], sy: SY + 'girgaon-mumbai',
    all: [['Square Yards', SY + 'girgaon-mumbai', 66400], [...REM, 75000], ['99acres', N9 + 'property-rates-and-price-trends-in-girgaon-mumbai-south-prffid', 49100], ['NoBroker', NB_ + 'locality-iq/girgaon-mumbai-liqlt', 44650]],
    rent: [['1 BHK', 26, 68, 62], ['2 BHK', 44, 120, 100], ['3 BHK', 110, 450, 206], ['4 BHK', null, null, 227]], rs: ['Square Yards', 'Real Estate Mumbai', 'NoBroker'] },
  grantroad: { name: 'Grant Road', ready: [37500, 43], band: [37500, 49700], psf: 237, reg: [27350, 58], sy: SY + 'grant-road-mumbai',
    all: [['Square Yards', SY + 'grant-road-mumbai', 49700], ['99acres', N9 + 'grant-road-south-mumbai-overview-piffid', 47150], ['NoBroker', NB_ + 'locality-iq/grant-road-mumbai-liqlt', 38175]],
    rent: [['1 BHK', 50, 70, 58], ['2 BHK', 65, 180, 152], ['3 BHK', 175, 249, 212], ['4 BHK', null, null, 450]], rs: ['Square Yards', 'NoBroker', 'Real Estate Mumbai'] },
  agripada: { name: 'Agripada', ready: [38000, 66], band: [35550, 44650], psf: 175, reg: [20200, 76], sy: SY + 'agripada-mumbai',
    all: [['Square Yards', SY + 'agripada-mumbai', 40700], ['99acres', N9 + 'property-rates-and-price-trends-in-byculla-south-mumbai-prffid', 44650], ['NoBroker', NB_ + 'locality-iq/agripada-mumbai-liqlt', 35550]],
    rent: [['1 BHK', 35, 65, 50], ['2 BHK', 55, 120, 95], ['3 BHK', 80, 180, 150], ['4 BHK', null, null, 170]], rs: ['Square Yards', 'NoBroker'] },
  mazgaon: { name: 'Mazgaon', ready: [35900, 95], band: [35900, 44700], psf: 118, reg: [23800, 90], sy: SY + 'mazgaon-mumbai',
    all: [['Square Yards', SY + 'mazgaon-mumbai', 41350], ['99acres', N9 + 'mazgaon-south-mumbai-overview-piffid', 40900], ['NoBroker', NB_ + 'locality-iq/mazgaon-mumbai-liqlt', 25000]],
    rent: [['1 BHK', 30, 45, 41], ['2 BHK', 45, 75, 65], ['3 BHK', 72, 161, 128]], rs: ['Square Yards', 'NoBroker'] },
  dongri: { name: 'Dongri', ready: [34950, 32], band: [30700, 35450], psf: null, reg: [17200, 63], sy: SY + 'umerkhadi-mumbai', as: 'Umerkhadi, the name portals use for most of Dongri',
    all: [['Square Yards', SY + 'umerkhadi-mumbai', 32050], ['99acres', N9 + 'mazgaon-south-mumbai-overview-piffid?preference=RENTAL', 32250], ['NoBroker, for Mandvi next door', NB_ + 'locality-iq/mandvi-mumbai-liqlt', 33000]],
    rent: [['1 BHK', null, null, 35], ['2 BHK', null, null, 40]], rs: ['CityAir'] },
};
const middle = a => { a = [...a].sort((x, y) => x - y); const n = a.length; return Math.round((n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2) / 50) * 50; };
for (const k in RATES) RATES[k].mid = middle(RATES[k].all.map(s => s[2]));
{
  const r = RATES[AREA.id], rs = v => '₹' + v.toLocaleString('en-IN'), lakh = v => v >= 100 ? `₹${+(v / 100).toFixed(1)} lakh` : rs(v * 1000), a = (n, u) => `<a href="${u}">${n}</a>`, two = r.rent[1];
  Object.assign(PRICE, { mid: r.mid, lo: r.band[0], hi: r.band[1], rent: r.rent.map(x => [...x, null]), half: `Most homes in ${r.name} ask between ${rs(r.band[0])} and ${rs(r.band[1])} per sq ft.`, near: Object.entries(RATES).map(([k, q]) => [q.name, q.ready[0], k === AREA.id ? 1 : 0, q.mid]).sort((x, y) => y[1] - x[1]) });
  PRICE.top = () => [
    ['Ready homes, per sq ft', rs(r.ready[0]), `Average across ${r.ready[1]} finished projects in the whole area${r.as ? ' (' + r.as + ')' : ''}. ${a('Square Yards', r.sy)}`],
    ['All homes, new towers too', rs(r.mid), `The middle of ${r.all.length} area averages: ${r.all.map(s => `${a(s[0], s[1])} ${rs(s[2])}`).join(', ')}.`],
    ['Rent for a 2 BHK', two[1] ? `${lakh(two[1]).replace(/,000$/, 'k')} to ${lakh(two[2]).replace(/,000$/, 'k')}` : lakh(two[3]), `A month. ${two[1] ? 'Older societies sit at the lower end and new towers at the top. ' : 'We found only one source, so treat it as rough. '}${r.psf ? `The area average is about ₹${r.psf} per sq ft.` : ''}`]];
  PRICE.rentNote = () => r.rs.length < 2 ? `Asking rents from ${r.rs[0]}, the only source we found.` : `Asking rents for the whole area, compared across ${r.rs.join(', ').replace(/, ([^,]*)$/, ' and $1')}. The bar runs from the lowest to the highest figure they give, and the marker is the middle of the sources.`;
  TEXT.priced = '28 December 2026';
  TEXT.band = `The shaded band is the area’s usual range, ${rs(r.band[0])} to ${rs(r.band[1])}. Each bar runs from a project’s lowest to its highest price per sq ft.`;
  TEXT.moved += `<p class="small" style="margin-top:14px">Registered sales average ${rs(r.reg[0])} per sq ft over ${r.reg[1]} sales. That includes old and tenanted buildings, so don’t compare it with the price of a new flat. ${a('Square Yards', r.sy)}</p>`;
}
