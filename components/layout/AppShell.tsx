"use client";

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Footer } from '@/components/layout/Footer';
import { DashboardSidebar } from '@/components/layout/DashboardSidebar';

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const hasSideNav =
    pathname.startsWith('/analytics') ||
    pathname.startsWith('/history') ||
    pathname.startsWith('/recommend') ||
    pathname.startsWith('/profile');

  if (hasSideNav) {
    return (
      <div className="flex min-h-screen flex-col bg-gradient-to-br from-emerald-50 via-white to-green-50 lg:flex-row">
        <DashboardSidebar />
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    );
  }

  return (
    <>
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}