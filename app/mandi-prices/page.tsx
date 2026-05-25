import MandiPriceSection from '@/components/dashboard/MandiPriceSection';
import { PageShell } from '@/components/layout/PageShell';

export default function MandiPricesPage() {
  return (
    <PageShell
      eyebrow="Market Intelligence"
      title="Mandi Prices"
      description="Browse live Agmarknet mandi prices by state and commodity. Use this page when you want market rates without opening the full dashboard."
    >
      <MandiPriceSection />
    </PageShell>
  );
}