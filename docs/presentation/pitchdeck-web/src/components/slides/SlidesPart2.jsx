import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SlideChrome } from '../SlideChrome';
import { TEAM_MEMBERS } from '../../data/slidesData';

export function Slide08DemoFlow() {
  const steps = [
    ['01', '/assets/screen_pos.png', 'Transaksi POS Barista', 'Pilih menu & varian (R/L), simpan pesanan online maupun antrean offline IndexedDB.'],
    ['02', '/assets/screen_pos_riwayat.png', 'Potong Stok via BOM', 'Susu, kopi, matcha, sirup, dan cup otomatis berkurang sesuai takaran resep.'],
    ['03', '/assets/screen_gm_koreksi.png', 'Koreksi Closing GM', 'GM catat selisih stok fisik & stok masuk agar riwayat mutasi tetap akurat.'],
  ];

  return (
    <SlideChrome theme="forest" tag="Demo Alur Operasional" tagTone="tan" num="08">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '0.78fr 1.65fr',
          gap: 'clamp(18px, 2.5cqw, 38px)',
          alignItems: 'center',
          height: '100%',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            height: '86%',
          }}
        >
          <h2
            className="h-display"
            style={{ fontSize: 'clamp(22px, 2.9cqw, 38px)', color: 'var(--ink-light)' }}
          >
            Dari kasir harian ke stok digital terstruktur
          </h2>
          <p className="p-lead" style={{ color: 'var(--ink-light-muted)' }}>
            Skenario demo: Barista konfirmasi penjualan di POS, sistem memotong bahan via BOM, lalu GM memeriksa stok closing dan stok masuk.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 'clamp(10px, 1.3cqw, 18px)',
            alignItems: 'start',
          }}
        >
          {steps.map(([num, slot, title, desc]) => (
            <div
              key={num}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div
                style={{
                  height: 'clamp(220px, 28cqw, 330px)',
                  background: '#133729',
                  border: '1px solid #3b735e',
                  borderRadius: '14px',
                  padding: '5px',
                  overflow: 'hidden',
                  boxShadow: '0 14px 30px rgba(0, 0, 0, 0.28)',
                }}
              >
                <img
                  src={slot}
                  alt={title}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'top',
                    borderRadius: '10px',
                    display: 'block',
                  }}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 2 }}>
                <span
                  className="mono-metric"
                  style={{
                    background: 'var(--accent-mint)',
                    color: 'var(--ink-dark)',
                    borderRadius: '999px',
                    padding: '2px 8px',
                    fontSize: '10px',
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {num}
                </span>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: 'clamp(12px, 1.2cqw, 15px)',
                    color: 'var(--ink-light)',
                  }}
                >
                  {title}
                </div>
              </div>
              <div style={{ fontSize: 'clamp(10px, 0.88cqw, 12px)', color: 'var(--ink-light-muted)', lineHeight: 1.45 }}>
                {desc}
              </div>
            </div>
          ))}
        </div>
      </div>
    </SlideChrome>
  );
}

export function Slide09MonitoringForecast() {
  const [viewMode, setViewMode] = useState('chart');
  const forecastData = [
    { day: 'H-5', actual: 3.4, ma5: 3.3, type: 'actual' },
    { day: 'H-4', actual: 3.8, ma5: 3.5, type: 'actual' },
    { day: 'H-3', actual: 3.1, ma5: 3.4, type: 'actual' },
    { day: 'H-2', actual: 4.6, ma5: 3.8, type: 'actual' },
    { day: 'H-1', actual: 4.1, ma5: 3.8, type: 'actual' },
    { day: 'Besok', actual: 5.0, ma5: 4.2, type: 'forecast' },
  ];

  return (
    <SlideChrome theme="forest" tag="Monitoring & Forecast" tagTone="tan" num="09">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1.15fr',
          gap: 'clamp(18px, 2.5cqw, 40px)',
          alignItems: 'center',
          height: '100%',
        }}
      >
        <div>
          <h2
            className="h-display"
            style={{ fontSize: 'clamp(22px, 2.8cqw, 38px)', color: 'var(--ink-light)' }}
          >
            Know Your Stock Before It Runs Out
          </h2>
          <p
            className="p-lead"
            style={{ color: 'var(--ink-light-muted)', marginTop: 'clamp(10px, 1.2cqw, 16px)' }}
          >
            General Manager memantau status 36 bahan baku lewat indikator warna dan melihat proyeksi kebutuhan esok hari hasil model Ridge + MA5.
          </p>

          <div style={{ display: 'flex', gap: '10px', marginTop: 'clamp(16px, 2cqw, 26px)', flexWrap: 'wrap' }}>
            {[
              ['Aman', '#72DC93', 'Di atas batas minimum'],
              ['Menipis', '#E8A849', 'Mendekati / di bawah min'],
              ['Habis', '#E06D53', 'Perlu restock segera'],
            ].map(([lbl, dot, sub]) => (
              <div
                key={lbl}
                style={{
                  background: 'var(--surface-dark-tile)',
                  border: '1px solid var(--surface-dark-border)',
                  borderRadius: '12px',
                  padding: '10px 14px',
                  flex: '1 1 110px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: '13px' }}>
                  <span style={{ width: 9, height: 9, borderRadius: 99, background: dot }} />
                  {lbl}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--ink-light-muted)', marginTop: 4 }}>{sub}</div>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            background: 'var(--surface-dark-tile)',
            border: '1px solid var(--surface-dark-border)',
            borderRadius: '18px',
            padding: 'clamp(14px, 1.8cqw, 24px)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '15px' }}>
              {viewMode === 'chart' ? 'Simulasi Susu UHT (Liter / Hari)' : 'Tampilan Dashboard GM (/gm)'}
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              {[
                ['chart', 'Grafik'],
                ['screen', 'Dashboard GM'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setViewMode(key)}
                  style={{
                    border: '1px solid var(--surface-dark-border)',
                    borderRadius: '999px',
                    padding: '4px 10px',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: viewMode === key ? 'var(--accent-mint)' : 'transparent',
                    color: viewMode === key ? 'var(--ink-dark)' : '#c4d8cd',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {viewMode === 'chart' ? (
            <div style={{ width: '100%', height: 'clamp(210px, 24cqw, 290px)' }}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={forecastData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                  <XAxis dataKey="day" tick={{ fill: '#c4d8cd', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#c4d8cd', fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 6]} />
                  <Tooltip
                    contentStyle={{
                      background: '#0f281f',
                      border: '1px solid #4d7461',
                      borderRadius: 10,
                      fontSize: 12,
                      color: '#f4f1ea',
                    }}
                  />
                  <ReferenceLine
                    y={3.0}
                    stroke="#E8A849"
                    strokeDasharray="4 4"
                    label={{ value: 'Min 3L', fill: '#E8A849', fontSize: 10, position: 'insideTopRight' }}
                  />
                  <Bar dataKey="actual" name="Pemakaian / Prediksi (L)" radius={[6, 6, 0, 0]}>
                    {forecastData.map((entry) => (
                      <Cell
                        key={entry.day}
                        fill={entry.type === 'forecast' ? '#72DC93' : '#3d745d'}
                      />
                    ))}
                  </Bar>
                  <Line
                    type="monotone"
                    dataKey="ma5"
                    name="MA5 Guardrail (L)"
                    stroke="#E5B97E"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#E5B97E' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div
              style={{
                borderRadius: '12px',
                border: '1px solid #2d624f',
                overflow: 'hidden',
                width: '100%',
              }}
            >
              <img
                src="/assets/screen_gm_dashboard.png"
                alt="Dashboard GM Hidji Inventory"
                style={{ width: '100%', height: 'auto', display: 'block' }}
              />
            </div>
          )}
        </div>
      </div>
    </SlideChrome>
  );
}

export function Slide10RestockDecision() {
  const [fallbackMode, setFallbackMode] = useState(false);
  const [stock, setStock] = useState(2);
  const [forecast, setForecast] = useState(5);

  const deficit = Math.max(0, Number((forecast - stock).toFixed(1)));
  const recommendedQty = Math.ceil(deficit);

  const flow = [
    ['Stok Tersedia', `${stock} L`],
    ['Proyeksi Besok', `${forecast} L`],
    ['Defisit / Rekomendasi', `${deficit} L -> ${recommendedQty} L`],
    ['Persetujuan GM', recommendedQty > 0 ? 'Klik wa.me' : 'Stok Aman'],
  ];

  return (
    <SlideChrome theme="cream" tag="Restock Decision" tagTone="forest" num="10">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(12px, 1.6cqw, 22px)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16 }}>
          <div>
            <h2
              className="h-display"
              style={{ fontSize: 'clamp(22px, 2.7cqw, 36px)', color: 'var(--bg-forest)' }}
            >
              From Prediction to Restock Decision
            </h2>
            <p className="p-lead" style={{ color: 'var(--ink-body)', marginTop: 4 }}>
              Contoh simulasi alur deterministik dan draf pesan supplier (human-in-the-loop GM).
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              onClick={() => setFallbackMode(false)}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                border: '1px solid var(--bg-forest)',
                cursor: 'pointer',
                fontSize: '11px',
                fontWeight: 700,
                background: !fallbackMode ? 'var(--bg-forest)' : '#ffffff',
                color: !fallbackMode ? '#ffffff' : 'var(--bg-forest)',
              }}
            >
              Mode Normal Gemini
            </button>
            <button
              type="button"
              onClick={() => setFallbackMode(true)}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                border: '1px solid var(--accent-terra)',
                cursor: 'pointer',
                fontSize: '11px',
                fontWeight: 700,
                background: fallbackMode ? 'var(--accent-terra)' : '#ffffff',
                color: fallbackMode ? '#ffffff' : 'var(--accent-terra)',
              }}
            >
              Simulasi Fallback 429/Timeout
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: 'clamp(8px, 1cqw, 14px)',
          }}
        >
          {flow.map(([label, val], idx) => (
            <div
              key={label}
              style={{
                background: idx === 3 ? 'var(--bg-forest)' : '#ffffff',
                color: idx === 3 ? 'var(--ink-light)' : 'var(--ink-dark)',
                border: '1px solid var(--border-hairline)',
                borderRadius: '12px',
                padding: '12px 14px',
              }}
            >
              <div style={{ fontSize: '11px', opacity: 0.78 }}>{label}</div>
              <div
                className="mono-metric"
                style={{ fontWeight: 700, fontSize: 'clamp(15px, 1.5cqw, 20px)', marginTop: 4 }}
              >
                {val}
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            background: '#ffffff',
            border: '1px solid var(--border-hairline)',
            borderRadius: '12px',
            padding: '10px 14px',
          }}
        >
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
              <span>Simulasi Stok Tersedia</span>
              <span className="mono-metric">{stock} L</span>
            </div>
            <input
              type="range"
              className="calc-slider"
              min="0"
              max="6"
              step="0.5"
              value={stock}
              onChange={(e) => setStock(Number(e.target.value))}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
              <span>Simulasi Proyeksi Besok</span>
              <span className="mono-metric">{forecast} L</span>
            </div>
            <input
              type="range"
              className="calc-slider"
              min="1"
              max="10"
              step="0.5"
              value={forecast}
              onChange={(e) => setForecast(Number(e.target.value))}
            />
          </label>
        </div>

        <div
          style={{
            background: fallbackMode ? '#f7ece6' : 'var(--surface-sand)',
            border: `1px solid ${fallbackMode ? '#d9b5a6' : '#d5c8b2'}`,
            borderRadius: '16px',
            padding: 'clamp(14px, 1.6cqw, 22px)',
            display: 'grid',
            gridTemplateColumns: '1.35fr 0.85fr',
            gap: '18px',
            alignItems: 'center',
          }}
        >
          <div>
            <div
              className="mono-metric"
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: fallbackMode ? 'var(--accent-terra)' : 'var(--bg-forest)',
              }}
            >
              {fallbackMode
                ? 'fallback_used: true | model_version: local-template-v1.0'
                : 'fallback_used: false | model_version: gemini-3.5-flash-lite'}
            </div>
            <p style={{ margin: '8px 0 0', fontSize: 'clamp(11px, 1.05cqw, 14px)', lineHeight: 1.55 }}>
              {recommendedQty === 0
                ? '"Stok Susu UHT saat ini masih mencukupi proyeksi besok. Tidak perlu membuat pesan restock ke supplier."'
                : fallbackMode
                  ? `"Halo Supplier Susu Diamond, kami dari Hidji Coffee & Matcha ingin memesan Susu UHT sebanyak ${recommendedQty} liter (contoh simulasi) untuk operasional besok. Mohon konfirmasi ketersediaannya."`
                  : `"Halo Supplier Susu Diamond, kami dari Hidji Coffee & Matcha (Farmasi UGM) bermaksud memesan Susu UHT sebanyak ${recommendedQty} liter (contoh simulasi) untuk pengiriman besok pagi. Terima kasih."`}
            </p>
          </div>
          <div
            style={{
              background: '#ffffff',
              borderRadius: '12px',
              padding: '12px 14px',
              fontSize: '12px',
              lineHeight: 1.5,
              border: '1px solid var(--border-hairline)',
            }}
          >
            <strong>Guardrail Aktif:</strong>
            <br />
            Angka tetap berasal dari kalkulator deterministik. Jika Gemini timeout (&gt; 8s) atau melanggar numeric guardrail, draf otomatis beralih ke template lokal.
          </div>
        </div>
      </div>
    </SlideChrome>
  );
}

export function Slide11Evaluation() {
  const verifiedStats = [
    ['34/34', 'Test Otomatis AI (pytest -v)', 'Semua router, fallback, & guardrail lulus'],
    ['0,889', 'Holdout Macro-F1 (tfidf-logreg-v1.1)', '0,53 ms CPU lokal vs BiLSTM 0,856 (160 ms)'],
    ['12/12', 'Penolakan Luar Konteks', 'Pertanyaan di luar domain ditolak sopan'],
    ['34/34', 'Audit Forecast Bahan Baku', '6 Ridge + 14 MA5 baseline + 14 MA5 guardrail'],
  ];

  return (
    <SlideChrome theme="forest" tag="Testing & AI Evaluation" tagTone="tan" num="11">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(12px, 1.6cqw, 22px)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <h2
            className="h-display"
            style={{ fontSize: 'clamp(22px, 2.8cqw, 38px)', color: 'var(--ink-light)' }}
          >
            Tested for Real Operational Needs
          </h2>
          <span className="mono-metric" style={{ fontSize: '11px', color: 'var(--accent-mint)' }}>
            Uji Staf Nyata: 8/9 Pertanyaan Operasional Tepat
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: 'clamp(10px, 1.2cqw, 16px)',
          }}
        >
          {verifiedStats.map(([num, title, sub]) => (
            <div
              key={title}
              style={{
                background: 'var(--surface-dark-tile)',
                border: '1px solid var(--surface-dark-border)',
                borderRadius: '14px',
                padding: 'clamp(12px, 1.4cqw, 18px)',
              }}
            >
              <div
                className="mono-metric"
                style={{
                  fontSize: 'clamp(20px, 2.2cqw, 30px)',
                  fontWeight: 700,
                  color: 'var(--accent-mint)',
                }}
              >
                {num}
              </div>
              <div style={{ fontWeight: 700, fontSize: 'clamp(11px, 1cqw, 14px)', marginTop: 6 }}>
                {title}
              </div>
              <div style={{ fontSize: 'clamp(10px, 0.85cqw, 12px)', color: 'var(--ink-light-muted)', marginTop: 6 }}>
                {sub}
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.1fr 0.9fr',
            gap: '14px',
            alignItems: 'stretch',
          }}
        >
          <div
            style={{
              background: '#113a2c',
              border: '1px solid #2d624f',
              borderRadius: '14px',
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div className="mono-metric" style={{ fontSize: '11px', color: 'var(--accent-mint)', fontWeight: 700 }}>
              PERBANDINGAN MODEL INTENT (HOLDOUT MACRO-F1)
            </div>
            <div style={{ width: '100%', height: 110 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    { model: 'TF-IDF + LogReg v1.1 (0,53 ms)', f1: 0.889, fill: '#72DC93' },
                    { model: 'Keras BiLSTM (160,44 ms)', f1: 0.856, fill: '#E5B97E' },
                  ]}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 0 }}
                >
                  <XAxis type="number" domain={[0, 1]} hide />
                  <YAxis
                    type="category"
                    dataKey="model"
                    width={175}
                    tick={{ fill: '#e4efe8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#0f281f',
                      border: '1px solid #4d7461',
                      borderRadius: 8,
                      fontSize: 11,
                      color: '#f4f1ea',
                    }}
                  />
                  <Bar dataKey="f1" name="Holdout Macro-F1" radius={[0, 6, 6, 0]} barSize={18}>
                    <Cell fill="#72DC93" />
                    <Cell fill="#E5B97E" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div
            style={{
              background: '#113a2c',
              border: '1px dashed #4a826b',
              borderRadius: '14px',
              padding: 'clamp(12px, 1.4cqw, 18px)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <div>
              <div className="mono-metric" style={{ fontSize: '11px', color: 'var(--accent-tan)', fontWeight: 700 }}>
                SLOT QA TRACKER &amp; BUG LOG (WASIMA)
              </div>
              <div style={{ fontSize: 'clamp(11px, 1cqw, 13px)', marginTop: 6, color: '#e4efe8' }}>
                Total skenario E2E: [XX] | Berhasil: [XX] | Pass rate: [XX]% | Bug diselesaikan: [XX/XX]
              </div>
            </div>
            <div
              className="mono-metric"
              style={{
                textAlign: 'center',
                padding: '10px',
              borderRadius: '10px',
              background: '#0d2b20',
              fontSize: '10px',
              color: '#9fc0ae',
            }}
          >
            [SLOT SCREENSHOT GOOGLE SHEET TEST TRACKER]
          </div>
          </div>
        </div>
      </div>
    </SlideChrome>
  );
}

export function Slide12Validation() {
  return (
    <SlideChrome theme="cream" tag="UMKM Validation" tagTone="terra" num="12">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.05fr 1fr',
          gap: 'clamp(18px, 2.5cqw, 40px)',
          alignItems: 'center',
          height: '100%',
        }}
      >
        <div
          style={{
            height: '86%',
            minHeight: 'clamp(220px, 25cqw, 350px)',
            background: 'var(--surface-recessed)',
            borderRadius: '20px',
            border: '2px dashed #b9b09f',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            textAlign: 'center',
            gap: '8px',
          }}
        >
          <span className="mono-metric" style={{ fontWeight: 700, fontSize: '12px', color: 'var(--bg-forest)' }}>
            [SLOT FOTO WAWANCARA &amp; DEMO UAT GERAI HIDJI]
          </span>
          <span style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
            Lokasi: Area Fakultas Farmasi UGM bersama General Manager Mas Yasa
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h2
            className="h-display"
            style={{ fontSize: 'clamp(22px, 2.8cqw, 38px)', color: 'var(--bg-forest)' }}
          >
            Built with Hidji, Validated with Hidji
          </h2>

          <div
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              border: '1px solid var(--border-hairline)',
              padding: 'clamp(14px, 1.6cqw, 22px)',
            }}
          >
            <div className="mono-metric" style={{ fontSize: '11px', fontWeight: 700, color: 'var(--accent-terra)' }}>
              MASUKAN AKTUAL GM (ADYATMA BHANU ARYASATYA / MAS YASA)
            </div>
            <p style={{ margin: '8px 0 0', fontSize: 'clamp(12px, 1.1cqw, 15px)', lineHeight: 1.55, color: 'var(--ink-body)' }}>
              [Masukkan kutipan feedback aktual dari sesi UAT langsung di gerai Hidji beserta tindak lanjut perbaikan tim.]
            </p>
          </div>

          <div style={{ fontSize: 'clamp(11px, 1cqw, 13px)', color: 'var(--ink-muted)' }}>
            Validasi lapangan memastikan alur kasir, pemantauan warna stok, dan draf WhatsApp sesuai kebiasaan operasional kedai.
          </div>
        </div>
      </div>
    </SlideChrome>
  );
}

export function Slide13RoadmapTeam() {
  const [view, setView] = useState('team');

  const roadmap = [
    ['Bulan 1', 'Onboarding & Pilot', 'Panduan pengguna, verifikasi 36 master bahan, satuan, BOM 24 menu, dan batas minimum.'],
    ['Bulan 2', 'Operational Adoption', 'Pembiasaan transaksi & koreksi stok harian serta pengumpulan data konsumsi nyata.'],
    ['Bulan 3', 'Evaluation & Tuning', 'Kalibrasi model forecasting dari data nyata, penyempurnaan UX, serta audit keamanan akses.'],
  ];

  return (
    <SlideChrome theme="cream" tag="Tim & Roadmap" tagTone="forest" num="13">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(10px, 1.4cqw, 18px)', height: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <h2
            className="h-display"
            style={{ fontSize: 'clamp(20px, 2.5cqw, 34px)', color: 'var(--bg-forest)' }}
          >
            {view === 'team' ? 'Kolaborasi Tiga Learning Path (A26-CS111)' : 'Roadmap Implementasi 3 Bulan (Usulan)'}
          </h2>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              onClick={() => setView('team')}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                border: '1px solid var(--bg-forest)',
                cursor: 'pointer',
                fontSize: '11px',
                fontWeight: 700,
                background: view === 'team' ? 'var(--bg-forest)' : '#ffffff',
                color: view === 'team' ? '#ffffff' : 'var(--bg-forest)',
              }}
            >
              Tim Matchamind (6)
            </button>
            <button
              type="button"
              onClick={() => setView('roadmap')}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                border: '1px solid var(--bg-forest)',
                cursor: 'pointer',
                fontSize: '11px',
                fontWeight: 700,
                background: view === 'roadmap' ? 'var(--bg-forest)' : '#ffffff',
                color: view === 'roadmap' ? '#ffffff' : 'var(--bg-forest)',
              }}
            >
              Roadmap &amp; Mitigasi
            </button>
          </div>
        </div>

        {view === 'team' ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 'clamp(10px, 1.2cqw, 16px)',
              flex: 1,
            }}
          >
            {TEAM_MEMBERS.map((m) => (
              <div
                key={m.name}
                style={{
                  background: m.pastel,
                  borderRadius: '16px',
                  padding: 'clamp(12px, 1.4cqw, 18px)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span
                      style={{
                        alignSelf: 'flex-start',
                        background: '#ffffff',
                        color: 'var(--ink-dark)',
                        borderRadius: '999px',
                        padding: '4px 11px',
                        fontSize: '10px',
                        fontWeight: 700,
                      }}
                    >
                      {m.role}
                    </span>
                    <span
                      className="mono-metric"
                      style={{ fontSize: '10px', fontWeight: 600, color: m.textTone, opacity: 0.8 }}
                    >
                      {m.github}
                    </span>
                  </div>
                  <img
                    src={m.avatar}
                    alt={m.name}
                    style={{
                      width: 'clamp(52px, 5.5cqw, 72px)',
                      height: 'clamp(52px, 5.5cqw, 72px)',
                      borderRadius: '999px',
                      objectFit: 'cover',
                      border: '2px solid #ffffff',
                      boxShadow: '0 6px 14px rgba(0, 0, 0, 0.08)',
                      background: '#ffffff',
                      flexShrink: 0,
                    }}
                  />
                </div>
                <div>
                  <div
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontWeight: 700,
                      fontSize: 'clamp(14px, 1.3cqw, 18px)',
                      color: 'var(--ink-dark)',
                    }}
                  >
                    {m.name}
                  </div>
                  <div
                    style={{
                      fontSize: 'clamp(10px, 0.9cqw, 12px)',
                      color: m.textTone,
                      marginTop: 5,
                      lineHeight: 1.45,
                    }}
                  >
                    {m.focus}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
              {roadmap.map(([bulan, judul, ket]) => (
                <div
                  key={bulan}
                  style={{
                    background: '#ffffff',
                    borderRadius: '14px',
                    border: '1px solid var(--border-hairline)',
                    padding: '16px',
                  }}
                >
                  <div className="mono-metric" style={{ fontSize: '11px', fontWeight: 700, color: 'var(--accent-terra)' }}>
                    {bulan}
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '17px', marginTop: 4 }}>
                    {judul}
                  </div>
                  <p style={{ fontSize: '12px', color: 'var(--ink-body)', lineHeight: 1.5, margin: '8px 0 0' }}>{ket}</p>
                </div>
              ))}
            </div>
            <div
              style={{
                background: 'var(--surface-sand)',
                borderRadius: '14px',
                padding: '14px 18px',
                fontSize: '12px',
                lineHeight: 1.55,
              }}
            >
              <strong>Mitigasi Risiko Utama:</strong> Data historis terbatas (evaluasi berkala), kesalahan satuan (validasi skema), WiFi tidak stabil (IndexedDB queue), keamanan (JWT + proxy backend), rekomendasi AI (fallback lokal + persetujuan GM).
            </div>
          </div>
        )}
      </div>
    </SlideChrome>
  );
}

export function Slide14Closing() {
  return (
    <SlideChrome theme="forest" tag="Closing" tagTone="tan" num="14">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          height: '100%',
          gap: 'clamp(14px, 2cqw, 26px)',
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: '14px',
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          {[
            ['< 2 Menit', 'Target input koreksi stok (5 bahan utama)'],
            ['70% (Simulasi)', 'Potensi efisiensi waktu cek stok (10 -> 3 mnt)'],
            ['Human-in-the-Loop', 'Keputusan akhir tetap di tangan GM'],
          ].map(([k, v]) => (
            <div
              key={k}
              style={{
                background: 'var(--surface-dark-tile)',
                border: '1px solid var(--surface-dark-border)',
                borderRadius: '14px',
                padding: '10px 16px',
              }}
            >
              <div className="mono-metric" style={{ color: 'var(--accent-mint)', fontWeight: 700, fontSize: '15px' }}>
                {k}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--ink-light-muted)', marginTop: 3 }}>{v}</div>
            </div>
          ))}
        </div>

        <h2
          className="h-display"
          style={{
            fontSize: 'clamp(32px, 5.2cqw, 72px)',
            color: 'var(--ink-light)',
            letterSpacing: '-0.03em',
          }}
        >
          Terima Kasih!
        </h2>

        <p
          style={{
            margin: 0,
            fontSize: 'clamp(13px, 1.35cqw, 19px)',
            color: 'var(--accent-tan)',
            fontWeight: 600,
          }}
        >
          Technology that supports people, not replaces their decisions.
        </p>

        <div style={{ fontSize: 'clamp(10px, 0.95cqw, 13px)', color: 'var(--ink-light-muted)' }}>
          Tim A26-CS111 Matchamind: Alwi, Lulu, Ilyas, Melsindy, Wasima, Yudistira
        </div>
      </div>
    </SlideChrome>
  );
}
