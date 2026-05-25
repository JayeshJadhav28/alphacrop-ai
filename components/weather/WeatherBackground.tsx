"use client";

import { ReactNode, useEffect, useRef } from 'react';
import type { WeatherThemeType } from '@/types/weather';

interface WeatherBackgroundProps {
  weatherType: WeatherThemeType;
  children: ReactNode;
}

const GRADIENT_MAP: Record<WeatherThemeType, string> = {
  sunny: 'from-amber-400 via-orange-300 to-sky-400',
  clear: 'from-sky-400 via-blue-500 to-indigo-600',
  cloudy: 'from-slate-400 via-gray-500 to-slate-700',
  rainy: 'from-blue-700 via-blue-800 to-slate-900',
  stormy: 'from-slate-800 via-gray-900 to-black',
  snowy: 'from-sky-100 via-blue-200 to-indigo-300',
  misty: 'from-gray-300 via-slate-300 to-gray-400',
};

export function getWeatherType(condition: string): WeatherThemeType {
  const c = condition.toLowerCase();
  if (c.includes('thunder') || c.includes('storm')) return 'stormy';
  if (c.includes('rain') || c.includes('drizzle') || c.includes('shower')) return 'rainy';
  if (c.includes('snow') || c.includes('blizzard')) return 'snowy';
  if (c.includes('fog') || c.includes('mist') || c.includes('haze')) return 'misty';
  if (c.includes('cloud') || c.includes('overcast')) return 'cloudy';
  if (c.includes('sun') || c.includes('clear')) return 'sunny';
  return 'clear';
}

export default function WeatherBackground({ weatherType, children }: WeatherBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };

    resize();
    window.addEventListener('resize', resize);

    if (!['rainy', 'snowy', 'stormy'].includes(weatherType)) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return () => window.removeEventListener('resize', resize);
    }

    const count = weatherType === 'rainy' ? 72 : weatherType === 'stormy' ? 56 : 44;
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      speed: weatherType === 'snowy' ? Math.random() * 2 + 1 : Math.random() * 10 + 5,
      length: weatherType !== 'snowy' ? Math.random() * 15 + 10 : undefined,
      size: weatherType === 'snowy' ? Math.random() * 3 + 1 : undefined,
      drift: weatherType === 'snowy' ? Math.random() * 2 - 1 : undefined,
      opacity: Math.random() * 0.6 + 0.2,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((particle) => {
        ctx.save();
        ctx.globalAlpha = particle.opacity;
        if (weatherType === 'snowy') {
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.size!, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = weatherType === 'stormy' ? 'rgba(100,149,237,0.7)' : 'rgba(174,194,224,0.7)';
          ctx.lineWidth = weatherType === 'stormy' ? 2 : 1;
          ctx.beginPath();
          ctx.moveTo(particle.x, particle.y);
          ctx.lineTo(particle.x, particle.y + particle.length!);
          ctx.stroke();
        }
        ctx.restore();
        particle.y += particle.speed;
        if (particle.drift) particle.x += particle.drift;
        if (particle.y > canvas.height + 20) {
          particle.y = -20;
          particle.x = Math.random() * canvas.width;
        }
      });
      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [weatherType]);

  return (
    <div className={`relative min-h-screen bg-gradient-to-br ${GRADIENT_MAP[weatherType]} transition-all duration-1000`}>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 h-full w-full" />
      {(weatherType === 'sunny' || weatherType === 'clear') && (
        <div className="pointer-events-none absolute right-12 top-12 z-0 h-20 w-20 animate-pulse rounded-full bg-gradient-radial from-yellow-300 to-amber-400 shadow-[0_0_60px_20px_rgba(251,191,36,0.4)]" />
      )}
      {weatherType === 'stormy' && <div className="pointer-events-none absolute inset-0 z-0 animate-ping rounded-none bg-white/5" style={{ animationDuration: '4s' }} />}
      <div className="relative z-10">{children}</div>
    </div>
  );
}