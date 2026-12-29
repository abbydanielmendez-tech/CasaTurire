// El recorrido de la portada: el desplazamiento mueve la cámara desde la maqueta hasta el valle.
import { Lienzo, mapaBits, leerZ, curva, type Capa, type Img, type Punto, type Trazo } from './lienzo';
import { Serie } from './serie';
import { irA, quieto } from './suave';
export const FIN = 13.4; const PARADAS = [0, 3.7, 5.5, 7.5, 9.45, 13.1];
const lim = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), tr = (a: number, b: number, x: number) => lim((x - a) / (b - a)), s5 = (a: number, b: number, x: number) => { const t = tr(a, b, x); return t * t * t * (t * (6 * t - 15) + 10); }, mz = (a: number, b: number, t: number) => a + (b - a) * t;
type Foto = { a: Img; z: Img; leer: (u: number, v: number) => number };
const RUTAS: Record<string, Punto[][]> = {
  puertas: [[[.497, 1.06], [.497, .92], [.4975, .78], [.4975, .68], [.4975, .625], [.498, .57]]],
  atrio: [[[-.04, .772], [.08, .724], [.19, .678], [.33, .645], [.45, .642], [.56, .642], [.63, .65], [.74, .686], [.88, .74], [1.05, .806]]],
  piscina: [[[-.05, .79], [.04, .81], [.1, .848], [.2, .882], [.32, .9], [.44, .9], [.58, .884], [.7, .848], [.79, .795], [.826, .735], [.79, .682], [.7, .638], [.58, .612], [.46, .6]]],
  'terraza-noche': [[[1.06, 1.0], [.93, .91], [.83, .838], [.72, .762], [.6, .68], [.52, .625], [.45, .575], [.4, .54], [.375, .515]]],
  aerea: [[[.02, 1.06], [.065, .86], [.1, .72], [.135, .61], [.19, .592], [.3, .605], [.41, .61], [.478, .612], [.487, .585]], [[1.0, 1.06], [.94, .88], [.892, .72], [.862, .6], [.8, .585], [.7, .6], [.6, .61], [.5, .612], [.487, .585]]],
};
export function recorrido(raiz: HTMLElement) {
  const c = raiz.querySelector('canvas')!, L = new Lienzo(c, 1760), gl = L.gl, vertical = innerHeight > innerWidth * 1.05, v = vertical ? '-v' : '';
  const actos = [...raiz.querySelectorAll<HTMLElement>('[data-acto]')].map((e) => ({ e, t: e.dataset.acto!.split(',').map(Number), v: -1 })), rayas = [...raiz.querySelectorAll<HTMLButtonElement>('[data-parada]')], raya = raiz.querySelector<HTMLElement>('.recorrido__mando')!, sombra = raiz.querySelector<HTMLElement>('.recorrido__sombra')!;
  let T = 0, meta = 0, sucio = true, activo = true, noche = 0, metaNoche = 0, px = 0, py = 0, mx = 0, my = 0, visto = false, sentido = 1, ultima = -1, calma = 0; // calma: al detenerse, la serie se asienta en un cuadro entero y queda nítida
  const pide = () => { sucio = true; }, A = new Serie(`/cuadros/a-${vertical ? 'v' : 'w'}`, 90, pide), D = new Serie(`/cuadros/d-${vertical ? 'v' : 'w'}`, 66, pide);
  const nueva = (): Img => ({ t: L.textura(), w: 16, h: 9 }), par = { A: [nueva(), nueva()], D: [nueva(), nueva()] }, que: Record<string, number[]> = { A: [-1, -1], D: [-1, -1] };
  // Dos cuadros vecinos mezclados: el movimiento queda continuo aunque la serie sea corta
  function cuadros(n: 'A' | 'D', t: number): Capa | null { const S = n === 'A' ? A : D, x0 = lim(t) * (S.n - 1), x = mz(x0, Math.round(x0), calma), i = Math.min(S.n - 2, Math.floor(x)), a = S.en(i, sentido), b = S.en(Math.min(S.n - 1, i + 1), sentido); if (!a || !b) return null; const q = que[n], P = par[n]; if (q[1] === a[0] && q[0] !== a[0]) { P.reverse(); q.reverse(); } if (q[0] !== a[0]) { L.subir(P[0], a[1]); q[0] = a[0]; } if (q[1] !== b[0]) { L.subir(P[1], b[1]); q[1] = b[0]; } return { a: P[0], b: P[1], fr: a[0] === i && b[0] === i + 1 ? x - i : 0 }; }
  const F: Record<string, Foto> = {}, cur: Record<string, Float32Array[]> = {}, pedidas = new Set<string>();
  async function foto(n: string) { if (pedidas.has(n)) return; pedidas.add(n); try { const [b, z] = await Promise.all([mapaBits(`/escenas/${n}${v}.webp`), mapaBits(`/escenas/${n}-z.webp`)]), f: Foto = { a: nueva(), z: nueva(), leer: leerZ(z) }; L.subir(f.a, b); L.subir(f.z, z); b.close(); z.close(); F[n] = f; cur[n] = RUTAS[n].map((r) => curva(r, f.leer)); pide(); } catch { pedidas.delete(n); } }
  const capa = (n: string, o: Partial<Capa>): Capa | null => F[n] ? { a: F[n].a, z: F[n].z, ...o } : null;
  const linea = (n: string, c: Capa | null, hasta: number, alfa: number, ancho = 1): Trazo[] => c ? (cur[n] ?? []).map((p) => ({ pts: p, n: p.length / 4, capa: c, desde: 0, hasta, ancho, alfa })) : [];
  const mov = (k: number): Punto => [px * k, py * k * .6];
  const puertas = () => capa('puertas', { foco: [.4975, .45], pos: [.497, .4], zoom: mz(1, 1.16, tr(3.0, 4.25, T)) * Math.pow(6.4, Math.pow(tr(4.15, 5.05, T), 1.7)), dolly: mz(0, .2, tr(3.1, 4.6, T)), par: mov(.012) });
  // Dentro del vano, el patio se ve entero y crece con la puerta hasta llenar la pantalla
  const HUECO = [.4975, .43, .072, .197];
  const atrio = () => { let k = 1, ce: Punto = [.5, .5]; const p = T < 5.05 ? puertas() : null; if (p) { const m = L.matriz(p), z = .12, a = L.aPantalla(p, m, HUECO[0] - HUECO[2], HUECO[1] - HUECO[3], z), b = L.aPantalla(p, m, HUECO[0] + HUECO[2], HUECO[1] + HUECO[3], z); k = Math.max(1, Math.min(2.2, .47 / Math.max((b[0] - a[0]) / 2, (b[1] - a[1]) / 2))); const q = lim((k - 1) / .35); ce = [mz(.5, (a[0] + b[0]) / 2, q), mz(.5, (a[1] + b[1]) / 2, q)]; } return capa('atrio', { foco: [.5, .52], pos: [.5, .6], zoom: mz(1.02, 1.13, tr(4.6, 6.8, T)), dolly: mz(0, .09, tr(4.9, 6.8, T)), par: mov(.014), k, centro: ce }); };
  const piscina = () => capa('piscina', { foco: [.5, .6], pos: [vertical ? .42 : .5, .62], zoom: mz(1.12, 1.02, tr(6, 8.8, T)), par: [px * .014 + mz(-.02, .012, tr(6, 9, T)), py * .008] });
  const terraza = () => capa('terraza-noche', { foco: [.55, .55], pos: [vertical ? .66 : .5, .62], zoom: mz(1.1, 1.02, tr(6, 8.8, T)), par: [px * .014 + mz(-.015, .012, tr(6, 9, T)), py * .008] });
  const aerea = () => capa('aerea', { foco: [.487, .52], pos: [.487, .52], zoom: mz(vertical ? 1 : 1.0, 1.05, tr(8.3, 9.8, T)), par: mov(.01) });
  const agua = () => metaNoche > .5 ? terraza() : piscina();
  function pintar() {
    const cargar = (n: string, a: number, b: number) => { if (T > a && T < b) void foto(n); }; cargar('puertas', .15, 6); cargar('atrio', 1.6, 8); cargar('piscina', 3.6, 10); cargar('terraza-noche', 5, 10); cargar('aerea', 4.8, 13.4); if (T > 4.2) D.cargar();
    const tA = tr(.12, 3.3, T), tD = T < 10.3 ? 0 : tr(10.35, 13.05, T); let ok = false; const pon = (a: Capa | null, b?: Capa | null, modo = 0, m = 0, pu?: number[], l: Trazo[] = []) => { if (!a && !b) return; ok = true; if (a && b) L.dibujar(a, b, modo, m, pu, l); else L.dibujar((a ?? b)!, undefined, 0, 0, undefined, l); };
    if (T < 3.1) pon(cuadros('A', tA));
    else if (T < 3.55) { const p = puertas(), m = s5(3.1, 3.5, T); pon(cuadros('A', tA), p, 0, m, undefined, linea('puertas', p, 1, m)); }
    else if (T < 4.25) { const p = puertas(); pon(p ?? cuadros('A', 1), null, 0, 0, undefined, linea('puertas', p, 1, 1)); }
    else if (T < 5.05) { const p = puertas(), a = atrio(), m = tr(4.25, 5.05, T); pon(p, a, 1, m, HUECO, [...linea('puertas', p, 1, 1 - tr(.25, .6, m)), ...linea('atrio', a, tr(.8, 2.6, m), 1)]); }
    else if (T < 6) { const a = atrio(); pon(a, null, 0, 0, undefined, linea('atrio', a, mz(.111, 1, s5(4.95, 5.95, T)), 1)); }
    else if (T < 6.8) { const m = s5(6, 6.8, T), a = atrio(), b = agua(); if (a) a.dx = m; if (b) b.dx = m - 1; pon(a, b, 2, m, undefined, [...linea('atrio', a, 1, 1), ...linea(metaNoche > .5 ? 'terraza-noche' : 'piscina', b, tr(6.45, 8.1, T) * .9, 1)]); }
    else if (T < 8.2) { const h = tr(6.45, 7.75, T); if (noche > .001 && noche < .999) { const a = piscina(), b = terraza(); pon(a, b, 3, noche, undefined, [...linea('piscina', a, h, 1 - tr(.2, .6, noche)), ...linea('terraza-noche', b, h, tr(.5, .9, noche))]); } else { const a = agua(); pon(a, null, 0, 0, undefined, linea(metaNoche > .5 ? 'terraza-noche' : 'piscina', a, h, 1)); } }
    else if (T < 9) { const m = tr(8.2, 9, T), a = agua(), b = aerea(); pon(a, b, 3, m, undefined, [...linea(metaNoche > .5 ? 'terraza-noche' : 'piscina', a, 1, 1 - tr(.1, .5, m)), ...linea('aerea', b, tr(8.8, 9.75, T), 1, .8)]); }
    else if (T < 9.8) { const b = aerea(); pon(b, null, 0, 0, undefined, linea('aerea', b, tr(8.8, 9.7, T), 1, .8)); }
    else if (T < 10.5) { const b = aerea(), m = tr(9.8, 10.5, T); pon(b, cuadros('D', tD), 3, m, undefined, linea('aerea', b, 1, 1 - tr(.4, .8, m), .8)); }
    else pon(cuadros('D', tD));
    if (ok && !visto) { visto = true; raiz.classList.add('recorrido--listo'); }
  }
  function letreros() {
    for (const a of actos) { const [i, j, k, l] = a.t, x = (j <= 0 ? 1 : tr(i, j, T)) * (l ? 1 - tr(k, l, T) : 1), r = Math.round(x * 500) / 500; if (r === a.v) continue; a.v = r; a.e.style.setProperty('--v', String(r)); a.e.classList.toggle('acto--ve', r > .02); a.e.inert = r < .4; }
    const p = PARADAS.reduce((m, t, i) => Math.abs(t - T) < Math.abs(PARADAS[m] - T) ? i : m, 0); if (p !== ultima) { ultima = p; rayas.forEach((b, i) => i === p ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); raya.dataset.en = String(p); }
    sombra.style.opacity = String(.35 + .65 * Math.max(...actos.map((a) => a.v)));
  }
  const avance = () => { const r = raiz.getBoundingClientRect(), h = raiz.offsetHeight - innerHeight; meta = lim(-r.top / h) * FIN; activo = r.bottom > 0; }; const irAT = (t: number) => irA(raiz.offsetTop + (t / FIN) * (raiz.offsetHeight - innerHeight), Math.min(4.5, 1 + Math.abs(t - T) * .55));
  let antes = 0; function paso(ms: number) { requestAnimationFrame(paso); if (!activo || document.hidden) { antes = ms; return; } const dt = Math.min(.05, (ms - antes) / 1000); antes = ms;
    const d = meta - T; if (Math.abs(d) > .0004) { sentido = d > 0 ? 1 : -1; T = Math.abs(d) < .0012 ? meta : T + d * (1 - Math.exp(-dt * 9)); sucio = true; } const dn = metaNoche - noche; if (Math.abs(dn) > .0005) { noche = lim(noche + Math.sign(dn) * dt / 1.5); if (Math.abs(metaNoche - noche) < .012) noche = metaNoche; sucio = true; }
    const ex = mx - px, ey = my - py; if (T > 3 && T < 10 && Math.abs(ex) + Math.abs(ey) > .004) { px += ex * (1 - Math.exp(-dt * 3.2)); py += ey * (1 - Math.exp(-dt * 3.2)); sucio = true; }
    const quieta = Math.abs(meta - T) < .02 ? 1 : 0; if (calma !== quieta && (T < 3.6 || T > 9.7)) { calma = quieta ? Math.min(1, calma + dt * 2.6) : Math.max(0, calma - dt * 6); sucio = true; }
    if (sucio) { sucio = false; pintar(); letreros(); } }
  addEventListener('scroll', avance, { passive: true }); let ra = innerWidth; addEventListener('resize', () => { if (matchMedia('(pointer: coarse)').matches && innerWidth === ra) return; ra = innerWidth; L.medir(); avance(); pide(); });
  if (matchMedia('(hover: hover)').matches) raiz.addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  rayas.forEach((b, i) => b.addEventListener('click', () => irAT(PARADAS[i]))); raiz.querySelectorAll<HTMLButtonElement>('[data-ir]').forEach((b) => b.addEventListener('click', () => { const s = Number(b.dataset.ir), n = s > 0 ? PARADAS.find((t) => t > T + .25) : [...PARADAS].reverse().find((t) => t < T - .25); if (n !== undefined) irAT(n); else if (s > 0) irA(raiz.offsetTop + raiz.offsetHeight, 1.4); }));
  raiz.querySelectorAll<HTMLInputElement>('[name=momento]').forEach((r) => r.addEventListener('change', () => { void foto('terraza-noche').then(() => { metaNoche = r.value === 'noche' ? 1 : 0; raiz.classList.toggle('recorrido--noche', metaNoche > .5); pide(); }); }));
  c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); });
  void gl; void quieto; A.cargar(); avance(); T = meta; requestAnimationFrame(paso);
  if (import.meta.env.DEV) Object.assign(window, { __casa: { ir: (t: number) => { scrollTo(0, raiz.offsetTop + (t / FIN) * (raiz.offsetHeight - innerHeight)); T = meta = t; pide(); }, estado: () => ({ T, meta, listosA: A.listos, listosD: D.listos, fotos: Object.keys(F) }) } });
}
