// Textos comunes de la interfaz en los dos idiomas.
import type { Texto } from './hotel';
export const ui = {
  saltar: { en: 'Skip to content', es: 'Ir al contenido' },
  menu: { en: 'Menu', es: 'Menú' }, cerrar: { en: 'Close', es: 'Cerrar' },
  principal: { en: 'Main navigation', es: 'Navegación principal' },
  idioma: { en: 'Language', es: 'Idioma' },
  reservar: { en: 'Book your stay', es: 'Reservar estadía' },
  lugar: { en: 'Hotel in Turrialba', es: 'Hotel en Turrialba' },
  // panel de reserva
  fechas: { en: 'Choose your dates', es: 'Elija sus fechas' },
  entrada: { en: 'Arrival', es: 'Llegada' }, salida: { en: 'Departure', es: 'Salida' },
  sinFecha: { en: 'Select a date', es: 'Elija un día' },
  adultos: { en: 'Adults', es: 'Adultos' }, ninos: { en: 'Children', es: 'Niños' },
  menos: { en: 'Remove one', es: 'Quitar uno' }, mas: { en: 'Add one', es: 'Agregar uno' },
  edad: { en: 'Age of child', es: 'Edad del niño o niña' }, bebe: { en: 'Under 1', es: 'Menos de 1' },
  mesAnterior: { en: 'Previous month', es: 'Mes anterior' }, mesSiguiente: { en: 'Next month', es: 'Mes siguiente' },
  noche: { en: 'night', es: 'noche' }, noches: { en: 'nights', es: 'noches' },
  ver: { en: 'See rooms and rates', es: 'Ver habitaciones y tarifas' },
  motor: { en: 'Availability, rates and payment are handled by the hotel’s booking system, which opens in a new tab.', es: 'La disponibilidad, las tarifas y el pago se manejan en el sistema de reservas del hotel, que se abre en otra pestaña.' },
  faltan: { en: 'Choose an arrival and a departure date first.', es: 'Elija primero el día de llegada y el de salida.' },
  ayuda: { en: 'Prefer to talk to someone?', es: '¿Prefiere hablar con alguien?' },
  incluye: { en: 'The regular rate includes', es: 'La tarifa regular incluye' },
  // ayuda flotante
  hablar: { en: 'Talk to the hotel', es: 'Hablar con el hotel' },
  llamarReservas: { en: 'Call reservations', es: 'Llamar a reservas' }, llamarHotel: { en: 'Call the front desk', es: 'Llamar a recepción' },
  escribir: { en: 'Write an email', es: 'Escribir un correo' },
  saludo: { en: 'Hello, Casa Turire. I would like to ask about a stay.', es: 'Hola, Casa Turire. Quisiera consultar por una estadía.' },
  consultar: { en: 'Ask about availability', es: 'Consultar disponibilidad' },
  // pie
  contacto: { en: 'Contact', es: 'Contacto' }, descubrir: { en: 'Discover', es: 'Descubrir' }, seguir: { en: 'Follow', es: 'Seguir' }, documentos: { en: 'Menus (PDF)', es: 'Menús (PDF)' },
  recepcion: { en: 'Front desk', es: 'Recepción' }, reservas: { en: 'Reservations', es: 'Reservas' },
  nueva: { en: '(opens in a new tab)', es: '(se abre en otra pestaña)' },
  descargar: { en: 'Download', es: 'Descargar' },
  anterior: { en: 'Previous', es: 'Anterior' }, siguiente: { en: 'Next', es: 'Siguiente' },
  foto: { en: 'Photo', es: 'Foto' }, de: { en: 'of', es: 'de' },
  impuestos: { en: 'Prices in US dollars, taxes included.', es: 'Precios en dólares, impuestos incluidos.' },
} satisfies Record<string, Texto>;
export const tarifaIncluye: Texto[] = [
  { en: 'À la carte breakfast', es: 'Desayuno a la carta' }, { en: 'Welcome cocktail and snack', es: 'Cóctel y bocadillo de bienvenida' }, { en: 'Purified water', es: 'Agua purificada' },
  { en: 'WiFi and secure parking', es: 'WiFi y parqueo seguro' }, { en: 'Pool and gardens', es: 'Piscina y zonas verdes' },
];
