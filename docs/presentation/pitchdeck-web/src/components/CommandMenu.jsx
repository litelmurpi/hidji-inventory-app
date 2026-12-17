import { Command } from 'cmdk';
import { SLIDES_META } from '../data/slidesData';

export function CommandMenu({
  open,
  onOpenChange,
  currentIndex,
  onSelectSlide,
  onToggleNotes,
  onToggleOverview,
  onPrintPdf,
  onToggleFullscreen,
}) {
  if (!open) return null;

  return (
    <div
      className="cmdk-backdrop"
      role="dialog"
      aria-label="Navigasi Cepat"
      onClick={() => onOpenChange(false)}
    >
      <div className="cmdk-panel" onClick={(e) => e.stopPropagation()}>
        <Command label="Navigasi Cepat Pitchdeck">
          <Command.Input placeholder="Cari slide, pembicara, atau aksi (N, G, P, F)..." autoFocus />
          <Command.List>
            <Command.Empty>Tidak ditemukan.</Command.Empty>

            <Command.Group heading="Aksi Presentasi">
              <Command.Item
                onSelect={() => {
                  onToggleNotes();
                  onOpenChange(false);
                }}
              >
                <span>Buka / Tutup Naskah Pembicara</span>
                <kbd>N</kbd>
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  onToggleOverview();
                  onOpenChange(false);
                }}
              >
                <span>Buka / Tutup Grid Semua Slide</span>
                <kbd>G</kbd>
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  onOpenChange(false);
                  onPrintPdf();
                }}
              >
                <span>Cetak / Export PDF 16:9</span>
                <kbd>P</kbd>
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  onToggleFullscreen();
                  onOpenChange(false);
                }}
              >
                <span>Toggle Layar Penuh</span>
                <kbd>F</kbd>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Lompat ke Slide">
              {SLIDES_META.map((s, idx) => (
                <Command.Item
                  key={s.id}
                  value={`${s.num} ${s.title} ${s.speaker} ${s.tag}`}
                  onSelect={() => {
                    onSelectSlide(idx);
                    onOpenChange(false);
                  }}
                >
                  <span>
                    <strong className="mono-metric" style={{ marginRight: 8 }}>
                      {s.num}
                    </strong>
                    {s.title}
                  </span>
                  <span style={{ fontSize: 11, opacity: 0.72 }}>
                    {s.speaker.split(' ')[0]} {idx === currentIndex ? '(Aktif)' : ''}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
