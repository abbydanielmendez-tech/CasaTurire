// Desplazamiento suave con la rueda; se apaga si la persona pidió menos movimiento
import Lenis from 'lenis';
export const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches; let lenis: Lenis | null = null;
export function suave() { if (quieto || lenis) return; lenis = new Lenis({ lerp: .1, wheelMultiplier: .95, anchors: { offset: -80 }, prevent: (n) => !!n.closest('dialog, [data-rueda-libre]') }); const f = (t: number) => { lenis!.raf(t); requestAnimationFrame(f); }; requestAnimationFrame(f); }
export const irA = (y: number | HTMLElement, duration = 1.2) => { if (lenis) lenis.scrollTo(y, { duration, force: true, easing: (t) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2 }); else if (typeof y === 'number') scrollTo(0, y); else y.scrollIntoView(); };
export const frenar = (si: boolean) => { if (si) lenis?.stop(); else lenis?.start(); };
