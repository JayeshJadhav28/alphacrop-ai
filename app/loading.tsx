import { Spinner } from '@/components/ui/Spinner';

export default function GlobalLoading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4">
      <Spinner size="lg" />
      <p className="animate-pulse text-gray-500">🌿 Loading AlphaCrop AI...</p>
    </div>
  );
}