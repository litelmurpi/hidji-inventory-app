export function SlideChrome({
  theme = 'cream',
  tag,
  tagTone = 'forest',
  num,
  footerLeft = 'Tim Matchamind A26-CS111',
  footerRight = 'Hidji Coffee & Matcha (Farmasi UGM)',
  showWatermark = true,
  children,
}) {
  return (
    <section
      className={`slide-canvas slide-canvas--${theme}`}
      aria-label={`Slide ${num}: ${tag}`}
    >
      {showWatermark && (
        <div className="slide-watermark" aria-hidden="true">
          hidji
        </div>
      )}

      <header className="slide-chrome-top">
        <span className={`slide-tag-pill slide-tag-pill--${tagTone}`}>{tag}</span>
        <div className="slide-brand-right">
          <span className="slide-wordmark-sm">hidji</span>
          <span className="slide-num-circle">{num}</span>
        </div>
      </header>

      <div className="slide-body">{children}</div>

      <footer className="slide-chrome-foot">
        <span>{footerLeft}</span>
        <span>{footerRight}</span>
      </footer>
    </section>
  );
}
