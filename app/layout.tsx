import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { AppShell } from '@/components/layout/AppShell';

export const metadata: Metadata = {
  title: {
    default: 'AlphaCrop AI - Predict. Recommend. Grow.',
    template: '%s | AlphaCrop AI',
  },
  description: 'AI-powered crop recommendation platform leveraging weather, soil, and market intelligence for optimal agricultural decisions.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <meta name="theme-color" content="#1a5d3a" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='75' font-size='75' font-weight='bold' fill='%231a5d3a'>🌾</text></svg>" />
      </head>
      <body className="flex min-h-screen flex-col bg-gradient-to-br from-emerald-50 via-white to-green-50 text-slate-900">
        <AuthProvider>
          <AppShell>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
