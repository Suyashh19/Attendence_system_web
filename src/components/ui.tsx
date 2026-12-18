import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { initials, statusTone } from '../theme';

// Small building blocks, matching the mobile app's components of the same names.

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'dangerSoft' | 'ghost';

// primary: the one main action on a screen. secondary/outline/ghost: everything else.
const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-white shadow-glow',
  secondary: 'bg-light-primaryBg text-primary',
  outline: 'bg-light-card border border-light-border text-light-text',
  danger: 'bg-danger text-white',
  dangerSoft: 'bg-danger-bg text-danger',
  ghost: 'bg-transparent text-primary',
};

const SIZES = {
  sm: { box: 'h-11 px-4 rounded-xl text-sm', icon: 16 },
  md: { box: 'h-[52px] px-6 rounded-2xl text-base', icon: 18 },
};

interface ButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'title'> {
  title: string;
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  loading?: boolean;
  icon?: LucideIcon;
}

export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  icon: Icon,
  className = '',
  type = 'button',
  ...rest
}: ButtonProps) {
  const s = SIZES[size];
  const inactive = disabled || loading;
  return (
    <button
      type={type}
      disabled={inactive}
      aria-busy={loading}
      className={`tap flex items-center justify-center font-bold ${VARIANTS[variant]} ${s.box} ${
        inactive ? 'opacity-55 shadow-none' : ''
      } ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader2 size={20} className="animate-spin" />
      ) : (
        <>
          {Icon && <Icon size={s.icon} className="mr-2 shrink-0" />}
          {title}
        </>
      )}
    </button>
  );
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: LucideIcon;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, icon: Icon, error, className = '', id, type, onFocus, onBlur, ...rest },
  ref
) {
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState(false);
  const isPassword = type === 'password';
  const inputId = id ?? (label ? `input-${label.replace(/\s+/g, '-').toLowerCase()}` : undefined);
  const iconTone = error ? 'text-danger' : focused ? 'text-primary' : 'text-light-subtle';
  const borderTone = error ? 'border-danger' : focused ? 'border-primary' : 'border-light-border';

  return (
    <div className={`mb-4 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="block text-light-text font-semibold mb-2 ml-1 text-[13px]">
          {label}
        </label>
      )}
      <div
        className={`flex items-center border-[1.5px] rounded-2xl px-4 h-14 transition-colors ${
          focused ? 'bg-light-card' : 'bg-light'
        } ${borderTone}`}
      >
        {Icon && <Icon size={20} className={`${iconTone} mr-3 shrink-0 transition-colors`} />}
        <input
          ref={ref}
          id={inputId}
          type={isPassword ? (showPassword ? 'text' : 'password') : type}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className="flex-1 min-w-0 bg-transparent outline-none text-light-text font-medium text-[15px] placeholder:text-light-subtle"
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="ml-2 p-1 text-light-muted hover:text-light-text shrink-0"
          >
            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        )}
      </div>
      {error && (
        <p className="flex items-center text-danger text-xs font-medium mt-1.5 ml-1">
          <AlertCircle size={13} className="mr-1 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
});

export function Card({ className = '', children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`bg-light-card rounded-3xl border border-light-border shadow-card ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function Avatar({ name, size = 44, onDark = false }: { name?: string | null; size?: number; onDark?: boolean }) {
  return (
    <div
      className={`rounded-full flex items-center justify-center font-extrabold shrink-0 ${
        onDark ? 'bg-white/15 text-white' : 'bg-light-primaryBg text-primary'
      }`}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      aria-hidden
    >
      {initials(name)}
    </div>
  );
}

interface ChipProps {
  label: string;
  selected?: boolean;
  onClick?: () => void;
  icon?: LucideIcon;
  tone?: 'primary' | 'danger';
  className?: string;
}

export function Chip({ label, selected = false, onClick, icon: Icon, tone = 'primary', className = '' }: ChipProps) {
  const on = tone === 'danger' ? 'bg-danger text-white border-danger' : 'bg-primary text-white border-primary';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`tap h-9 px-4 rounded-full border text-[13px] font-bold flex items-center whitespace-nowrap shrink-0 ${
        selected ? on : 'bg-light-card text-light-muted border-light-border'
      } ${className}`}
    >
      {Icon && <Icon size={14} className="mr-1.5" />}
      {label}
    </button>
  );
}

function statusIcon(status: string): LucideIcon {
  switch (status) {
    case 'PRESENT':
    case 'APPROVED':
      return CheckCircle2;
    case 'ABSENT':
    case 'REJECTED':
    case 'CANCELLED':
      return XCircle;
    case 'PENDING':
      return Clock;
    case 'EXCUSED':
      return Calendar;
    default:
      return AlertTriangle;
  }
}

export function StatusPill({
  status,
  label,
  showIcon = false,
  edited = false,
}: {
  status: string;
  /** Shown instead of the raw status */
  label?: string;
  showIcon?: boolean;
  edited?: boolean;
}) {
  const tone = statusTone(status);
  const Icon = showIcon ? statusIcon(status) : null;
  return (
    <span className={`inline-flex items-center px-3 h-8 rounded-full text-[11px] font-bold tracking-wide ${tone.bg} ${tone.text}`}>
      {Icon && <Icon size={14} className="mr-1.5 shrink-0" />}
      {label ?? status}
      {edited && <Pencil size={10} className="ml-1.5" />}
    </span>
  );
}

export function Spinner({ className = '' }: { className?: string }) {
  return (
    <div className={`flex justify-center ${className}`}>
      <Loader2 size={32} className="animate-spin text-primary" />
    </div>
  );
}

export function SectionLabel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <p className={`text-light-muted text-xs font-bold tracking-widest ${className}`}>{children}</p>;
}

interface EmptyStateProps {
  icon: LucideIcon;
  title?: string;
  text: string;
  tone?: 'primary' | 'danger';
  action?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, text, tone = 'primary', action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center text-center py-10 px-4">
      <div
        className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${
          tone === 'danger' ? 'bg-danger-bg text-danger' : 'bg-light-primaryBg text-primary'
        }`}
      >
        <Icon size={28} />
      </div>
      {title && <p className="text-light-text text-lg font-extrabold mb-1">{title}</p>}
      <p className="text-light-muted text-sm font-medium leading-5 max-w-xs">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

interface ProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  color: string;
  children?: React.ReactNode;
}

export function ProgressRing({ percent, size = 48, strokeWidth = 5, color, children }: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#E8E5F0" strokeWidth={strokeWidth} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped / 100)}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

interface SegmentedProps<T extends string> {
  options: { key: T; label: string; badge?: number; icon?: LucideIcon }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function SegmentedControl<T extends string>({ options, value, onChange, className = '' }: SegmentedProps<T>) {
  return (
    <div className={`flex bg-light-border/60 rounded-2xl p-1 ${className}`} role="tablist">
      {options.map(({ key, label, badge, icon: Icon }) => {
        const selected = key === value;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(key)}
            className={`flex-1 min-w-0 h-11 px-1.5 rounded-xl text-sm flex items-center justify-center transition-all ${
              selected ? 'bg-light-card text-primary font-bold shadow-card' : 'bg-transparent text-light-muted font-semibold'
            }`}
          >
            {Icon && <Icon size={16} className="mr-1.5 shrink-0" />}
            <span className="truncate">{label}</span>
            {!!badge && (
              <span className="ml-1.5 min-w-[20px] h-5 px-1.5 shrink-0 rounded-full text-[11px] font-bold bg-gold text-white flex items-center justify-center">
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Apple brand mark for iOS student badges and selectors (matches Ionicons logo-apple). */
export function AppleIcon({ size = 14, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden className={`shrink-0 ${className}`}>
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.05.62-2.71 1.4-.58.68-1.1 1.78-.96 2.84 1.04.08 2.07-.52 2.71-1.3z" />
    </svg>
  );
}

/** Android robot mark for Android student selectors (matches Ionicons logo-android). */
export function AndroidIcon({ size = 14, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden className={`shrink-0 ${className}`}>
      <path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24a11.463 11.463 0 00-8.94 0L5.65 5.67c-.19-.29-.55-.38-.84-.22-.3.16-.42.54-.26.85l1.84 3.18C4.88 10.65 3.79 12.66 3.55 15h16.9c-.24-2.34-1.33-4.35-2.85-5.52zM9 12.75c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm6 0c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z" />
    </svg>
  );
}

/** Small badge shown beside PRN for iOS students (matches FacultySubjectView & lecture-detail). */
export function IosBadge() {
  return (
    <span className="inline-flex items-center bg-light-primaryBg text-primary px-1.5 py-0.5 rounded mr-1.5 text-[10px] font-bold shrink-0">
      <AppleIcon size={10} className="mr-0.5" />
      iOS
    </span>
  );
}
