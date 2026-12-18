import React, { useId } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Library, BarChart3, User, ArrowLeft, CloudSun } from 'lucide-react';
import { useServerStatus } from '../lib/api';
import { useSocket } from '../hooks/useSocket';

interface HeroProps extends React.HTMLAttributes<HTMLElement> {
  children?: React.ReactNode;
  flat?: boolean;
  as?: 'header' | 'div';
}

/** Dark gradient surface with diagonal tonal geometric facets, matching AttendanceApp/components/Hero.tsx. */
export function Hero({ children, className = '', style, flat = false, as: Tag = 'div', ...rest }: HeroProps) {
  const uid = useId().replace(/:/g, '');
  const baseId = `heroBase-${uid}`;
  const tone1Id = `diag1-${uid}`;
  const tone2Id = `diag2-${uid}`;
  const tone3Id = `diag3-${uid}`;

  return (
    <Tag className={`hero-surface ${flat ? '' : 'rounded-b-[32px]'} ${className}`} style={style} {...rest}>
      <svg
        aria-hidden
        className="hero-bg pointer-events-none absolute inset-0 w-full h-full z-0"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={baseId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#17132B" />
            <stop offset="0.55" stopColor="#251C52" />
            <stop offset="1" stopColor="#3A2196" />
          </linearGradient>
          <linearGradient id={tone1Id} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.06} />
            <stop offset="0.45" stopColor="#8E66FF" stopOpacity={0.04} />
            <stop offset="1" stopColor="#3A2196" stopOpacity={0} />
          </linearGradient>
          <linearGradient id={tone2Id} x1="1" y1="0" x2="0.3" y2="0.7">
            <stop offset="0" stopColor="#8E66FF" stopOpacity={0.08} />
            <stop offset="0.5" stopColor="#6D3BF5" stopOpacity={0.03} />
            <stop offset="1" stopColor="#17132B" stopOpacity={0} />
          </linearGradient>
          <linearGradient id={tone3Id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.04} />
            <stop offset="1" stopColor="#2B2550" stopOpacity={0} />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill={`url(#${baseId})`} />
        <path d="M 0 0 L 40 0 L 0 28 Z" fill={`url(#${tone3Id})`} />
        <path d="M 15 0 L 100 0 L 100 38 L 0 60 L 0 44 Z" fill={`url(#${tone1Id})`} />
        <path d="M 48 0 L 100 0 L 100 24 L 20 44 Z" fill={`url(#${tone2Id})`} />
        <line x1="0" y1="60" x2="100" y2="38" stroke="rgba(255, 255, 255, 0.06)" strokeWidth="0.4" />
        <line x1="20" y1="44" x2="100" y2="24" stroke="rgba(142, 102, 255, 0.08)" strokeWidth="0.35" />
      </svg>
      {children}
    </Tag>
  );
}

const TABS = [
  { to: '/', label: 'Subjects', icon: Library },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/profile', label: 'Profile', icon: User },
];

/** The signed-in shell: the page plus the bottom tab bar. */
export function TabLayout() {
  const queryClient = useQueryClient();

  // A leave request was sent or answered: refresh the lists, and the attendance an approval changed
  useSocket({
    onLeaveUpdated: () => {
      queryClient.invalidateQueries({ queryKey: ['subject-leaves'] });
      queryClient.invalidateQueries({ queryKey: ['pending-leaves'] });
      queryClient.invalidateQueries({ queryKey: ['subject-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['session-details'] });
    },
  });

  return (
    <div className="min-h-dvh flex flex-col max-w-md mx-auto bg-light">
      <main className="flex-1 pb-32">
        <Outlet />
      </main>
      <div
        className="fixed bottom-0 inset-x-0 z-30 max-w-md mx-auto px-4 pointer-events-none"
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 10px)', paddingTop: 6 }}
      >
        <div
          aria-hidden
          className="pointer-events-none fixed inset-x-0 bottom-0 bg-white z-0"
          style={{ height: 'env(safe-area-inset-bottom)' }}
        />
        <nav
          className="relative z-10 pointer-events-auto flex items-center justify-around px-2 py-2"
          style={{
            backgroundColor: '#F7F5FC',
            borderRadius: 36,
            border: '1px solid rgba(89, 56, 183, 0.08)',
            boxShadow: '0 4px 12px rgba(23, 19, 43, 0.06)',
          }}
        >
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className="flex-1 flex items-center justify-center">
              {({ isActive }) => (
                <span
                  className="w-[76px] h-[46px] rounded-[23px] flex flex-col items-center justify-center transition-colors"
                  style={{
                    backgroundColor: isActive ? '#EAE5F8' : 'transparent',
                    color: isActive ? '#5938B7' : '#858194',
                  }}
                >
                  <Icon size={20} strokeWidth={2} />
                  <span className={`text-[10.5px] mt-0.5 leading-tight ${isActive ? 'font-bold' : 'font-semibold'}`}>
                    {label}
                  </span>
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}

interface HeaderProps {
  title: string;
  subtitle?: string;
  /** Small caps line above the title (tab screens) */
  eyebrow?: string;
  back?: boolean;
  right?: React.ReactNode;
  children?: React.ReactNode;
}

/** Gradient header used at the top of secondary screens (matches ScreenHeader in the app). */
export function ScreenHeader({ title, subtitle, eyebrow, back = false, right, children }: HeaderProps) {
  const navigate = useNavigate();
  return (
    <Hero as="header" className="px-5 pb-6 text-white" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 12px)' }}>
      <div className="flex items-center">
        {back && (
          <button
            type="button"
            onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
            aria-label="Go back"
            className="tap w-11 h-11 bg-white/10 border border-white/15 rounded-full flex items-center justify-center mr-3 shrink-0"
          >
            <ArrowLeft size={20} />
          </button>
        )}
        <div className="flex-1 min-w-0">
          {eyebrow && <p className="text-white/60 text-[11px] font-bold tracking-widest mb-1">{eyebrow}</p>}
          <h1 className="text-xl font-extrabold leading-6 line-clamp-2">{title}</h1>
          {subtitle && <p className="text-white/70 text-[13px] font-medium mt-0.5 line-clamp-2">{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
    </Hero>
  );
}

/** Large title header for the main tabs (matches TabHeader in the app). */
export function TabHeader({
  eyebrow,
  title,
  right,
  children,
}: {
  eyebrow?: string;
  title: string;
  right?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <Hero as="header" className="px-5 pb-7 text-white" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 18px)' }}>
      <div className="flex items-center">
        <div className="flex-1 min-w-0 mr-3">
          {eyebrow && <p className="text-white/60 text-xs font-bold tracking-widest mb-1">{eyebrow}</p>}
          <h1 className="text-[28px] font-extrabold leading-tight truncate">{title}</h1>
        </div>
        {right}
      </div>
      {children}
    </Hero>
  );
}

/** Shown while a request is slow because the free server is waking up. */
export function ServerWakeBanner() {
  const slow = useServerStatus((s) => s.slowRequests > 0);
  if (!slow) return null;
  return (
    <div className="fixed inset-x-0 z-50 flex justify-center px-4 pointer-events-none" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 96px)' }}>
      <div className="max-w-md w-full bg-navy text-white rounded-2xl px-4 py-3 flex items-center shadow-card animate-fade-in" role="status">
        <CloudSun size={18} className="mr-2.5 shrink-0" />
        <p className="text-[13px] font-semibold leading-[18px]">Waking up the server. This can take up to a minute the first time.</p>
      </div>
    </div>
  );
}
