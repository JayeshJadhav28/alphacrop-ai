import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <div className="mb-4 text-7xl">🌱</div>
        <h1 className="mb-2 text-4xl font-extrabold text-gray-900">404</h1>
        <p className="mb-3 text-xl font-semibold text-gray-700">Page not found</p>
        <p className="mb-8 text-gray-400">This page doesn&apos;t exist yet — like a crop that hasn&apos;t been planted!</p>
        <div className="flex justify-center gap-3">
          <Link href="/"><Button variant="primary">🏠 Back to Home</Button></Link>
          <Link href="/dashboard"><Button variant="outline">🌾 Go to Dashboard</Button></Link>
        </div>
      </div>
    </div>
  );
}