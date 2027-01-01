import React, { useEffect } from 'react';
import { X, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`rounded-2xl bg-white border border-[#EAE1DA]/90 shadow-soft ${className}`}
  >
    {children}
  </div>
);

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ title, subtitle, action }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6">
    <div className="min-w-0">
      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#322938] tracking-[-0.015em] leading-tight">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-1.5 text-sm text-[#6C5F73] max-w-2xl leading-relaxed">{subtitle}</p>
      )}
    </div>
    {action && <div className="flex flex-wrap items-center gap-2 shrink-0">{action}</div>}
  </div>
);

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'soft' | 'danger' | 'ghost';
    size?: 'sm' | 'md';
  }
> = ({ variant = 'primary', size = 'md', className = '', type = 'button', ...props }) => {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-150 active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0';
  const sizes = {
    sm: 'px-3 py-1.5 text-xs min-h-[36px]',
    md: 'px-4 py-2 text-sm min-h-[42px]',
  };
  const variants = {
    primary: 'bg-[#766181] text-white hover:bg-[#5B456A] shadow-xs',
    secondary: 'bg-white border border-[#E2D8D0] text-[#322938] hover:bg-[#FAF6F2] hover:border-[#D6C7BC]',
    soft: 'bg-[#EFEAF7] text-[#4E3E57] hover:bg-[#E1D7F0]',
    danger: 'bg-[#B94A60] text-white hover:bg-[#96364A]',
    ghost: 'text-[#6C5F73] hover:bg-[#EFEAF7]/70 hover:text-[#322938]',
  };
  return (
    <button
      type={type}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    />
  );
};

export const Field: React.FC<{
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}> = ({ label, required, hint, children }) => (
  <label className="block space-y-1.5">
    <span className="block text-xs font-medium text-[#4E3E57]">
      {label}
      {required && <span className="text-[#B94A60] ml-0.5">*</span>}
    </span>
    {children}
    {hint && <span className="block text-[11px] text-[#6C5F73]">{hint}</span>}
  </label>
);

export const inputCls =
  'w-full rounded-xl border border-[#E2D8D0] bg-white px-3.5 py-2.5 text-sm text-[#322938] placeholder:text-[#A497AC] focus:border-[#8D78B8] focus:outline-none focus:ring-2 focus:ring-[#B7A6D9]/25 transition-colors';

export const selectCls =
  'w-full rounded-xl border border-[#E2D8D0] bg-white px-3 py-2.5 text-sm text-[#322938] focus:border-[#8D78B8] focus:outline-none focus:ring-2 focus:ring-[#B7A6D9]/25 transition-colors';

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, size = 'md', children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const widths = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
    xl: 'max-w-5xl',
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#322938]/40 backdrop-blur-[2px] p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${widths[size]} my-auto rounded-2xl bg-[#FFFDFB] border border-[#EAE1DA] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#EAE1DA] px-6 py-4 shrink-0 bg-white">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-semibold text-[#322938]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-[#6C5F73]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-[#6C5F73] hover:bg-[#EFEAF7] hover:text-[#322938] transition-colors cursor-pointer shrink-0"
            aria-label="Tutup dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}> = ({ open, title, message, confirmLabel = 'Ya, Hapus', onConfirm, onCancel, loading }) => (
  <Modal open={open} onClose={onCancel} title={title} size="sm">
    <div className="flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FAF0F4] text-[#B94A60]">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <p className="text-sm text-[#6C5F73] leading-relaxed pt-1">{message}</p>
    </div>
    <div className="mt-6 flex items-center justify-end gap-2">
      <Button variant="secondary" onClick={onCancel} disabled={loading}>
        Batal
      </Button>
      <Button variant="danger" onClick={onConfirm} disabled={loading}>
        {loading ? 'Memproses...' : confirmLabel}
      </Button>
    </div>
  </Modal>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}> = ({ title, description, icon, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD4CC] bg-[#FFFDFB] px-6 py-12 text-center">
    {icon && (
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFEAF7] text-[#766181]">
        {icon}
      </div>
    )}
    <h3 className="font-display text-lg font-semibold text-[#322938]">{title}</h3>
    <p className="mt-1.5 text-sm text-[#6C5F73] max-w-md leading-relaxed">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const SkeletonRows: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div className="space-y-3 animate-pulse">
    {Array.from({ length: rows }).map((_, idx) => (
      <div key={idx} className="h-14 rounded-xl bg-[#F3ECE6]/80" />
    ))}
  </div>
);

export const StatusLabel: React.FC<{
  label: string;
  tone?: 'lavender' | 'green' | 'amber' | 'rose' | 'blue' | 'muted';
}> = ({ label, tone = 'muted' }) => {
  const colors = {
    lavender: 'text-[#5F4B8B]',
    green: 'text-[#21704B]',
    amber: 'text-[#9A630C]',
    rose: 'text-[#A8384F]',
    blue: 'text-[#2B6488]',
    muted: 'text-[#6C5F73]',
  };
  return <span className={`text-xs font-semibold ${colors[tone]}`}>{label}</span>;
};

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

export const ToastStack: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="no-print fixed top-4 right-4 z-[120] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-lg bg-white ${
            t.type === 'success'
              ? 'border-[#C6DFD2] text-[#21593D]'
              : t.type === 'error'
                ? 'border-[#EAC5CE] text-[#8E2B41]'
                : 'border-[#D9CEE9] text-[#4E3E57]'
          }`}
        >
          {t.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
          ) : t.type === 'error' ? (
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          ) : (
            <Info className="h-4 w-4 mt-0.5 shrink-0" />
          )}
          <span className="flex-1 text-xs leading-relaxed font-medium">{t.text}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="text-current opacity-60 hover:opacity-100 cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};

export const Avatar: React.FC<{
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}> = ({ src, name, size = 'md' }) => {
  const sizes = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-base',
    xl: 'h-20 w-20 text-xl',
  };
  const initials = (name || 'B')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        className={`${sizes[size]} rounded-full object-cover border border-[#EAE1DA] shrink-0 bg-[#EFEAF7]`}
      />
    );
  }
  return (
    <div
      className={`${sizes[size]} rounded-full bg-gradient-to-br from-[#EFEAF7] to-[#FAF0F4] border border-[#E2D8D0] text-[#5B486B] font-display font-semibold flex items-center justify-center shrink-0`}
    >
      {initials}
    </div>
  );
};
