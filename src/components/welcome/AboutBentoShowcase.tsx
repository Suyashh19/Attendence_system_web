import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import {
  SLIDE1_FACULTY_ITEMS,
  SLIDE1_PILLARS,
  SLIDE1_STUDENT_ITEMS,
  SLIDE1_TRUST_LINE,
} from '../../utils/welcomeContent';
import type { PreferredRole } from '../../store/preLoginStore';

/** Isometric 3D vector stage showing Faculty session -> Students -> Saved Sheet. */
function Classroom3DStage({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <div className="flex items-center justify-center">
      <svg
        width="100%"
        height={138}
        viewBox="0 0 320 138"
        fill="none"
        className={reduceMotion ? '' : 'animate-stage-float'}
        aria-hidden
      >
        <defs>
          <linearGradient id="stageBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#F8F7FC" />
            <stop offset="1" stopColor="#EFEBF9" />
          </linearGradient>
          <linearGradient id="facultyFace" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#261F47" />
            <stop offset="1" stopColor="#17132B" />
          </linearGradient>
        </defs>

        <rect x={4} y={4} width={312} height={130} rx={14} fill="url(#stageBg)" />

        <ellipse cx={76} cy={112} rx={48} ry={10} fill="#DCD6EC" opacity={0.6} />
        <ellipse cx={222} cy={116} rx={68} ry={11} fill="#DCD6EC" opacity={0.65} />

        {/* Left 3D Tablet (Faculty Session) */}
        <path d="M 28 36 L 112 22 L 118 26 L 118 96 L 34 110 L 28 106 Z" fill="#0D0A1B" />
        <path d="M 28 36 L 112 22 L 112 92 L 28 106 Z" fill="url(#facultyFace)" stroke="#3D3469" strokeWidth={1} />
        <circle cx={42} cy={47} r={3.5} fill="#0B815A" />
        <rect x={50} y={44.5} width={28} height={5} rx={2.5} fill="#FFFFFF" opacity={0.85} />
        <rect x={38} y={58} width={58} height={18} rx={5} fill="#2B2550" stroke="#5232D5" strokeWidth={1} />
        <rect x={46} y={64.5} width={42} height={5} rx={2.5} fill="#C6BFE6" opacity={0.9} />
        <rect x={38} y={83} width={44} height={4} rx={2} fill="#8E86B3" opacity={0.55} />

        {/* Connecting signal arc */}
        <path
          d="M 112 56 C 142 36, 160 44, 174 56"
          stroke="#5232D5"
          strokeWidth={1.8}
          strokeDasharray="4 3"
          strokeLinecap="round"
        />
        <circle cx={112} cy={56} r={3} fill="#5232D5" />
        <circle cx={174} cy={56} r={3} fill="#5232D5" />

        {/* Back layer of stacked ledger sheet */}
        <path d="M 164 26 L 266 16 L 266 94 L 164 104 Z" fill="#E9E4F5" stroke="#D7D0EB" strokeWidth={1} />

        {/* Front 3D Sheet Card */}
        <path d="M 156 34 L 258 24 L 263 27 L 263 102 L 161 112 L 156 109 Z" fill="#D4CEE8" />
        <path d="M 156 34 L 258 24 L 258 99 L 156 109 Z" fill="#FFFFFF" stroke="#DDD7EE" strokeWidth={1} />

        {/* Verified attendance rows */}
        <circle cx={171} cy={48} r={5} fill="#E6F6EF" />
        <path d="M 168.5 48 L 170.3 49.8 L 173.8 46.2" stroke="#0B815A" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
        <rect x={182} y={45} width={54} height={4.5} rx={2.2} fill="#17132B" opacity={0.78} />

        <circle cx={171} cy={65} r={5} fill="#E6F6EF" />
        <path d="M 168.5 65 L 170.3 66.8 L 173.8 63.2" stroke="#0B815A" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
        <rect x={182} y={62} width={44} height={4.5} rx={2.2} fill="#625D75" opacity={0.55} />

        <circle cx={171} cy={82} r={5} fill="#E6F6EF" />
        <path d="M 168.5 82 L 170.3 83.8 L 173.8 80.2" stroke="#0B815A" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
        <rect x={182} y={79} width={48} height={4.5} rx={2.2} fill="#625D75" opacity={0.55} />

        <rect x={221} y={77} width={28} height={13} rx={4} fill="#17132B" />
        <text x={235} y={86} fontSize={7.5} fontWeight="bold" fill="#FFFFFF" textAnchor="middle">
          .XLSX
        </text>

        {/* Foreground 3D Student Phone */}
        <path d="M 250 56 L 292 50 L 296 52 L 296 112 L 254 118 L 250 116 Z" fill="#17132B" />
        <path d="M 250 56 L 292 50 L 292 110 L 250 116 Z" fill="#2B2550" stroke="#493F7D" strokeWidth={1} />
        <path d="M 255 62 L 287 57.5 L 287 103 L 255 107.5 Z" fill="#FFFFFF" />
        <circle cx={271} cy={79} r={7.5} fill="#E6F6EF" />
        <path d="M 267.5 79 L 270 81.5 L 275 76" stroke="#0B815A" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        <rect x={261} y={92} width={20} height={3.5} rx={1.75} fill="#17132B" opacity={0.75} />
      </svg>
    </div>
  );
}

interface AboutBentoShowcaseProps {
  reduceMotion: boolean;
  onShare: () => void;
}

/** First onboarding slide with 3D classroom visual and Faculty/Student details. */
export function AboutBentoShowcase({ reduceMotion, onShare }: AboutBentoShowcaseProps) {
  const [role, setRole] = useState<PreferredRole>('faculty');
  const items = role === 'faculty' ? SLIDE1_FACULTY_ITEMS : SLIDE1_STUDENT_ITEMS;

  return (
    <div className="animate-fade-in">
      {/* 1. 3D Classroom Visual + Core Value Key */}
      <div
        className="bg-light-card p-4 mb-4 rounded-2xl border border-light-border"
        style={{ boxShadow: '0 2px 8px rgba(23, 19, 43, 0.04)' }}
      >
        <Classroom3DStage reduceMotion={reduceMotion} />

        <div className="flex pt-4 mt-4 border-t border-light-border">
          {SLIDE1_PILLARS.map((pillar, idx) => (
            <div
              key={pillar.label}
              className={`flex-1 px-1 ${idx > 0 ? 'border-l border-light-border pl-2.5' : ''}`}
            >
              <p className="text-[15px] leading-5 font-semibold text-light-text">{pillar.label}</p>
              <p className="text-[13px] leading-[19px] text-light-muted mt-0.5">{pillar.hint}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Unified Faculty | Students Capability Card */}
      <div
        className="bg-light-card p-4 mb-4 rounded-2xl border border-light-border"
        style={{ boxShadow: '0 2px 8px rgba(23, 19, 43, 0.04)' }}
      >
        <div
          className="flex p-1 mb-4 rounded-xl border border-light-border"
          style={{ backgroundColor: '#F1EFF8' }}
          role="tablist"
        >
          {(
            [
              { key: 'faculty', label: 'Faculty' },
              { key: 'student', label: 'Students' },
            ] as const
          ).map((opt) => {
            const selected = role === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setRole(opt.key)}
                className={`flex-1 flex items-center justify-center py-2 px-2 min-h-[40px] rounded-[10px] text-[15px] font-semibold transition-all ${
                  selected ? 'bg-light-card text-light-text' : 'bg-transparent text-light-muted'
                }`}
                style={selected ? { boxShadow: '0 2px 8px rgba(23, 19, 43, 0.04)' } : undefined}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <div key={item.title} className={!isLast ? 'pb-3 mb-3 border-b border-light-border' : ''}>
              <p className="text-[15px] leading-5 font-semibold text-light-text">{item.title}</p>
              <p className="text-[13px] leading-[19px] text-light-muted mt-0.5">{item.desc}</p>
            </div>
          );
        })}
      </div>

      {/* 3. Calm Trust Line + Faculty Share Link */}
      <p className="text-[13px] leading-[19px] text-light-muted text-center mb-4">{SLIDE1_TRUST_LINE}</p>

      <button
        type="button"
        onClick={onShare}
        aria-label="Not using this in class yet? Share with your faculty"
        className="tap w-full bg-light-card px-4 py-3 flex items-center text-left rounded-2xl border border-light-border min-h-[52px]"
        style={{ boxShadow: '0 2px 8px rgba(23, 19, 43, 0.04)' }}
      >
        <span className="flex-1 mr-3 text-[13px] leading-[19px] text-light-muted">
          Not using this in class yet?{' '}
          <span className="font-semibold text-primary">Share with your faculty</span>
        </span>
        <ChevronRight size={18} className="text-light-muted shrink-0" />
      </button>
    </div>
  );
}
