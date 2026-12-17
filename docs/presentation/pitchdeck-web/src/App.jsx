import { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { SLIDES_META } from './data/slidesData';
import { CommandMenu } from './components/CommandMenu';
import {
  Slide01Cover,
  Slide02Profile,
  Slide03Problem,
  Slide04Comparison,
  Slide05TwoRoles,
  Slide06Architecture,
  Slide07Capabilities,
} from './components/slides/SlidesPart1';
import {
  Slide08DemoFlow,
  Slide09MonitoringForecast,
  Slide10RestockDecision,
  Slide11Evaluation,
  Slide12Validation,
  Slide13RoadmapTeam,
  Slide14Closing,
} from './components/slides/SlidesPart2';

const SLIDE_COMPONENTS = [
  Slide01Cover,
  Slide02Profile,
  Slide03Problem,
  Slide04Comparison,
  Slide05TwoRoles,
  Slide06Architecture,
  Slide07Capabilities,
  Slide08DemoFlow,
  Slide09MonitoringForecast,
  Slide10RestockDecision,
  Slide11Evaluation,
  Slide12Validation,
  Slide13RoadmapTeam,
  Slide14Closing,
];

function getInitialSlideIndex() {
  const match = window.location.hash.match(/slide=(\d+)/);
  if (!match) return 0;
  const idx = Number(match[1]) - 1;
  return Number.isInteger(idx) && idx >= 0 && idx < SLIDE_COMPONENTS.length ? idx : 0;
}

export default function App() {
  const [index, setIndex] = useState(getInitialSlideIndex);
  const [showNotes, setShowNotes] = useState(false);
  const [showOverview, setShowOverview] = useState(false);
  const [showCommand, setShowCommand] = useState(false);

  const total = SLIDE_COMPONENTS.length;
  const currentMeta = SLIDES_META[index];
  const ActiveSlide = SLIDE_COMPONENTS[index];

  const goTo = useCallback(
    (next) => {
      const clamped = Math.max(0, Math.min(total - 1, next));
      setIndex(clamped);
      window.history.replaceState(null, '', `#slide=${clamped + 1}`);
    },
    [total]
  );

  useEffect(() => {
    const onHashChange = () => setIndex(getInitialSlideIndex());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommand((v) => !v);
        return;
      }
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === '/') {
        e.preventDefault();
        setShowCommand(true);
        return;
      }
      if (showCommand) return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        goTo(index + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goTo(index - 1);
      } else if (e.key.toLowerCase() === 'g') {
        setShowOverview((v) => !v);
      } else if (e.key.toLowerCase() === 'n') {
        setShowNotes((v) => !v);
      } else if (e.key.toLowerCase() === 'f') {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      } else if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        window.print();
      } else if (e.key === 'Escape') {
        setShowOverview(false);
        setShowNotes(false);
        setShowCommand(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [index, goTo, showCommand]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="deck-app">
        <main className="deck-stage-wrap">
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              style={{ width: '100%', display: 'flex', justifyContent: 'center' }}
            >
              <ActiveSlide />
            </motion.div>
          </AnimatePresence>
        </main>

        {showOverview && (
          <div className="overview-overlay" role="dialog" aria-label="Grid Semua Slide">
            <div className="overview-grid">
              {SLIDES_META.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  className={`overview-card overview-card--${slide.theme} ${
                    idx === index ? 'overview-card--current' : ''
                  }`}
                  onClick={() => {
                    goTo(idx);
                    setShowOverview(false);
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 11,
                      fontWeight: 700,
                      opacity: 0.85,
                    }}
                  >
                    <span className="mono-metric">{slide.num}</span>
                    <span>{slide.tag}</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15 }}>
                    {slide.title}
                  </div>
                  <div style={{ fontSize: 11, opacity: 0.78 }}>
                    {slide.speaker} ({slide.time})
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {showNotes && (
          <aside className="notes-drawer" aria-label="Naskah & Cue Pembicara">
            <div className="notes-drawer-head">
              <span>
                Slide {currentMeta.num}: {currentMeta.speaker} ({currentMeta.time})
              </span>
              <button
                type="button"
                onClick={() => setShowNotes(false)}
                aria-label="Tutup Catatan"
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  padding: 4,
                }}
              >
                <X size={16} />
              </button>
            </div>
            <div className="notes-drawer-body">
              {currentMeta.narration.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
              <div className="notes-cue-box">
                <strong>Cue:</strong> {currentMeta.cue}
              </div>
            </div>
          </aside>
        )}
      </div>

      <CommandMenu
        open={showCommand}
        onOpenChange={setShowCommand}
        currentIndex={index}
        onSelectSlide={(idx) => goTo(idx)}
        onToggleNotes={() => setShowNotes((v) => !v)}
        onToggleOverview={() => setShowOverview((v) => !v)}
        onPrintPdf={() => window.print()}
        onToggleFullscreen={toggleFullscreen}
      />

      {/* Print / Export PDF View (All 14 slides 16:9) */}
      <div className="print-deck" aria-hidden="true">
        {SLIDE_COMPONENTS.map((SlideComponent, idx) => (
          <div key={SLIDES_META[idx].id} className="print-slide-page">
            <SlideComponent />
          </div>
        ))}
      </div>
    </MotionConfig>
  );
}
