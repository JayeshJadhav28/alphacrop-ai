"use client";

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { clsx } from 'clsx';
import { useState } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { signOutUser } from '@/lib/firebase/auth';
import { Button } from '@/components/ui/Button';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = [
    { href: '/', label: '🏠 Home' },
    { href: '/dashboard', label: '🌾 Dashboard' },
    { href: '/weather', label: '☁️ Weather' },
    { href: '/disease', label: '🔍 Disease' },
    { href: '/history', label: '📋 History' },
    { href: '/recommend', label: '🤖 AlphaCrop AI' },
    { href: '/analytics', label: '📊 Analytics' },
  ];

  const handleSignOut = async () => {
    await signOutUser();
    router.push('/');
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-gray-200 bg-white/95 shadow-sm backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex flex-shrink-0 items-center gap-2">
          <span className="text-2xl">🌿</span>
          <div className="hidden sm:block">
            <span className="text-lg font-extrabold text-green-700">AlphaCrop</span>
            <span className="ml-1 text-xs text-gray-400">AI</span>
          </div>
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={clsx(
                'rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150',
                pathname === link.href
                  ? 'bg-green-100 text-green-800'
                  : 'text-gray-600 hover:bg-green-50 hover:text-green-700'
              )}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-2 rounded-lg p-1.5 transition-colors hover:bg-gray-100"
              >
                {user.photoURL ? (
                  <Image src={user.photoURL} alt="Profile" width={32} height={32} className="rounded-full border-2 border-green-400" />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-600 text-sm font-bold text-white">
                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                  </div>
                )}
                <span className="hidden text-sm text-gray-700 sm:block">{user.displayName?.split(' ')[0] || 'Farmer'}</span>
                <span className="text-xs text-gray-400">▾</span>
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-12 z-50 w-48 overflow-hidden rounded-xl border border-gray-100 bg-white shadow-xl">
                  <Link href="/profile" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50">👤 Profile</Link>
                  <Link href="/analytics" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50">📊 Analytics</Link>
                  <hr className="border-gray-100" />
                  <button onClick={() => { setMenuOpen(false); void handleSignOut(); }} className="flex w-full items-center gap-2 px-4 py-3 text-sm text-red-600 hover:bg-red-50">🚪 Sign Out</button>
                </div>
              )}
            </div>
          ) : (
            <Button variant="primary" size="sm" onClick={() => router.push('/login')}>Sign In</Button>
          )}
        </div>
      </div>

      <div className="border-t border-gray-100 md:hidden">
        <div className="flex justify-around py-1">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={clsx(
                'flex flex-col items-center rounded-lg px-3 py-2 text-xs transition-colors',
                pathname === link.href ? 'text-green-700' : 'text-gray-500'
              )}
            >
              <span className="text-lg">{link.label.split(' ')[0]}</span>
              <span className="hidden xs:block">{link.label.split(' ').slice(1).join(' ')}</span>
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
