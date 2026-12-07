export default function manifest() {
  return {
    name: 'FISI App · Rectificaciones',
    short_name: 'FISI App',
    description: 'Seguimiento de rectificaciones de matrícula FISI–UNMSM',
    start_url: '/',
    display: 'standalone',
    background_color: '#f6f7fb',
    theme_color: '#4e52d2',
    lang: 'es-PE',
    icons: [{ src:'/icon.svg', sizes:'any', type:'image/svg+xml', purpose:'any maskable' }],
  };
}
