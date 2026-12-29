import type { Metadata, Viewport } from 'next';
import { Inter, Montserrat } from 'next/font/google';
import { AuthProvider } from '@/lib/auth-context';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['700'],
  variable: '--font-montserrat',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#0B2545',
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
    <html lang="en" className={`${inter.variable} ${montserrat.variable}`}>
      <body className="font-sans antialiased bg-[#F2F6F9] text-[#0B2545]">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
