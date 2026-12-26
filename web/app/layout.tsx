import type { Metadata, Viewport } from 'next';
import { AuthProvider } from '@/lib/auth-context';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#06285B',
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'CampusNoa School — Connected School App',
  description:
    'One connected school app for Principals, Teachers, and Parents: attendance, fees, report cards, ID cards, and private child photos.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon-192.png',
    apple: '/icon-512.png',
  },
  appleWebApp: {
    capable: true,
    title: 'CampusNoa',
    statusBarStyle: 'default',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
