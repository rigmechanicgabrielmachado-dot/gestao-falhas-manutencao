import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import WorkspaceHeader from './components/WorkspaceHeader';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Gestão da Manutenção',
  description: 'Sistema de registo e consulta de falhas industriais em equipamentos de drilling',
  manifest: '/manifest.json',
  themeColor: '#101e2b',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Manutenção',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt">
      <body className={inter.className}>
        <WorkspaceHeader />
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // Limpa e desregistra qualquer Service Worker antigo para destravar a atualização
              if ('serviceWorker' in navigator) {
                navigator.serviceWorker.getRegistrations().then(function(registrations) {
                  for(let registration of registrations) {
                    registration.unregister();
                  }
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
