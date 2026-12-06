// Iz podatkov o državah (github.com/datasets/geo-countries, Natural Earth, javna domena) izvleče
// države izbrane celine v enaki obliki, kot je europe.geo.json (lastnost country).
//
// Obrisi so poenostavljeni (Douglas-Peucker, ~1 km) in zaokroženi na ~10 m, ker so Kanada,
// Grenlandija, Čile, Indonezija in Japonska v izvirniku zelo podrobni. Odstranjeni so samo drobni
// otočki, ki na zemljevidu niso vidni, zato točkovanje držav ostane enako natančno kot pri Evropi.
//
// Uporaba:
//   node scripts/build_countries.mjs <americas|asia> <pot do countries.geojson>
//
// Rezultat se zapiše v src/data/<celina>.geo.json in ../frontend/ui/api/<celina>.geo.json.
// Evropa (europe.geo.json) je starejša in ni nastala s to skripto.
import { readFileSync, writeFileSync } from "node:fs";

// Imena v izvirnih podatkih za vsako datoteko z obrisi
const REGIONS = {
  // Srednja Amerika in Karibi spadajo k Severni Ameriki
  americas: [
    "Canada", "United States of America", "Mexico", "Greenland", "Saint Pierre and Miquelon", "Bermuda",
    "Guatemala", "Belize", "Honduras", "El Salvador", "Nicaragua", "Costa Rica", "Panama",
    "Cuba", "US Naval Base Guantanamo Bay", "Jamaica", "Haiti", "Dominican Republic", "Puerto Rico", "The Bahamas",
    "Turks and Caicos Islands", "Cayman Islands", "British Virgin Islands", "United States Virgin Islands",
    "Anguilla", "Saint Martin", "Sint Maarten", "Saint Barthelemy", "Antigua and Barbuda", "Saint Kitts and Nevis",
    "Montserrat", "Dominica", "Saint Lucia", "Saint Vincent and the Grenadines", "Barbados", "Grenada",
    "Trinidad and Tobago", "Aruba", "Curaçao",
    "Colombia", "Venezuela", "Guyana", "Suriname", "Ecuador", "Peru", "Brazil", "Bolivia", "Paraguay",
    "Chile", "Argentina", "Uruguay", "Falkland Islands", "South Georgia and the Islands",
    "Southern Patagonian Ice Field", "Brazilian Island",
  ],
  // Rusija, Turčija in Ciper so že v europe.geo.json; Egipt spada k Afriki.
  // Kozmodrom Bajkonur in ledenik Siachen sta v izvirniku ločeni ozemlji, brez njiju bi bili v obrisu luknji.
  asia: [
    "Georgia", "Armenia", "Azerbaijan",
    "Syria", "Lebanon", "Israel", "Palestine", "Jordan", "Iraq", "Iran", "Kuwait", "Saudi Arabia",
    "Bahrain", "Qatar", "United Arab Emirates", "Oman", "Yemen",
    "Kazakhstan", "Baykonur Cosmodrome", "Uzbekistan", "Turkmenistan", "Kyrgyzstan", "Tajikistan", "Afghanistan",
    "Pakistan", "India", "Siachen Glacier", "Nepal", "Bhutan", "Bangladesh", "Sri Lanka", "Maldives",
    "China", "Hong Kong S.A.R.", "Macao S.A.R", "Taiwan", "Mongolia", "North Korea", "South Korea", "Japan",
    "Myanmar", "Thailand", "Laos", "Cambodia", "Vietnam", "Malaysia", "Singapore", "Brunei",
    "Indonesia", "East Timor", "Philippines",
  ],
};

const [REGION, SOURCE = "countries.geojson"] = process.argv.slice(2);
const COUNTRIES = REGIONS[REGION];
if (!COUNTRIES) {
  console.error(`Uporaba: node scripts/build_countries.mjs <${Object.keys(REGIONS).join("|")}> <countries.geojson>`);
  process.exit(1);
}
const OUTPUTS = [
  new URL(`../src/data/${REGION}.geo.json`, import.meta.url),
  new URL(`../../frontend/ui/api/${REGION}.geo.json`, import.meta.url),
];

const TOLERANCE = 0.01;
// Poligoni, manjši od tega (v kvadratnih stopinjah, ~2 km²), se zavržejo, razen če je to edini del države
const MIN_AREA = 0.0002;

const squaredSegmentDistance = ([x, y], [x1, y1], [x2, y2]) => {
  let dx = x2 - x1;
  let dy = y2 - y1;
  if (dx !== 0 || dy !== 0) {
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
    x1 += dx * t;
    y1 += dy * t;
  }
  dx = x - x1;
  dy = y - y1;
  return dx * dx + dy * dy;
};

// Iterativni Douglas-Peucker, da dolgi obrisi ne napolnijo sklada
const simplifyLine = (points, tolerance) => {
  if (points.length <= 4) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  const limit = tolerance * tolerance;
  while (stack.length) {
    const [first, last] = stack.pop();
    let maxDistance = 0;
    let index = 0;
    for (let i = first + 1; i < last; i++) {
      const distance = squaredSegmentDistance(points[i], points[first], points[last]);
      if (distance > maxDistance) {
        maxDistance = distance;
        index = i;
      }
    }
    if (maxDistance > limit) {
      keep[index] = 1;
      stack.push([first, index], [index, last]);
    }
  }
  return points.filter((_, i) => keep[i]);
};

const ringArea = (ring) => {
  let area = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    area += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
  }
  return Math.abs(area / 2);
};

const round = ([lng, lat]) => [Math.round(lng * 1e4) / 1e4, Math.round(lat * 1e4) / 1e4];

const simplifyRing = (ring) => {
  const simplified = simplifyLine(ring, TOLERANCE).map(round);
  return simplified.length >= 4 ? simplified : null;
};

const simplifyPolygons = (polygons) => {
  const result = polygons
    .map(([outer, ...holes]) => [outer, ...holes].map(simplifyRing))
    .filter(([outer]) => outer && ringArea(outer) >= MIN_AREA)
    .map(([outer, ...holes]) => [outer, ...holes.filter((hole) => hole && ringArea(hole) >= MIN_AREA)]);
  if (result.length) return result;
  // Majhna otoška država: obdrži največji del, sicer bi izginila z zemljevida
  const largest = [...polygons].sort((a, b) => ringArea(b[0]) - ringArea(a[0]))[0];
  return [[largest[0].map(round)]];
};

const source = JSON.parse(readFileSync(SOURCE, "utf8"));
const byName = new Map(source.features.map((feature) => [feature.properties.name, feature]));

const features = COUNTRIES.map((name) => {
  const feature = byName.get(name);
  if (!feature) throw new Error(`Država ${name} ni v ${SOURCE}`);
  const { geometry, properties } = feature;
  const polygons = simplifyPolygons(geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates);
  return {
    type: "Feature",
    properties: {
      country: name,
      "ISO3166-1-Alpha-3": properties["ISO3166-1-Alpha-3"],
      "ISO3166-1-Alpha-2": properties["ISO3166-1-Alpha-2"],
    },
    geometry: polygons.length === 1 ? { type: "Polygon", coordinates: polygons[0] } : { type: "MultiPolygon", coordinates: polygons },
  };
});

const json = JSON.stringify({ type: "FeatureCollection", features });
for (const output of OUTPUTS) writeFileSync(output, json);
console.log(`Zapisano ${features.length} držav (${Math.round(json.length / 1024)} kB)`);
