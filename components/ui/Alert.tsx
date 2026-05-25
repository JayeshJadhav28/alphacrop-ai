import type { ReactNode } from "react";

export interface AlertProps {
  children: ReactNode;
  variant?: 'info' | 'warning' | 'error' | 'success';
  type?: 'info' | 'warning' | 'error' | 'success';
  title?: string;
  onClose?: () => void;
}

export function Alert({ children, variant, type, title, onClose }: AlertProps) {
  const resolvedVariant = variant ?? type ?? 'warning';
  const variantClasses = {
    info: {
      container: 'rounded-xl border border-blue-200 bg-blue-50 p-4',
      title: 'text-blue-900',
      text: 'text-blue-800',
      icon: 'ℹ️',
    },
    warning: {
      container: 'rounded-xl border border-amber-200 bg-amber-50 p-4',
      title: 'text-amber-900',
      text: 'text-amber-800',
      icon: '⚠️',
    },
    error: {
      container: 'rounded-xl border border-red-200 bg-red-50 p-4',
      title: 'text-red-900',
      text: 'text-red-800',
      icon: '❌',
    },
    success: {
      container: 'rounded-xl border border-emerald-200 bg-emerald-50 p-4',
      title: 'text-emerald-900',
      text: 'text-emerald-800',
      icon: '✓',
    },
  };

  const styles = variantClasses[resolvedVariant];

  return (
    <div className={`flex items-start gap-3 ${styles.container}`}>
      <span className="mt-0.5 text-lg">{styles.icon}</span>
      <div className="flex-1">
        {title && <h3 className={`font-semibold ${styles.title} mb-1`}>{title}</h3>}
        <div className={`text-sm ${styles.text}`}>{children}</div>
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className="ml-2 text-gray-400 hover:text-gray-600 transition-smooth"
          aria-label="Close alert"
        >
          ✕
        </button>
      )}
    </div>
  );
}
