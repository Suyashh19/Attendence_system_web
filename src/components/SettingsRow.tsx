import { ChevronRight, type LucideIcon } from 'lucide-react';

interface SettingsRowProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  onClick: () => void;
  tone?: 'default' | 'danger';
  divider?: boolean;
}

/** One tappable line in a settings card: icon, title, a short explanation and a chevron. */
export function SettingsRow({ icon: Icon, title, subtitle, onClick, tone = 'default', divider = false }: SettingsRowProps) {
  const danger = tone === 'danger';
  return (
    <button type="button" onClick={onClick} className={`w-full p-4 flex items-center text-left ${divider ? 'border-b border-light-border' : ''}`}>
      <span className={`w-11 h-11 rounded-2xl flex items-center justify-center mr-4 shrink-0 ${danger ? 'bg-danger-bg text-danger' : 'bg-light text-light-text'}`}>
        <Icon size={20} />
      </span>
      <span className="flex-1">
        <span className={`block font-bold text-[15px] ${danger ? 'text-danger' : 'text-light-text'}`}>{title}</span>
        <span className={`block text-xs font-medium mt-0.5 ${danger ? 'text-danger/70' : 'text-light-muted'}`}>{subtitle}</span>
      </span>
      <ChevronRight size={18} className={danger ? 'text-danger' : 'text-light-subtle'} />
    </button>
  );
}
