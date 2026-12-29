import type { Texto } from './hotel';
export type Habitacion = { id: string; nombre: Texto; lema: Texto; resumen: Texto; parrafos: Texto[]; ficha: [Texto, Texto][]; comodidades: Texto[]; fotos: string[] };
const c = {
  aire: { en: 'Air conditioning', es: 'Aire acondicionado' }, vent: { en: 'Ceiling fan', es: 'Ventilador de techo' }, cafe: { en: 'Coffee maker with complimentary coffee', es: 'Cafetera con café de cortesía' },
  alm: { en: 'Hypoallergenic bed and pillows', es: 'Cama y almohadas hipoalergénicas' }, tel: { en: 'Telephone and alarm clock', es: 'Teléfono y despertador' }, esc: { en: 'Desk', es: 'Escritorio' }, tv: { en: 'Cable TV', es: 'TV con cable' },
  sec: { en: 'Hair dryer', es: 'Secador de cabello' }, mini: { en: 'Minibar', es: 'Minibar' }, caja: { en: 'Safe', es: 'Caja fuerte' }, jac: { en: 'Jacuzzi', es: 'Jacuzzi' }, hid: { en: 'Hydromassage shower', es: 'Ducha de hidromasaje' }, lav: { en: 'Twin sinks', es: 'Lavamanos doble' }, tina: { en: 'Bathtub and shower', es: 'Bañera y ducha' },
};
const f = { ocupa: { en: 'Occupancy', es: 'Ocupación' }, camas: { en: 'Beds', es: 'Camas' }, vista: { en: 'View', es: 'Vista' }, bano: { en: 'Bathroom', es: 'Baño' }, clima: { en: 'Climate', es: 'Clima' }, pisos: { en: 'Floors', es: 'Pisos' } };
export const habitaciones: Habitacion[] = [
  {
    id: 'standard-deluxe', nombre: { en: 'Standard Deluxe', es: 'Estándar Deluxe' }, lema: { en: 'Wake up to the garden.', es: 'Despierte frente al jardín.' },
    resumen: { en: 'Two queen beds or one king, polished wooden floors, and doors that open to the gardens or the pool.', es: 'Dos camas queen o una king, pisos de madera pulida y puertas que se abren al jardín o a la piscina.' },
    parrafos: [
      { en: 'Each room is decorated differently, after the colours of the tropical landscape around the house. There is ample space to work, read or simply rest.', es: 'Cada habitación tiene una decoración distinta, inspirada en los colores del paisaje tropical que rodea la casa. Hay espacio de sobra para trabajar, leer o simplemente descansar.' },
      { en: 'One king bed or two queen beds, depending on availability.', es: 'Una cama king o dos queen, según disponibilidad.' },
    ],
    ficha: [[f.ocupa, { en: '2 to 4 guests', es: 'De 2 a 4 personas' }], [f.camas, { en: 'One king or two queen', es: 'Una king o dos queen' }], [f.vista, { en: 'Pool and gardens', es: 'Piscina y jardines' }], [f.bano, c.tina], [f.clima, c.vent]],
    comodidades: [c.vent, c.tina, c.cafe, c.alm, c.esc, c.tv, c.tel, c.sec, c.caja], fotos: ['estandar-1', 'estandar-2', 'estandar-3', 'estandar-4', 'estandar-5', 'estandar-6'],
  },
  {
    id: 'suites', nombre: { en: 'Suites', es: 'Suites' }, lema: { en: 'Named after the flowers outside.', es: 'Llevan el nombre de las flores del jardín.' },
    resumen: { en: 'Orchid, Anturios and Ave de Paraíso: three suites with a king bed, a separate jacuzzi and views of the Turrialba Volcano.', es: 'Orquídeas, Anturios y Ave de Paraíso: tres suites con cama king, jacuzzi separado y vista al volcán Turrialba.' },
    parrafos: [
      { en: 'Orchid Suite, Anturios Suite and Ave de Paraíso Suite take their names from the exotic flowers in our gardens. They have a king bed, room for a day bed if you need one, and a small desk to work, read or write.', es: 'Las suites Orquídeas, Anturios y Ave de Paraíso toman su nombre de las flores exóticas de nuestros jardines. Tienen cama king, espacio para una cama de día si la necesita y un pequeño escritorio para trabajar, leer o escribir.' },
      { en: 'The bathrooms are spacious, with a separate jacuzzi for the end of a long day around Turrialba, and a hydromassage shower.', es: 'Los baños son amplios, con jacuzzi separado para cerrar un día largo por Turrialba y ducha de hidromasaje.' },
    ],
    ficha: [[f.ocupa, { en: '2 to 3 guests', es: 'De 2 a 3 personas' }], [f.camas, { en: 'King', es: 'King' }], [f.vista, { en: 'Turrialba Volcano', es: 'Volcán Turrialba' }], [f.bano, { en: 'Jacuzzi and hydromassage shower', es: 'Jacuzzi y ducha de hidromasaje' }], [f.clima, { en: 'Air conditioning and fan', es: 'Aire acondicionado y ventilador' }]],
    comodidades: [c.aire, c.vent, c.jac, c.hid, c.lav, c.mini, c.cafe, c.alm, c.esc, c.tv, c.tel, c.sec, c.caja], fotos: ['suite-1', 'suite-2', 'suite-3', 'suite-4', 'suite-5', 'suite-6'],
  },
  {
    id: 'master-suite', nombre: { en: 'Master Suite', es: 'Master Suite' }, lema: { en: 'Two floors above the royal palms.', es: 'Dos pisos sobre las palmeras reales.' },
    resumen: { en: 'A two-floor suite with its own sitting room, a jacuzzi beside the king bed and a balcony over the palm-lined entrance.', es: 'Una suite de dos pisos con sala propia, jacuzzi junto a la cama king y un balcón sobre la entrada de palmeras.' },
    parrafos: [
      { en: 'Designed like a two-floor apartment. The first floor has an elegant sitting area, a private bathroom and a balcony made for breakfast, with the foothills in front and the sound of birds all around.', es: 'Está pensada como un apartamento de dos pisos. En el primero hay una sala elegante, un baño privado y un balcón ideal para desayunar, con las colinas al frente y el canto de las aves alrededor.' },
      { en: 'On the second floor, an en-suite jacuzzi sits beside the king bed.', es: 'En el segundo piso, el jacuzzi está junto a la cama king.' },
    ],
    ficha: [[f.ocupa, { en: '2 to 3 guests', es: 'De 2 a 3 personas' }], [f.pisos, { en: 'Two', es: 'Dos' }], [f.camas, { en: 'King upstairs, sofa bed downstairs', es: 'King arriba, sofá cama abajo' }], [f.vista, { en: 'Gardens and hotel entrance', es: 'Jardines y entrada del hotel' }], [f.clima, { en: 'Air conditioning and fan', es: 'Aire acondicionado y ventilador' }]],
    comodidades: [c.aire, c.vent, { en: 'Jacuzzi beside the bed', es: 'Jacuzzi junto a la cama' }, { en: 'Private balcony', es: 'Balcón privado' }, c.mini, c.cafe, c.alm, c.esc, c.tv, c.tel, c.sec, c.caja], fotos: ['master-1', 'master-2', 'master-3', 'master-4', 'master-5', 'master-6'],
  },
];
