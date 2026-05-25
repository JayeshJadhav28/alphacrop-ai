import type { ButtonHTMLAttributes, ReactNode } from "react";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
}

export function Button({ 
  children, 
  className = "", 
  variant = 'primary',
  size = 'md',
  isLoading = false,
  loading = false,
  fullWidth = false,
  disabled = false,
  ...props 
}: ButtonProps) {
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  const variantClasses = {
    primary: 'bg-emerald-700 text-white hover:bg-emerald-800 focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2',
    secondary: 'bg-slate-200 text-slate-900 hover:bg-slate-300 focus:ring-2 focus:ring-slate-500 focus:ring-offset-2',
    outline: 'border-2 border-emerald-700 text-emerald-700 hover:bg-emerald-50 focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-2 focus:ring-red-500 focus:ring-offset-2',
    ghost: 'text-slate-700 hover:bg-slate-100 focus:ring-2 focus:ring-slate-300 focus:ring-offset-2',
  };

  return (
    <button 
      className={`rounded-lg font-semibold transition-smooth duration-200 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 ${fullWidth ? 'w-full' : ''} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`.trim()}
      disabled={disabled || isLoading || loading}
      {...((): Record<string, any> => {
        // Only forward common and safe DOM props; filter out injected or unknown attributes.
        const allowed = new Set([
          'onClick', 'type', 'id', 'name', 'title', 'value', 'form', 'tabIndex',
          'onFocus', 'onBlur', 'onMouseEnter', 'onMouseLeave', 'onKeyDown', 'onKeyUp'
        ]);
        const entries = Object.entries(props as Record<string, any>).filter(([k]) =>
          allowed.has(k) || k.startsWith('aria-') || k.startsWith('data-')
        );
        return Object.fromEntries(entries);
      })()}
    >
      {(isLoading || loading) && <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></span>}
      {children}
    </button>
  );
}
