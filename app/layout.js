import './globals.css';
import { ThemeSync } from '../components/ui';
import { AppProviders } from '../components/providers';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';

export const metadata = { title: 'Rectificaciones FISI · UNMSM', description: 'Seguimiento de rectificaciones de matrícula' };
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#173e5f' };

export default function RootLayout({ children }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body><AppRouterCacheProvider options={{ enableCssLayer: true }}><AppProviders><ThemeSync />{children}</AppProviders></AppRouterCacheProvider></body>
    </html>
  );
}
