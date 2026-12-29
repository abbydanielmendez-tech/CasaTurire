import { hotel } from '../datos/hotel';
export const GET = () => new Response(hotel.publicada ? `User-agent: *\nAllow: /\n\nSitemap: ${hotel.sitio}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
