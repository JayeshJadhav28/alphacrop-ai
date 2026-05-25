import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';

interface PageShellProps {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  actions?: ReactNode;
}

export function PageShell({ eyebrow, title, description, children, actions }: PageShellProps) {
  return (
    <main className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-green-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <Card variant="elevated" padding="lg" className="border-emerald-100 bg-white/90">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
                {eyebrow}
              </p>
              <h1 className="mt-2 text-2xl font-extrabold text-gray-900 sm:text-3xl">
                {title}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-gray-500">
                {description}
              </p>
            </div>
            {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
          </div>
        </Card>

        {children}
      </div>
    </main>
  );
}