import { defineConfig } from 'astro/config';

export default defineConfig({
  // dirección donde vive el sitio: Vercel da la suya al compilar; SITIO la cambia a mano
  site: process.env.SITIO || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://www.hotelcasaturire.com'),
  output: 'static',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'auto' },
  // direcciones del sitio anterior: nadie llega a una página rota desde Google o un correo viejo
  redirects: {
    '/our-rooms/': '/rooms/', '/food-and-drink/': '/dining/', '/packages-and-offers/': '/experiences/', '/spa/': '/wellness/', '/weddings-honeymoons/': '/celebrations/', '/executive-packages/': '/celebrations/', '/our-farm/': '/estate/', '/sustainability/': '/estate/', '/contact-us/': '/contact/',
    '/es/nuestras-habitaciones/': '/es/habitaciones/', '/es/comida-y-bebida/': '/es/gastronomia/', '/es/paquetes-y-ofertas/': '/es/experiencias/', '/es/spa/': '/es/bienestar/', '/es/bodas-y-luna-de-miel/': '/es/celebraciones/', '/es/paquetes-ejecutivos/': '/es/celebraciones/', '/es/nuestra-granja/': '/es/la-finca/', '/es/sostenibilidad/': '/es/la-finca/',
  },
});
