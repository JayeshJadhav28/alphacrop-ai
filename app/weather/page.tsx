import type { Metadata } from 'next';
import WeatherDashboard from '@/components/weather/WeatherDashboard';

export const metadata: Metadata = {
  title: 'Weather | AlphaCrop AI',
  description: 'Real-time weather forecasts and agricultural weather insights for Indian farmers.',
};

export default function WeatherPage() {
  return <WeatherDashboard />;
}