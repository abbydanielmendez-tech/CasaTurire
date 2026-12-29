// Una serie de cuadros: guarda los archivos comprimidos y solo decodifica los que están cerca del que se ve.
export class Serie {
  private blobs: (Blob | null)[]; private mapas = new Map<number, ImageBitmap>(); private pidiendo = new Set<number>(); private cola: number[] = []; private empezada = false; listos = 0;
  constructor(private carpeta: string, public n: number, private aviso: () => void, private cerca = 7) { this.blobs = Array(n).fill(null); }
  private url = (i: number) => `${this.carpeta}/${String(i).padStart(3, '0')}.webp`;
  // Primero uno de cada ocho, luego los intermedios: así siempre hay algo que mostrar
  cargar() { if (this.empezada) return; this.empezada = true; const v = new Set<number>(); for (const p of [8, 4, 2, 1]) for (let i = 0; i < this.n; i += p) v.add(i); v.add(this.n - 1); this.cola = [...v]; for (let k = 0; k < 6; k++) void this.tirar(); }
  private async tirar() { for (let i = this.cola.shift(); i !== undefined; i = this.cola.shift()) { try { const r = await fetch(this.url(i)); if (r.ok) { this.blobs[i] = await r.blob(); this.listos++; if (this.listos < 14 || this.listos === this.n) this.aviso(); } } catch { /* sin red: se usa el cuadro vecino */ } } }
  private decodificar(i: number) { const b = this.blobs[i]; if (!b || this.mapas.has(i) || this.pidiendo.has(i)) return; this.pidiendo.add(i); createImageBitmap(b).then((m) => { this.mapas.set(i, m); this.pidiendo.delete(i); this.aviso(); }, () => this.pidiendo.delete(i)); }
  // Devuelve el cuadro pedido o el más cercano ya decodificado
  en(i: number, sentido = 1): [number, ImageBitmap] | null {
    i = Math.max(0, Math.min(this.n - 1, i)); for (let k = 0; k <= this.cerca; k++) { this.decodificar(Math.min(this.n - 1, Math.max(0, i + k * sentido))); if (k < 3) this.decodificar(Math.max(0, Math.min(this.n - 1, i - k * sentido))); }
    if (!this.blobs[i]) for (let k = 1; k < 9; k++) for (const j of [i - k, i + k]) if (this.blobs[j]) this.decodificar(j);
    for (const j of this.mapas.keys()) if (Math.abs(j - i) > this.cerca + 6) { this.mapas.get(j)!.close(); this.mapas.delete(j); }
    let m = -1; for (const j of this.mapas.keys()) if (m < 0 || Math.abs(j - i) < Math.abs(m - i)) m = j; return m < 0 ? null : [m, this.mapas.get(m)!];
  }
}
