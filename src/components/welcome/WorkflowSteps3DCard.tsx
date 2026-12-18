import { useEffect, useState } from 'react';
import { Flag } from 'lucide-react';
import { CLASSROOM_FLOW } from '../../utils/welcomeContent';

interface WorkflowSteps3DCardProps {
  active: boolean;
  reduceMotion: boolean;
}

/** Dynamic Start-to-Finish workflow card with animated dark flag-track progression. */
export function WorkflowSteps3DCard({ active, reduceMotion }: WorkflowSteps3DCardProps) {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (!active || reduceMotion) return;
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % CLASSROOM_FLOW.length);
    }, 2400);
    return () => clearInterval(timer);
  }, [active, reduceMotion]);

  const progressWidth = `${Math.round(((activeStep + 1) / CLASSROOM_FLOW.length) * 100)}%`;

  return (
    <div
      className="bg-light-card rounded-[20px] border border-light-border p-4 mb-4"
      style={{ boxShadow: '0 3px 10px rgba(23, 19, 43, 0.035)' }}
    >
      <p className="text-light-muted uppercase mb-2 text-[11px] leading-4 font-bold tracking-wider">
        START TO FINISH
      </p>

      <div className="h-[2px] rounded-full bg-light-border overflow-hidden mb-3.5">
        <div
          className="h-full bg-navy transition-all duration-300 ease-out"
          style={{ width: progressWidth }}
        />
      </div>

      {CLASSROOM_FLOW.map((item, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === CLASSROOM_FLOW.length - 1;
        const isFocused = activeStep === idx;
        const reached = idx <= activeStep;

        return (
          <button
            key={item.title}
            type="button"
            onClick={() => setActiveStep(idx)}
            aria-pressed={isFocused}
            className="w-full flex text-left"
          >
            <div className="w-6 flex flex-col items-center mr-3 shrink-0">
              {!isFirst && (
                <div
                  className={`w-[1.5px] ${isLast ? 'h-2.5' : 'h-3'} transition-colors ${
                    reached ? 'bg-navy' : 'bg-light-border'
                  }`}
                />
              )}

              <div className={`transition-transform duration-200 ${isFocused && !reduceMotion ? 'scale-110' : 'scale-100'}`}>
                {isFirst ? (
                  <Flag size={16} className="text-navy mt-2.5 mb-0.5" />
                ) : isLast ? (
                  <Flag size={16} fill="currentColor" className={`mt-0.5 ${reached ? 'text-navy' : 'text-light-muted'}`} />
                ) : (
                  <span
                    className={`block w-2.5 h-2.5 rounded-full my-0.5 transition-colors ${
                      reached ? 'bg-navy' : 'bg-light-border'
                    }`}
                  />
                )}
              </div>

              {!isLast && (
                <div className="w-[1.5px] flex-1 min-h-[14px] bg-light-border overflow-hidden">
                  <div
                    className={`w-full h-full bg-navy transition-transform duration-300 origin-top ${
                      idx < activeStep ? 'scale-y-100' : 'scale-y-0'
                    }`}
                  />
                </div>
              )}
            </div>

            <div
              className={`flex-1 rounded-2xl px-3 py-2.5 border transition-all ${isLast ? '' : 'mb-2'} ${
                isFocused ? 'bg-light border-light-border opacity-100' : 'bg-transparent border-transparent opacity-65'
              }`}
            >
              <p className="text-[14.5px] leading-5 font-bold text-light-text">{item.title}</p>
              <p className="text-[12.5px] leading-[18px] text-light-muted mt-0.5">{item.desc}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
