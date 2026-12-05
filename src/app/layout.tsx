import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Gemini Arena — Builders & Developers Multimodal Studio',
  description:
    'Interactive multimodal benchmark & everyday AI playground comparing Gemini 3.5 Flash-Lite and Gemini 4 (Hydrogen, Neon, Carbon) across text, photo, and voice.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}
