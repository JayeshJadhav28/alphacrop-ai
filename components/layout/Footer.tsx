import Link from 'next/link';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-gray-200 bg-white/80 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 grid gap-8 md:grid-cols-4">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="text-xl">🌾</span>
              <span className="font-bold text-emerald-900">AlphaCrop AI</span>
            </div>
            <p className="text-sm text-slate-600">Predict. Recommend. Grow.</p>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-semibold text-slate-900">Product</h4>
            <div className="space-y-2 text-sm text-slate-600">
              <Link href="/dashboard" className="block hover:text-emerald-700">Dashboard</Link>
              <Link href="/analytics" className="block hover:text-emerald-700">Analytics</Link>
              <Link href="/history" className="block hover:text-emerald-700">History</Link>
            </div>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-semibold text-slate-900">Company</h4>
            <div className="space-y-2 text-sm text-slate-600">
              <Link href="/" className="block hover:text-emerald-700">About</Link>
              <Link href="/" className="block hover:text-emerald-700">Blog</Link>
              <Link href="/" className="block hover:text-emerald-700">Contact</Link>
            </div>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-semibold text-slate-900">Legal</h4>
            <div className="space-y-2 text-sm text-slate-600">
              <Link href="/" className="block hover:text-emerald-700">Privacy</Link>
              <Link href="/" className="block hover:text-emerald-700">Terms</Link>
            </div>
          </div>
        </div>
        <div className="border-t border-gray-200 pt-6 text-center text-sm text-slate-600">
          <p>© 2026 AlphaCrop AI. Powered by intelligent farming solutions.</p>
        </div>
      </div>
    </footer>
  );
}
