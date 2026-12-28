// בונה את world.js: קווי החוף והגבולות, מפורטים באזור המשפחה ומפושטים בשאר העולם.
// הנתונים: Natural Earth, נחלת הכלל, דרך החבילה world-atlas.
// להרצה מחדש: npm i --no-save world-atlas topojson-client topojson-simplify d3-geo && node map/build-world.js
const fs = require('fs'), path = require('path');
const topo = require('topojson-client'), simp = require('topojson-simplify');

(async () => {
  const {geoPath, geoNaturalEarth1} = await import('d3-geo');
  const world = JSON.parse(fs.readFileSync(require.resolve('world-atlas/countries-10m.json')));
  world.objects.countries.geometries = world.objects.countries.geometries.filter(g => g.properties.name !== 'Antarctica');
  const inside = ([x, y], w, s, e, n) => x > w && x < e && y > s && y < n;
  const detail = p => inside(p, 33.8, 29, 36.5, 33.8) ? 900 : inside(p, 24, 26, 38, 37.5) ? 90 : inside(p, 8, 27, 42, 61) ? 12 : 1;
  const area = ([a, b, c]) => Math.abs((a[0] - c[0]) * (b[1] - a[1]) - (a[0] - b[0]) * (c[1] - a[1])) / 2;
  const slim = simp.simplify(simp.presimplify(world, t => area(t) * detail(t[1])), .12);
  // אותה הטלה כמו ב־map.js
  const at = geoPath(geoNaturalEarth1().rotate([-30, 0]).scale(400).translate([0, 0]).precision(.3)).digits(2);
  const land = topo.merge(slim, slim.objects.countries.geometries);
  // איים זעירים מחוץ לאזור המשפחה רק מכבידים על הקובץ
  land.coordinates = land.coordinates.filter(poly => {
    const xs = poly[0].map(p => p[0]), ys = poly[0].map(p => p[1]);
    return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) > (detail(poly[0][0]) > 1 ? .05 : 1);
  });
  const borders = topo.mesh(slim, slim.objects.countries, (a, b) => a !== b);
  const out = `// נוצר בידי build-world.js. Natural Earth, נחלת הכלל. הגבולות הם של היום.\nconst WORLD = {\n land: '${at(land)}',\n borders: '${at(borders)}',\n};\n`;
  fs.writeFileSync(path.join(__dirname, 'world.js'), out);
  console.log(Math.round(out.length / 1024) + ' KB');
})();
