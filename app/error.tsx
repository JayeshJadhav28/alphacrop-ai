'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void; }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <div className="mb-4 text-7xl">🌩️</div>
        <h2 className="mb-3 text-2xl font-bold text-gray-900">Something went wrong</h2>
        <p className="mb-6 text-sm text-gray-500">{error.message || 'An unexpected error occurred. Please try again.'}</p>
        <div className="flex justify-center gap-3">
          <Button onClick={reset} variant="primary">🔄 Try Again</Button>
          <Button variant="outline" onClick={() => (window.location.href = '/')}>🏠 Go Home</Button>
        </div>
      </div>
    </div>
  );
}