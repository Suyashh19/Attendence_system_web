import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Hero } from '../components/Layout';
import { Button } from '../components/ui';
import { AboutBentoShowcase } from '../components/welcome/AboutBentoShowcase';
import { WorkflowSteps3DCard } from '../components/welcome/WorkflowSteps3DCard';
import { ClassroomSimulationCard } from '../components/welcome/ClassroomSimulationCard';
import { WELCOME_SLIDES, TRUST_FACTS, type WelcomeSlideMeta } from '../utils/welcomeContent';
import { usePreLoginStore } from '../store/preLoginStore';
import { shareAppWithFaculty } from '../lib/share';

/** Pre-login 3-slide showcase, matching AttendanceApp/app/(auth)/welcome.tsx. */
export default function WelcomePage() {
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
  const markIntroSeen = usePreLoginStore((s) => s.markIntroSeen);

  const activeSlide = WELCOME_SLIDES[activeIndex];
  const isLastSlide = activeIndex === WELCOME_SLIDES.length - 1;

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const onChange = (e: MediaQueryListEvent) => setReduceMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const goToLogin = () => {
    markIntroSeen();
    navigate('/login', { replace: true });
  };

  const goToRegister = () => {
    markIntroSeen();
    navigate('/register', { replace: true });
  };

  const handlePrevious = () => {
    if (activeIndex > 0) setActiveIndex(activeIndex - 1);
  };

  const handlePrimary = () => {
    if (!isLastSlide) setActiveIndex(activeIndex + 1);
    else goToRegister();
  };

  const renderHero = (slide: WelcomeSlideMeta) => (
    <Hero className="px-4 pb-5 pt-2">
      <div className="flex items-center justify-between mb-3">
        <div
          aria-label="Attendance System"
          className="w-10 h-10 rounded-xl overflow-hidden shadow-glow shrink-0"
        >
          <img src="/apple-touch-icon.png" alt="Attendance System" className="w-full h-full object-cover" />
        </div>

        <button
          type="button"
          onClick={goToLogin}
          aria-label="Sign in to your account"
          className="tap rounded-full flex items-center justify-center h-[34px] px-4 text-[13px] font-semibold text-primary"
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.94)' }}
        >
          Sign In
        </button>
      </div>

      <h1 className="text-[22px] leading-7 font-bold text-white truncate">{slide.title}</h1>
      <p className="text-[13px] leading-[19px] min-h-[38px] text-white/85 mt-1">{slide.subtitle}</p>
    </Hero>
  );

  return (
    <div className="min-h-dvh max-w-md mx-auto bg-light flex flex-col relative">
      {/* Keep navy surface above safe-area top */}
      <div className="bg-navy w-full shrink-0" style={{ height: 'env(safe-area-inset-top)' }} />

      <div key={activeSlide.key} className="flex-1 pb-32">
        {renderHero(activeSlide)}

        <div
          style={{
            paddingLeft: activeSlide.key === 'about' ? 16 : 20,
            paddingRight: activeSlide.key === 'about' ? 16 : 20,
            paddingTop: activeSlide.key === 'about' ? 16 : 14,
          }}
        >
          {activeSlide.key === 'about' && (
            <AboutBentoShowcase reduceMotion={reduceMotion} onShare={() => void shareAppWithFaculty()} />
          )}

          {activeSlide.key === 'workflow' && (
            <div className="animate-fade-in">
              <WorkflowSteps3DCard active={activeIndex === 1} reduceMotion={reduceMotion} />
              <p className="text-light-text text-[13px] font-bold mb-2 ml-1">Live check-in preview (10–15 seconds)</p>
              <ClassroomSimulationCard active={activeIndex === 1} reduceMotion={reduceMotion} />
              <p className="text-light-muted text-xs font-semibold text-center mt-3 mb-2">
                Proxy attempts are flagged automatically.
              </p>
            </div>
          )}

          {activeSlide.key === 'trust' && (
            <div
              className="bg-light-card rounded-[22px] border border-light-border p-4 animate-fade-in"
              style={{ boxShadow: '0 3px 10px rgba(23, 19, 43, 0.035)' }}
            >
              <p className="text-light-muted text-[11px] font-bold tracking-wider uppercase mb-3.5">
                BUILT-IN SAFEGUARDS
              </p>
              {TRUST_FACTS.map((fact, idx) => {
                const Icon = fact.icon;
                return (
                  <div
                    key={fact.title}
                    className={`flex items-start ${
                      idx < TRUST_FACTS.length - 1 ? 'mb-3 pb-3 border-b border-light-border' : ''
                    }`}
                  >
                    <Icon size={18} className="text-primary mt-0.5 mr-3 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-light-text text-[13.5px] font-bold leading-[18px]">{fact.title}</p>
                      <p className="text-light-muted text-xs font-medium leading-[17.5px] mt-0.5">{fact.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Pinned bottom controls */}
      <div
        className="fixed bottom-0 inset-x-0 z-30 max-w-md mx-auto bg-light-card border-t border-light-border"
        style={{
          boxShadow: '0 -3px 12px rgba(23, 19, 43, 0.08)',
          paddingBottom: 'max(env(safe-area-inset-bottom), 16px)',
        }}
      >
        <div className="px-4 pt-3">
          <div className="flex items-center justify-center mb-3">
            {WELCOME_SLIDES.map((s, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Slide ${idx + 1}: ${s.title}`}
                  className={`h-[7px] rounded-full mx-1 transition-all ${
                    isCurrent ? 'w-[26px] bg-primary' : 'w-2 bg-light-border'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <div className={`flex-1 ${activeIndex === 0 ? 'opacity-65' : ''}`}>
              <Button
                title="Previous"
                variant="outline"
                icon={ArrowLeft}
                onClick={handlePrevious}
                disabled={activeIndex === 0}
                className="w-full"
              />
            </div>
            <Button
              title={isLastSlide ? 'Create Account' : 'Next'}
              icon={ArrowRight}
              onClick={handlePrimary}
              className="flex-[1.5]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
