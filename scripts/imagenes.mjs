// Prepara lo que sirve la página: npm run imagenes [fotos|escenas|cuadros|marca|menus]
// Entrada: ../investigacion (fotos y menús del hotel) y arte/ (ampliaciones, profundidad, cuadros). Salida: public/
import sharp from 'sharp'; import fs from 'node:fs'; import path from 'node:path';
const R = path.resolve(import.meta.dirname, '..'), A = path.join(R, 'arte'), I = path.resolve(R, '../investigacion'), P = path.join(R, 'public');
const quiere = process.argv.slice(2), dir = (d) => { fs.mkdirSync(path.join(P, d), { recursive: true }); return path.join(P, d); };
const orig = (n) => { const l = fs.readdirSync(path.join(I, 'fotos')), f = l.find((x) => x === n) ?? l.find((x) => x.startsWith(n)); if (!f) throw new Error('No está la foto ' + n); return path.join(I, 'fotos', f); };
// nombre: [archivo original, recorte opcional {left,top,width,height} en fracciones]
const F = {
  'puertas': ['2024_03_terraza-de-noche'], 'atrio': ['2025_12_dsc3049'], 'piscina': ['2025_12_oz88356'], 'terraza-noche': ['2020_07_gallery-casaturire16'], 'aerea': ['2022_03_cover'],
  'casa-ocaso': ['2019_03_casa-turire.jpg'], 'lago': ['2019_03_turire-lake'], 'volcan-ocaso': ['2019_03_turire-silide'], 'valle': ['2019_07_turire-experiences-h.jpg'], 'casa-jardin': ['2019_07_turire-sustainability'], 'casa-lado': ['2019_07_our-farm'], 'avenida': ['2020_07_gallery-casaturire19'], 'camino': ['2020_07_gallery-casaturire18'], 'palmeras': ['2020_07_gallery-casaturire17'], 'carruaje': ['2019_07_turire-executive02'], 'recepcion': ['2020_07_gallery-casaturire14'], 'sala': ['2025_12_oz88386'], 'billar': ['2020_07_gallery-casaturire23'], 'mirador': ['2020_07_gallery-casaturire11'], 'galeria-alta': ['2019_10_sustainability.jpg'], 'bicicletas': ['2019_10_experiences.jpg'], 'volcan': ['2019_07_turire-executive-h'],
  'estandar-1': ['2019_06_oz88569'], 'estandar-2': ['2019_06_oz88654'], 'estandar-3': ['2019_06_oz88604'], 'estandar-4': ['2025_12_oz88624'], 'estandar-5': ['2019_06_oz88659'], 'estandar-6': ['2019_06_oz88554'],
  'suite-1': ['2019_07_suite-orquideas.jpg'], 'suite-2': ['2019_07_suite-ave-de-paraiso_2'], 'suite-3': ['2019_07_suite-anturios_3'], 'suite-4': ['2019_07_suite-orquideas_3'], 'suite-5': ['2019_07_suite-anturios_2'], 'suite-6': ['2019_07_suite-ave-de-paraiso.jpg'],
  'master-1': ['2019_07_habitacion-master-suite'], 'master-2': ['2019_07_vista-balcon-master-suite'], 'master-3': ['2019_07_jacuzzi-master-suite_2'], 'master-4': ['2019_07_sala-master-suite'], 'master-5': ['2019_07_vista-habitacion-master-suite'], 'master-6': ['2019_07_copas-master-suite'],
  'restaurante-dia': ['2024_03_restaurante-1-1'], 'restaurante-noche': ['2024_03_restaurante-de-noche'], 'mesa': ['2024_03_mgz_7172'], 'ensalada': ['2024_03_mgz_6603'], 'coctel': ['2025_12_oz88523'], 'mesa-jardin': ['2025_12_studio-session'], 'bar': ['2019_10_food-drink-03'], 'desayuno': ['2020_07_gallery-casaturire09'], 'camarones': ['2019_07_turire-food02'], 'postre': ['2019_07_turire-food04'], 'corte': ['2019_10_food-drink-02'], 'plato-3': ['2019_07_turire-food03'],
  'caballo': ['2024_02_tur6408'], 'huerta-puerta': ['2020_07_gallery-casaturire04'], 'berenjena': ['2024_02_dsc_6269'], 'sandia': ['2024_02_dsc_6324'], 'yegua': ['2019_10_our-farm-02'], 'rana-verde': ['2024_02_tct3060'], 'rana-amarilla': ['2024_02_tct3068'], 'ave': ['2024_02_tct3612'], 'jinetes': ['2024_02_dji_0001'], 'potrero': ['2024_02_dji_0009'], 'huerta': ['2019_10_our-farm-01'], 'lechugas': ['2019_07_farm-to-table-1'], 'flor': ['2024_02_dsc_6292'],
  'exp-rafting': ['2020_12_aventura-pack03'], 'exp-tubing': ['2020_12_aventura-pack01', { left: 0, top: .215, width: 1, height: .785 }], 'exp-canyoning': ['2020_12_aventura-pack02'], 'exp-chocolate': ['2020_12_taller-chocolate'], 'exp-cafe': ['2022_06_coffee-tour'], 'exp-caballos': ['2022_06_horse-tour'], 'exp-daypass': ['2022_03_day-pass'], 'exp-montar': ['2022_05_turire-experiences01'], 'grano': ['2019_11_experiences-01'], 'kayak': ['2019_07_turire-experiences02'],
  'spa': ['2019_10_spa'], 'tina': ['2019_10_weddings'], 'boda': ['2019_07_turire-weddings02'], 'boda-lago': ['2019_07_turire-weddings01'], 'burbujas': ['2019_07_jacuzzi-master-suite_3'], 'pausa-cafe': ['2019_10_executive-packages'],
};
const ANCHOS = [480, 960, 1600, 2200];
async function fotos() {
  const d = dir('fotos'), M = {}, L = Object.entries(F); let i = 0;
  await Promise.all(Array.from({ length: 4 }, async () => { while (i < L.length) {
    const [n, [f, r]] = L[i++], g = path.join(A, 'ampliadas', n + '.jpg'); let e = fs.existsSync(g) ? g : orig(f), m = await sharp(e).metadata(); if (r) { e = await sharp(e).extract({ left: Math.round(r.left * m.width), top: Math.round(r.top * m.height), width: Math.floor(r.width * m.width), height: Math.floor(r.height * m.height) }).toBuffer(); m = await sharp(e).metadata(); } const an = ANCHOS.filter((w) => w < m.width * .92); an.push(Math.min(m.width, 2200));
    const color = (await sharp(e).resize(1, 1).removeAlpha().raw().toBuffer()), hex = '#' + [...color].map((x) => x.toString(16).padStart(2, '0')).join('');
    M[n] = { w: m.width, h: m.height, a: [...new Set(an)], c: hex };
    for (const w of M[n].a) { const s = path.join(d, `${n}-${w}.webp`); if (!fs.existsSync(s)) await sharp(e).resize({ width: w, kernel: 'lanczos3' }).webp({ quality: w > 1000 ? 74 : 76, effort: 5 }).toFile(s); }
  } }));
  fs.writeFileSync(path.join(R, 'src/datos/medidas.json'), JSON.stringify(Object.fromEntries(Object.entries(M).sort()), null, 1));
}
// Escenas del recorrido: foto grande + mapa de profundidad pequeño
async function escenas() {
  const d = dir('escenas'); await Promise.all(['puertas', 'atrio', 'piscina', 'terraza-noche', 'aerea'].map(async (n) => {
    const g = path.join(A, 'ampliadas', n + '.jpg'), e = fs.existsSync(g) ? g : orig(F[n][0]);
    await sharp(e).resize({ width: 2000, withoutEnlargement: true }).webp({ quality: 76, effort: 5 }).toFile(path.join(d, n + '.webp')); await sharp(e).resize({ height: 1200 }).webp({ quality: 70, effort: 5 }).toFile(path.join(d, n + '-v.webp'));
    await sharp(path.join(A, 'profundidad', n + '.png')).resize(512, 342, { fit: 'fill' }).blur(1.1).webp({ quality: 84 }).toFile(path.join(d, n + '-z.webp'));
  }));
  await Promise.all(['suite-1', 'restaurante-noche', 'jinetes', 'burbujas', 'casa-ocaso', 'lago'].map((n) => sharp(path.join(A, 'profundidad', n + '.png')).resize(512, 342, { fit: 'fill' }).blur(1.1).webp({ quality: 84 }).toFile(path.join(d, n + '-z.webp')))); // aperturas de las páginas interiores
}
// Cuadros de la maqueta, ya revelados (arte/cuadros/<serie>/*.png|jpg)
async function cuadros() {
  const C = { 'a-w': [1600, 66], 'd-w': [1600, 66], 'a-v': [720, 62], 'd-v': [720, 62] };
  for (const [s, [w, q]] of Object.entries(C)) { const o = path.join(A, 'cuadros', s); if (!fs.existsSync(o)) continue; const d = dir('cuadros/' + s), l = fs.readdirSync(o).sort(); let i = 0;
    await Promise.all(Array.from({ length: 6 }, async () => { while (i < l.length) { const f = l[i++]; await sharp(path.join(o, f)).resize({ width: w }).webp({ quality: q, effort: 5, smartSubsample: true }).toFile(path.join(d, f.replace(/\.\w+$/, '.webp').replace(/^\w-/, ''))); } })); }
}
async function marca() {
  const svg = (f, b) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="140 23 856 856"><circle cx="568" cy="451" r="428" fill="${f}"/><g fill="none" stroke="${b}" stroke-width="46"><path d="M322 200h492M385 484a89 89 0 1 1 89-89v332M752 484a89 89 0 1 0-89-89v332M568 387v419"/></g><path fill="${b}" d="M500 283h136q-20 14-29 47h-78q-9-33-29-47z"/></svg>`;
  fs.writeFileSync(path.join(P, 'favicon.svg'), svg('#16352a', '#e8c27a')); await sharp(Buffer.from(svg('#16352a', '#e8c27a')), { density: 200 }).resize(180, 180).flatten({ background: '#16352a' }).png().toFile(path.join(P, 'apple-touch-icon.png'));
  if (fs.existsSync(path.join(A, 'og.png'))) await sharp(path.join(A, 'og.png')).resize(1200, 630).jpeg({ quality: 84 }).toFile(path.join(P, 'og.jpg'));
}
async function menus() { const d = dir('menus'); for (const [a, b] of [['menu-desayuno-casa-turire', 'desayuno'], ['menu-carta-nueva-casa-turire', 'carta'], ['menu-carnes', 'grill'], ['menu-piscina-casa-turire', 'piscina']]) fs.copyFileSync(path.join(I, 'pdf', a + '.pdf'), path.join(d, `casa-turire-${b}.pdf`)); }
const T = { fotos, escenas, cuadros, marca, menus };
for (const [n, f] of Object.entries(T)) if (!quiere.length || quiere.includes(n)) { await f(); console.log('listo', n); }
