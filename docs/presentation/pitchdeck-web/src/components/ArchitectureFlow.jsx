import { useState } from 'react';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  useEdgesState,
  useNodesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

function HidjiNode({ data }) {
  const isDark = data.variant === 'dark';
  return (
    <div
      style={{
        background: isDark ? '#0e3427' : '#ffffff',
        color: isDark ? '#f5f1e8' : '#0e261c',
        border: `1.5px solid ${isDark ? '#2f5d4b' : '#d5cfc4'}`,
        borderRadius: 12,
        padding: '10px 14px',
        minWidth: 185,
        boxShadow: '0 6px 18px rgba(14, 52, 39, 0.08)',
      }}
    >
      <Handle type="target" position={Position.Left} style={{ background: '#72dc93' }} />
      <div
        className="mono-metric"
        style={{
          fontSize: 9,
          fontWeight: 700,
          color: isDark ? '#72dc93' : '#a85535',
          marginBottom: 4,
        }}
      >
        {data.badge}
      </div>
      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13 }}>
        {data.title}
      </div>
      <div
        style={{
          fontSize: 10,
          opacity: isDark ? 0.85 : 0.78,
          marginTop: 4,
          lineHeight: 1.4,
        }}
      >
        {data.subtitle}
      </div>
      <Handle type="source" position={Position.Right} style={{ background: '#0e3427' }} />
    </div>
  );
}

const nodeTypes = { hidji: HidjiNode };

const INITIAL_NODES = [
  {
    id: 'pwa-barista',
    type: 'hidji',
    position: { x: 20, y: 40 },
    data: {
      badge: 'CLIENT PWA',
      title: 'Barista (/pos)',
      subtitle: 'Transaksi BOM + IndexedDB offline queue',
      detail: 'React 18 + Vite + Tailwind v4. Menyimpan antrean offline dengan client_request_id agar bebas duplikasi saat sinkronisasi.',
    },
  },
  {
    id: 'pwa-gm',
    type: 'hidji',
    position: { x: 20, y: 200 },
    data: {
      badge: 'CLIENT PWA',
      title: 'General Manager (/gm)',
      subtitle: 'Closing, grafik proyeksi, & draf wa.me',
      detail: 'Menampilkan status stok Aman/Menipis/Habis, koreksi stok closing, asisten chat, dan persetujuan akhir draf WhatsApp.',
    },
  },
  {
    id: 'express',
    type: 'hidji',
    position: { x: 280, y: 115 },
    data: {
      badge: 'EXPRESS 5 GATEWAY',
      title: 'Backend Security Proxy',
      subtitle: 'JWT + RBAC + Joi + X-Internal-Key',
      detail: 'Frontend dilarang memanggil AI langsung. Express memvalidasi payload dan menjaga GEMINI_API_KEY & INTERNAL_KEY tetap di server.',
    },
  },
  {
    id: 'neon',
    type: 'hidji',
    position: { x: 280, y: 270 },
    data: {
      badge: 'NEON POSTGRES',
      variant: 'dark',
      title: 'Prisma ORM + inference_logs',
      subtitle: '36 bahan, 24 menu, mutasi, & log AI',
      detail: 'Menyimpan master bahan, resep BOM, transaksi POS, mutasi stok, serta audit trail inferensi AI (intent, confidence, latency).',
    },
  },
  {
    id: 'intent',
    type: 'hidji',
    position: { x: 560, y: 20 },
    data: {
      badge: 'LAYER 1 LOKAL',
      title: 'Intent NLP (tfidf-logreg-v1.1)',
      subtitle: 'Macro-F1 0,889 | 0,53 ms | 6 Intent',
      detail: 'Model mandiri lokal dengan normalisasi slang dan ekstraksi entitas KB. Menolak 12/12 pertanyaan luar konteks.',
    },
  },
  {
    id: 'forecast',
    type: 'hidji',
    position: { x: 560, y: 145 },
    data: {
      badge: 'DATA SCIENCE',
      title: 'Forecast Adapter (Ridge + MA5)',
      subtitle: '34/34 Bahan Normal | Guardrail 0,25x-3,0x',
      detail: 'Mengonversi histori penjualan 14 hari ke prediksi harian + routing MA5 & sanity guardrail.',
    },
  },
  {
    id: 'rag-gemini',
    type: 'hidji',
    position: { x: 560, y: 270 },
    data: {
      badge: 'LAYER 2 GEN-AI',
      variant: 'dark',
      title: 'RAG + Gemini + Fallback',
      subtitle: 'Kalkulator deterministik & Numeric Guard',
      detail: 'Kuantitas dihitung kode deterministik; RAG TF-IDF atas KB Hidji + Gemini API menyusun narasi & draf WA dengan fallback lokal.',
    },
  },
];

const INITIAL_EDGES = [
  { id: 'e1', source: 'pwa-barista', target: 'express', label: 'JWT', markerEnd: { type: MarkerType.ArrowClosed } },
  { id: 'e2', source: 'pwa-gm', target: 'express', label: 'JWT', markerEnd: { type: MarkerType.ArrowClosed } },
  { id: 'e3', source: 'express', target: 'neon', animated: true, markerEnd: { type: MarkerType.ArrowClosed } },
  { id: 'e4', source: 'express', target: 'intent', label: 'Internal Key', markerEnd: { type: MarkerType.ArrowClosed } },
  { id: 'e5', source: 'express', target: 'forecast', markerEnd: { type: MarkerType.ArrowClosed } },
  { id: 'e6', source: 'express', target: 'rag-gemini', markerEnd: { type: MarkerType.ArrowClosed } },
];

export function ArchitectureFlow() {
  const [nodes, , onNodesChange] = useNodesState(INITIAL_NODES);
  const [edges, , onEdgesChange] = useEdgesState(INITIAL_EDGES);
  const [selected, setSelected] = useState(INITIAL_NODES[2].data);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 250px', gap: 12, height: '100%', minHeight: 0 }}>
      <div
        style={{
          borderRadius: 12,
          border: '1px solid var(--border-hairline)',
          overflow: 'hidden',
          background: '#faf8f3',
          height: '100%',
        }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          onNodeClick={(_, node) => setSelected(node.data)}
          fitView
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#dfd8c8" gap={20} size={1} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      <div
        style={{
          background: '#ffffff',
          border: '1px solid var(--border-hairline)',
          borderRadius: 12,
          padding: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div className="mono-metric" style={{ fontSize: 10, fontWeight: 700, color: 'var(--accent-terra)' }}>
          {selected.badge}
        </div>
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, color: 'var(--bg-forest)' }}>
          {selected.title}
        </div>
        <p style={{ fontSize: 12, lineHeight: 1.55, color: 'var(--ink-body)', margin: 0 }}>
          {selected.detail}
        </p>
        <div style={{ marginTop: 'auto', fontSize: 10, color: 'var(--ink-muted)' }}>
          Klik atau geser node di kanvas untuk inspeksi arsitektur.
        </div>
      </div>
    </div>
  );
}
