import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { SlideChrome } from '../SlideChrome';
import { ArchitectureFlow } from '../ArchitectureFlow';

export function Slide01Cover() {
  return (
    <section className="slide-canvas slide-canvas--forest" aria-label="Slide 01: Cover">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 'clamp(11px, 1.1cqw, 15px)',
          color: 'var(--ink-light-muted)',
          fontWeight: 500,
        }}
      >
        <span>Capstone Asah 2026 | Tim A26-CS111 Matchamind</span>
        <span className="mono-metric" style={{ fontWeight: 700 }}>
          2026
        </span>
      </div>

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1fr 1.05fr',
          alignItems: 'center',
          gap: 'clamp(20px, 3cqw, 44px)',
          minHeight: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: 'clamp(14px, 1.8cqw, 24px)',
          }}
        >
          <div
            style={{
              background: 'var(--bg-cream)',
              borderRadius: '20px',
              padding: 'clamp(14px, 1.8cqw, 22px) clamp(20px, 2.5cqw, 32px)',
              boxShadow: '0 14px 32px rgba(0, 0, 0, 0.24)',
              border: '1px solid #dfd7c7',
            }}
          >
            <img
              src="/assets/logo_hidji.png"
              alt="Logo Hidji Coffee and Matcha"
              style={{
                width: 'clamp(170px, 20cqw, 270px)',
                height: 'auto',
                display: 'block',
              }}
            />
          </div>

          <h1
            className="h-display"
            style={{
              margin: 0,
              fontSize: 'clamp(28px, 3.4cqw, 46px)',
              lineHeight: 1.08,
              color: 'var(--ink-light)',
            }}
          >
            From Manual Inventory{' '}
            <span style={{ color: 'var(--accent-mint)' }}>to Smart Restocking</span>
          </h1>

          <p
            style={{
              margin: 0,
              fontSize: 'clamp(12px, 1.15cqw, 16px)',
              lineHeight: 1.5,
              color: 'var(--ink-light-muted)',
              maxWidth: '46ch',
            }}
          >
            Sistem manajemen stok bahan baku berbasis resep BOM, prediksi kebutuhan harian, dan asisten restock deterministik.
          </p>
        </div>

        <div
          style={{
            background: '#0f2f23',
            border: '1px solid #2e6551',
            borderRadius: '22px',
            padding: '10px',
            boxShadow: '0 22px 48px rgba(0, 0, 0, 0.36)',
          }}
        >
          <img
            src="/assets/gerai_hidji.jpg"
            alt="Operasional Gerai Hidji Coffee and Matcha"
            style={{
              width: '100%',
              aspectRatio: '4 / 3',
              objectFit: 'cover',
              objectPosition: 'center',
              borderRadius: '14px',
              display: 'block',
            }}
          />
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '8px 6px 2px',
              fontSize: 'clamp(10px, 0.85cqw, 12px)',
              color: '#b7d0c2',
            }}
          >
            <span style={{ fontWeight: 600 }}>Gerai Hidji Coffee &amp; Matcha</span>
            <span className="mono-metric" style={{ color: 'var(--accent-mint)' }}>
              FARMASI UGM
            </span>
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 'clamp(10px, 0.95cqw, 13px)',
          color: '#88a797',
        }}
      >
        <span>Hidji Coffee &amp; Matcha (Fakultas Farmasi UGM)</span>
        <span>Sistem Persediaan &amp; Rekomendasi Restock</span>
      </div>
    </section>
  );
}

export function Slide02Profile() {
  return (
    <SlideChrome theme="forest" tag="Profil Mitra UMKM" tagTone="tan" num="02">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          height: '100%',
          gap: 'clamp(14px, 2cqw, 28px)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '8px',
          }}
        >
          <span
            className="mono-metric"
            style={{
              padding: '6px 14px',
              borderRadius: '999px',
              border: '1px solid #356754',
              background: 'var(--surface-dark-tile)',
              fontSize: 'clamp(10px, 0.9cqw, 12px)',
              color: 'var(--ink-light-muted)',
            }}
          >
            FARMASI UGM
          </span>
          <span
            className="mono-metric"
            style={{
              padding: '6px 14px',
              borderRadius: '999px',
              border: '1px solid #356754',
              background: 'var(--surface-dark-tile)',
              fontSize: 'clamp(10px, 0.9cqw, 12px)',
              color: 'var(--accent-mint)',
            }}
          >
            SENIN - JUMAT | 09.00 - 17.00
          </span>
        </div>

        <div style={{ maxWidth: '88%' }}>
          <p
            className="mono-metric"
            style={{
              margin: '0 0 12px',
              color: 'var(--accent-mint)',
              fontSize: 'clamp(11px, 1cqw, 13px)',
              fontWeight: 700,
              letterSpacing: '0.06em',
            }}
          >
            AFFORDABLE COFFEE FOR CAMPUS LIFE
          </p>
          <h2
            className="h-display"
            style={{
              fontSize: 'clamp(22px, 3.2cqw, 44px)',
              lineHeight: 1.24,
              color: 'var(--ink-light)',
            }}
          >
            Hidji Coffee &amp; Matcha melayani mahasiswa dengan konsep grab-and-go dan pesanan daring, berkomitmen menjaga harga tetap terjangkau.
          </h2>
          <p
            className="p-lead"
            style={{
              marginTop: 'clamp(12px, 1.8cqw, 22px)',
              color: 'var(--ink-light-muted)',
              maxWidth: '78%',
            }}
          >
            Dioperasikan oleh 4 barista part-time dan General Manager (Mas Yasa). Tanpa menaikkan harga jual, pengendalian stok bahan baku menjadi kunci menjaga margin dan ketersediaan menu.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 'clamp(10px, 1.4cqw, 18px)',
            borderTop: '1px solid #285b48',
            paddingTop: 'clamp(10px, 1.3cqw, 16px)',
          }}
        >
          {[
            ['Model Layanan', 'Grab-and-go, ojol, dan pesanan DM'],
            ['Katalog Menu', '24 menu (kopi, matcha, non-kopi)'],
            ['Batasan Data', 'Fokus volume bahan, tanpa data omzet/HPP'],
          ].map(([k, v]) => (
            <div key={k}>
              <div
                style={{
                  fontSize: 'clamp(10px, 0.85cqw, 12px)',
                  color: 'var(--accent-tan)',
                  fontWeight: 700,
                }}
              >
                {k}
              </div>
              <div style={{ fontSize: 'clamp(11px, 1.05cqw, 14px)', marginTop: 3 }}>
                {v}
              </div>
            </div>
          ))}
        </div>
      </div>
    </SlideChrome>
  );
}

export function Slide03Problem() {
  const rings = [
    {
      label: 'Kertas',
      ring: '#DFC9AE',
      caption: 'Pencatatan stok manual harian',
    },
    {
      label: 'WiFi Lag',
      ring: '#A85535',
      caption: 'Kendala jaringan pada mesin POS',
    },
    {
      label: 'Eceran',
      ring: '#A85535',
      caption: 'Belanja darurat menggerus margin',
    },
    {
      label: '4 Barista',
      ring: '#72DC93',
      caption: 'Staf part-time tanpa naikkan harga',
    },
  ];

  return (
    <SlideChrome theme="cream" tag="The Problem" tagTone="terra" num="03">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1.25fr',
          gap: 'clamp(20px, 3cqw, 48px)',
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
            style={{
              fontSize: 'clamp(22px, 3.1cqw, 42px)',
              color: 'var(--bg-forest)',
            }}
          >
            Ketika stok habis, peluang penjualan ikut hilang
          </h2>
          <p className="p-lead" style={{ color: 'var(--ink-body)' }}>
            Pencatatan stok di kertas memakan waktu, dokumen rawan hilang, dan bahan menipis sering baru disadari saat jam ramai sehingga memaksa belanja darurat eceran.
          </p>
        </div>

        <div
          style={{
            background: 'var(--surface-recessed)',
            borderRadius: 'clamp(16px, 2cqw, 26px)',
            padding: 'clamp(12px, 1.8cqw, 24px)',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 'clamp(10px, 1.4cqw, 18px)',
          }}
        >
          {rings.map((item) => (
            <div
              key={item.label}
              style={{
                background: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e3ddd0',
                padding: 'clamp(12px, 1.4cqw, 18px)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 'clamp(8px, 1cqw, 14px)',
              }}
            >
              <div
                style={{
                  width: 'clamp(64px, 7.8cqw, 102px)',
                  height: 'clamp(64px, 7.8cqw, 102px)',
                  borderRadius: '999px',
                  border: `6px solid ${item.ring}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: 'clamp(12px, 1.3cqw, 18px)',
                  color: 'var(--ink-dark)',
                  textAlign: 'center',
                }}
              >
                {item.label}
              </div>
              <div
                style={{
                  background: 'var(--bg-cream)',
                  border: '1px solid var(--border-soft)',
                  borderRadius: '999px',
                  padding: '6px 12px',
                  fontSize: 'clamp(9px, 0.9cqw, 12px)',
                  fontWeight: 600,
                  textAlign: 'center',
                  color: 'var(--ink-dark)',
                  width: '100%',
                }}
              >
                {item.caption}
              </div>
            </div>
          ))}
        </div>
      </div>
    </SlideChrome>
  );
}

export function Slide04Comparison() {
  const rows = [
    ['Pencatatan Digital & Resep BOM', 'Otomatis (24 Menu)', 'Manual Kertas', 'Bervariasi'],
    ['Independen dari Mesin POS', 'Ya (Mandiri)', 'Ya', 'Bergantung POS'],
    ['Cache Offline & Sinkronisasi', 'IndexedDB Queue', 'Terbatas', 'Bergantung WiFi'],
    ['Proyeksi Kebutuhan Bahan', 'Ridge + MA5', 'Perkiraan Manual', 'Sering Berbayar'],
    ['Draf Restock AI + Approval GM', 'Gemini + Fallback', 'Tulis Manual', 'Tidak Tersedia'],
  ];

  return (
    <SlideChrome theme="cream" tag="Competitive Advantage" tagTone="forest" num="04">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '0.78fr 1.65fr',
          gap: 'clamp(18px, 2.5cqw, 36px)',
          alignItems: 'center',
          height: '100%',
        }}
      >
        <div>
          <h2
            className="h-display"
            style={{
              fontSize: 'clamp(22px, 2.8cqw, 38px)',
              color: 'var(--bg-forest)',
            }}
          >
            Mengapa dibutuhkan solusi yang berbeda?
          </h2>
          <p
            className="p-lead"
            style={{ color: 'var(--ink-body)', marginTop: 'clamp(10px, 1.4cqw, 18px)' }}
          >
            Dibanding pencatatan manual atau POS/ERP umum yang bergantung pada jaringan stabil, aplikasi mandiri fokus ke mutasi bahan fisik Hidji.
          </p>
        </div>

        <div style={{ position: 'relative' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: 'clamp(10px, 1cqw, 14px)',
            }}
          >
            <thead>
              <tr>
                <th style={{ textAlign: 'left', padding: '12px 10px', color: 'var(--ink-muted)' }}>
                  Aspek Operasional
                </th>
                <th
                  style={{
                    textAlign: 'center',
                    padding: '14px 12px',
                    background: 'var(--surface-sand)',
                    borderTopLeftRadius: '18px',
                    borderTopRightRadius: '18px',
                    fontFamily: 'var(--font-display)',
                    fontSize: 'clamp(14px, 1.4cqw, 20px)',
                    fontWeight: 800,
                    color: 'var(--bg-forest)',
                  }}
                >
                  hidji app
                </th>
                <th style={{ textAlign: 'center', padding: '12px 10px', color: 'var(--ink-muted)' }}>
                  Kertas / Sheet
                </th>
                <th style={{ textAlign: 'center', padding: '12px 10px', color: 'var(--ink-muted)' }}>
                  POS / ERP Umum
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([aspect, hidjiVal, manualVal, posVal], idx) => {
                const isLast = idx === rows.length - 1;
                return (
                  <tr key={aspect} style={{ borderTop: '1px solid var(--border-hairline)' }}>
                    <td style={{ padding: 'clamp(10px, 1.1cqw, 15px) 10px', fontWeight: 600 }}>
                      {aspect}
                    </td>
                    <td
                      style={{
                        textAlign: 'center',
                        padding: 'clamp(10px, 1.1cqw, 15px) 12px',
                        background: 'var(--surface-sand)',
                        borderBottomLeftRadius: isLast ? '18px' : 0,
                        borderBottomRightRadius: isLast ? '18px' : 0,
                        fontWeight: 700,
                        color: 'var(--bg-forest)',
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <Check size={14} color="#0e3427" />
                        {hidjiVal}
                      </span>
                    </td>
                    <td
                      style={{
                        textAlign: 'center',
                        padding: 'clamp(10px, 1.1cqw, 15px) 10px',
                        color: 'var(--ink-muted)',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <X size={13} color="#9aa19c" />
                        {manualVal}
                      </span>
                    </td>
                    <td
                      style={{
                        textAlign: 'center',
                        padding: 'clamp(10px, 1.1cqw, 15px) 10px',
                        color: 'var(--ink-muted)',
                      }}
                    >
                      {posVal}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </SlideChrome>
  );
}

export function Slide05TwoRoles() {
  const [phoneTab, setPhoneTab] = useState('gm');

  const tiles = [
    [
      'Barista: Kasir POS (/pos)',
      'Konfirmasi pesanan dan potong stok bahan baku otomatis via resep BOM.',
      'var(--accent-mint)',
    ],
    [
      'Offline Queue (IndexedDB)',
      'Transaksi tersimpan lokal saat WiFi kampus terputus dengan client_request_id.',
      'var(--accent-mint)',
    ],
    [
      'GM: Closing & Monitoring',
      'Pantau status stok (Aman, Menipis, Habis) dan catat koreksi fisik closing.',
      'var(--accent-tan)',
    ],
    [
      'Restock Advisor & wa.me',
      'Proyeksi Ridge + MA5 dan draf pesan WhatsApp dengan persetujuan GM.',
      'var(--accent-tan)',
    ],
  ];

  return (
    <SlideChrome theme="forest" tag="One Inventory, Two Roles" tagTone="tan" num="05">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.45fr 0.85fr',
          gap: 'clamp(20px, 3cqw, 44px)',
          alignItems: 'center',
          height: '100%',
        }}
      >
        <div>
          <h2
            className="h-display"
            style={{
              fontSize: 'clamp(22px, 3cqw, 40px)',
              color: 'var(--ink-light)',
            }}
          >
            Satu inventori untuk dua peran operasional
          </h2>
          <p
            className="p-lead"
            style={{
              color: 'var(--ink-light-muted)',
              marginTop: 'clamp(8px, 1cqw, 14px)',
              maxWidth: '92%',
            }}
          >
            Di luar scope MVP: pemesanan pelanggan, absensi, pembukuan keuangan, WhatsApp Gateway otomatis, dan integrasi perangkat kasir lama.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 'clamp(10px, 1.2cqw, 16px)',
              marginTop: 'clamp(14px, 1.8cqw, 24px)',
            }}
          >
            {tiles.map(([title, desc, color]) => (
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
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: 'clamp(12px, 1.2cqw, 16px)',
                    color,
                  }}
                >
                  {title}
                </div>
                <div
                  style={{
                    fontSize: 'clamp(10px, 0.95cqw, 13px)',
                    color: '#d8e6dd',
                    lineHeight: 1.45,
                    marginTop: 6,
                  }}
                >
                  {desc}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Phone Mockup */}
        <div
          style={{
            justifySelf: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              background: '#0f2b20',
              border: '1px solid #2d624f',
              borderRadius: '999px',
              padding: '3px',
              gap: '4px',
            }}
          >
            {[
              ['barista', 'Kasir Barista (/pos)'],
              ['gm', 'Dashboard GM (/gm)'],
            ].map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPhoneTab(mode)}
                style={{
                  border: 'none',
                  borderRadius: '999px',
                  padding: '5px 12px',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: phoneTab === mode ? 'var(--accent-mint)' : 'transparent',
                  color: phoneTab === mode ? 'var(--ink-dark)' : '#c4d8cd',
                  transition: 'all 0.18s ease',
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div
            style={{
              height: 'clamp(340px, 37cqw, 445px)',
              aspectRatio: '9 / 19.5',
              background: '#111a15',
              borderRadius: '28px',
              padding: '7px',
              border: '2px solid #4d7461',
              boxShadow: '0 22px 48px rgba(0, 0, 0, 0.45)',
              display: 'flex',
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: '21px',
                overflow: 'hidden',
                background: '#151412',
              }}
            >
              <img
                src={phoneTab === 'gm' ? '/assets/pwa_gm.jpg' : '/assets/pwa_barista.jpg'}
                alt={phoneTab === 'gm' ? 'PWA Dashboard GM' : 'PWA Kasir Barista'}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center',
                  display: 'block',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </SlideChrome>
  );
}

export function Slide06Architecture() {
  const [archMode, setArchMode] = useState('static');

  return (
    <SlideChrome theme="cream" tag="System & 2-Layer AI" tagTone="forest" num="06" showWatermark={false}>
      <div
        style={{
          display: 'grid',
          gridTemplateRows: 'auto 1fr',
          gap: 'clamp(8px, 1.1cqw, 14px)',
          height: '100%',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <h2
            className="h-display"
            style={{ fontSize: 'clamp(20px, 2.3cqw, 30px)', color: 'var(--bg-forest)' }}
          >
            Arsitektur Terdesentralisasi &amp; 2-Layer AI
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {[
              ['static', 'Diagram FigCraft'],
              ['interactive', 'Eksplorasi Interaktif'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setArchMode(key)}
                style={{
                  border: '1px solid var(--border-hairline)',
                  borderRadius: '999px',
                  padding: '5px 12px',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: archMode === key ? 'var(--bg-forest)' : '#ffffff',
                  color: archMode === key ? '#ffffff' : 'var(--ink-dark)',
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            background: '#ffffff',
            border: '1px solid var(--border-hairline)',
            borderRadius: '14px',
            padding: '8px',
            display: archMode === 'static' ? 'flex' : 'block',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 0,
            width: '100%',
            overflow: 'hidden',
          }}
        >
          {archMode === 'static' ? (
            <img
              src="/assets/diagram_arsitektur_ai.png"
              alt="Diagram Arsitektur Terdesentralisasi dan 2-Layer AI Hidji"
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
                borderRadius: '8px',
              }}
            />
          ) : (
            <ArchitectureFlow />
          )}
        </div>
      </div>
    </SlideChrome>
  );
}

export function Slide07Capabilities() {
  const features = [
    ['01', 'Digital Stock Closing', 'Pengganti buku kertas untuk koreksi stok & stok masuk (target < 2 menit untuk 5 bahan utama).'],
    ['02', 'BOM-Based Deduction', 'Konfirmasi transaksi POS langsung mengurangi bahan baku sesuai resep 24 menu (48 varian).'],
    ['03', 'Stock Monitoring', 'Indikator warna otomatis Aman, Menipis, dan Habis berdasarkan batas minimum tiap bahan.'],
    ['04', 'Demand Forecasting', 'Proyeksi kebutuhan harian berbasis histori penjualan menggunakan Ridge Bundle v1 + routing MA5.'],
    ['05', 'AI-Assisted Restock', 'Kalkulasi deterministik, lightweight RAG SOP/resep, serta draf pesan WhatsApp dengan persetujuan GM.'],
  ];

  return (
    <SlideChrome theme="cream" tag="Core Capabilities" tagTone="forest" num="07">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(12px, 1.8cqw, 24px)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <h2
            className="h-display"
            style={{ fontSize: 'clamp(22px, 2.8cqw, 38px)', color: 'var(--bg-forest)' }}
          >
            Turning Inventory Data into Action
          </h2>
          <span style={{ fontSize: 'clamp(11px, 1cqw, 14px)', color: 'var(--ink-muted)' }}>
            Lima kemampuan utama MVP Hidji
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 'clamp(10px, 1.2cqw, 16px)',
          }}
        >
          {features.slice(0, 3).map(([code, title, desc]) => (
            <div
              key={code}
              style={{
                background: '#ffffff',
                border: '1px solid var(--border-hairline)',
                borderRadius: '14px',
                padding: 'clamp(12px, 1.4cqw, 20px)',
              }}
            >
              <div
                className="mono-metric"
                style={{
                  fontSize: 'clamp(11px, 1cqw, 13px)',
                  fontWeight: 700,
                  color: 'var(--accent-terra)',
                }}
              >
                {code}
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: 'clamp(14px, 1.35cqw, 19px)',
                  marginTop: 6,
                  color: 'var(--ink-dark)',
                }}
              >
                {title}
              </div>
              <p
                style={{
                  fontSize: 'clamp(10px, 0.95cqw, 13px)',
                  lineHeight: 1.5,
                  color: 'var(--ink-body)',
                  margin: '8px 0 0',
                }}
              >
                {desc}
              </p>
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 'clamp(10px, 1.2cqw, 16px)',
          }}
        >
          {features.slice(3).map(([code, title, desc]) => (
            <div
              key={code}
              style={{
                background: 'var(--surface-sand)',
                border: '1px solid #d7cbb8',
                borderRadius: '14px',
                padding: 'clamp(12px, 1.4cqw, 20px)',
                display: 'flex',
                gap: '14px',
                alignItems: 'flex-start',
              }}
            >
              <span
                className="mono-metric"
                style={{
                  background: 'var(--bg-forest)',
                  color: 'var(--ink-light)',
                  borderRadius: '8px',
                  padding: '4px 9px',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                {code}
              </span>
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: 'clamp(14px, 1.35cqw, 19px)',
                    color: 'var(--ink-dark)',
                  }}
                >
                  {title}
                </div>
                <p
                  style={{
                    fontSize: 'clamp(10px, 0.95cqw, 13px)',
                    lineHeight: 1.5,
                    color: 'var(--ink-body)',
                    margin: '6px 0 0',
                  }}
                >
                  {desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </SlideChrome>
  );
}
