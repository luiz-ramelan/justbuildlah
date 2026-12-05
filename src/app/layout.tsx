import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Gemini Arena — Multimodal Model Right-Sizing & Eval Studio',
  description:
    'Interactive multimodal benchmark & right-sizing studio comparing Gemini 3.5 Flash-Lite and Gemini 4 (Hydrogen, Neon, Carbon) across text, image, and native voice.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased selection:bg-indigo-500/30 selection:text-indigo-100">
        {children}
      </body>
    </html>
  );
}
