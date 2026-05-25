"use client";

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { clsx } from 'clsx';
import { useAuth } from '@/components/auth/AuthProvider';
import { signOutUser } from '@/lib/firebase/auth';

const dashboardLinks = [
  { href: '/dashboard', label: 'Overview', icon: '🌾' },
  { href: '/mandi-prices', label: 'Mandi Prices', icon: '🏪' },
  /*{ href: '/analytics', label: 'Analytics', icon: '📊' },*/
  { href: '/disease', label: 'Disease Detection', icon: '🔍' },
  { href: '/weather', label: 'Weather', icon: '☁️' },
  /*{ href: '/history', label: 'History', icon: '📋' },*/
  { href: '/recommend', label: 'AlphaChat', icon: '🤖' },
  { href: '/agent', label: 'AI Agent', icon: '🧠' },
  { href: '/profile', label: 'Profile', icon: '👤' },
] as const;

export function DashboardSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();

  const handleSignOut = async () => {
    await signOutUser();
    router.push('/');
  };

  return (
    <aside className="border-b border-emerald-100 bg-white/95 backdrop-blur-sm lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:border-b-0 lg:border-r lg:border-emerald-100">
      <div className="flex h-full flex-col px-4 py-4 sm:px-6 lg:px-5 lg:py-6">
        <Link href="/dashboard" className="flex items-center gap-3 pb-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-xl text-white shadow-lg shadow-emerald-200">
            🌿
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">AlphaCrop AI</p>
            <p className="text-sm font-medium text-slate-500">Farmer dashboard</p>
          </div>
        </Link>

        <nav className="flex gap-2 overflow-x-auto pb-4 lg:flex-col lg:overflow-visible lg:pb-0">
          {dashboardLinks.map((link) => {
            const active = pathname === link.href;

            return (
              <Link
                key={link.href}
                href={link.href}
                className={clsx(
                  'flex min-w-fit items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-all duration-200 lg:w-full',
                  active
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200'
                    : 'bg-emerald-50/70 text-slate-700 hover:bg-emerald-100 hover:text-emerald-900'
                )}
              >
                <span className="text-lg">{link.icon}</span>
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto hidden rounded-3xl bg-gradient-to-br from-emerald-600 to-emerald-700 p-4 text-white lg:block">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-100">Signed in as</p>
          <div className="mt-4 flex items-center gap-3">
            {user?.photoURL ? (
              <Image src={user.photoURL} alt="Profile" width={44} height={44} className="rounded-full border-2 border-white/30" />
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-lg font-bold text-white">
                {(user?.displayName || user?.email || 'F')[0].toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user?.displayName || 'Farmer'}</p>
              <p className="truncate text-xs text-emerald-100">{user?.email || 'Manage your farm insights'}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="mt-4 w-full rounded-2xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
          >
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}