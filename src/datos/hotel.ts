// Datos del hotel: un solo lugar para teléfonos, correos, enlaces y rutas.
export type Idioma = 'en' | 'es';
export type Texto = { en: string; es: string };
export const idiomas: Idioma[] = ['en', 'es'];

export const hotel = {
  nombre: 'Casa Turire',
  sitio: import.meta.env.SITE.replace(/\/$/, ''), // sale de «site» en astro.config.mjs
  publicada: false, // en «true» se quita el noindex de todas las páginas
  telefonoHotel: ['+50625311111', '(506) 2531-1111'],
  telefonoReservas: ['+50622906040', '(506) 2290-6040'],
  whatsapp: [['50686511070', '(506) 8651-1070'], ['50687713164', '(506) 8771-3164']],
  correoReservas: 'reservaciones@gpr.cr',
  correoInfo: 'info@hotelcasaturire.com',
  correoSpa: 'spa@hotelcasaturire.com',
  instagram: 'https://www.instagram.com/casaturire/',
  facebook: 'https://www.facebook.com/casaturire',
  youtube: 'https://www.youtube.com/user/HotelCasaTurireCR',
  tripadvisor: 'https://www.tripadvisor.com/Hotel_Review-g309234-d301452-Reviews-Hotel_Casa_Turire-Turrialba_Province_of_Cartago.html',
  mapa: 'https://www.google.com/maps/search/?api=1&query=Hotel+Casa+Turire+Turrialba+Costa+Rica',
  comoLlegar: 'https://www.google.com/maps/dir/?api=1&destination=Hotel+Casa+Turire+Turrialba+Costa+Rica',
  video: '706550680', // Vimeo del hotel
} as const;

// Motor de reservas original del hotel (Orbe Booking). Las fechas van en AAAA-MM-DD.
const MOTOR = 'https://reservations.orbebooking.com/Search/SearchAvailability/cturire';
export function reservar(l: Idioma, d?: { entrada: string; salida: string; adultos: number; edades?: number[] }) {
  if (!d) return `${MOTOR}/${l}/undefined/undefined/2/0`;
  const e = d.edades ?? [];
  return `${MOTOR}/${l}/${d.entrada}/${d.salida}/${d.adultos}/${e.length}${e.length ? `/false/false/false/false/${e.join(',')}` : ''}`;
}
export const whatsapp = (texto: string, n = 0) => `https://wa.me/${hotel.whatsapp[n][0]}?text=${encodeURIComponent(texto)}`;
export const correo = (asunto: string, a: string = hotel.correoReservas) => `mailto:${a}?subject=${encodeURIComponent(asunto)}`;

export type Pagina = 'inicio' | 'habitaciones' | 'gastronomia' | 'experiencias' | 'bienestar' | 'celebraciones' | 'finca' | 'galeria' | 'contacto';
export const rutas: Record<Pagina, Texto> = {
  inicio: { en: '/', es: '/es/' },
  habitaciones: { en: '/rooms/', es: '/es/habitaciones/' },
  gastronomia: { en: '/dining/', es: '/es/gastronomia/' },
  experiencias: { en: '/experiences/', es: '/es/experiencias/' },
  bienestar: { en: '/wellness/', es: '/es/bienestar/' },
  celebraciones: { en: '/celebrations/', es: '/es/celebraciones/' },
  finca: { en: '/estate/', es: '/es/la-finca/' },
  galeria: { en: '/gallery/', es: '/es/galeria/' },
  contacto: { en: '/contact/', es: '/es/contacto/' },
};
export const nombres: Record<Pagina, Texto> = {
  inicio: { en: 'Home', es: 'Inicio' },
  habitaciones: { en: 'Rooms', es: 'Habitaciones' },
  gastronomia: { en: 'Dining', es: 'Gastronomía' },
  experiencias: { en: 'Experiences', es: 'Experiencias' },
  bienestar: { en: 'Wellness', es: 'Bienestar' },
  celebraciones: { en: 'Celebrations', es: 'Celebraciones' },
  finca: { en: 'The estate', es: 'La finca' },
  galeria: { en: 'Gallery', es: 'Galería' },
  contacto: { en: 'Contact', es: 'Contacto' },
};
