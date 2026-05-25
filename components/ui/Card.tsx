import type { ReactNode } from "react";

export interface CardProps {
  children: ReactNode;
  className?: string;
  variant?: 'default' | 'elevated' | 'glass';
  padding?: 'sm' | 'md' | 'lg' | 'none';
}

export function Card({ children, className = "", variant = 'default', padding = 'md' }: CardProps) {
  const variantClasses = {
    default: 'rounded-2xl border border-emerald-100 bg-white/80 backdrop-blur-sm shadow-md hover:shadow-lg transition-smooth',
    elevated: 'rounded-2xl bg-white/95 backdrop-blur-sm shadow-lg hover:shadow-2xl transition-smooth border border-emerald-50',
    glass: 'rounded-2xl bg-white/40 backdrop-blur-xl shadow-sm border border-white/20 hover:shadow-md transition-smooth',
  };

  const paddingClasses = {
    sm: 'p-3',
    md: 'p-6',
    lg: 'p-8',
    none: 'p-0',
  };

  return (
    <div className={`${variantClasses[variant]} ${paddingClasses[padding]} ${className}`.trim()}>
      {children}
    </div>
  );
}
