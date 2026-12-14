import { useNavigate } from 'react-router-dom';
import { Bot } from 'lucide-react';
import AssistantChatPanel from '../../components/dashboard/AssistantChatPanel';
import { useGmDashboardData } from '../../hooks/useGmDashboardData';

const EXAMPLE_TOPICS = [
  {
    title: 'Cek stok',
    prompt: '“Susu UHT sisa berapa?”',
  },
  {
    title: 'Resep & SOP',
    prompt: '“Menu apa yang pakai sirup karamel?”',
  },
  {
    title: 'Rekomendasi',
    prompt: '“Apa saja yang perlu dibeli?”',
  },
  {
    title: 'Draf pesanan',
    prompt: '“Buatkan draf pesanan ke supplier”',
  },
  {
    title: 'Kendala stok',
    prompt: '“Cup reguler banyak yang rusak”',
  },
];

export default function AsistenPage() {
  const navigate = useNavigate();
  const { chatMutation } = useGmDashboardData();

  function handleNavigateAction(action) {
    if (action?.type !== 'navigate' || !action?.target) return;
    navigate(action.target);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-8">
        <AssistantChatPanel
          onSendMessage={(text) => chatMutation.mutateAsync({ text })}
          isSending={chatMutation.isPending}
          onNavigateAction={handleNavigateAction}
        />
      </div>

      <aside className="lg:col-span-4 space-y-4">
        <section className="rounded-[16px] border border-border bg-card p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-[10px] bg-brand-soft text-brand">
              <Bot className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Bisa ditanyakan</h2>
              <p className="text-xs text-muted-foreground">
                Contoh pertanyaan untuk Asisten Stok
              </p>
            </div>
          </div>

          <ul className="space-y-3">
            {EXAMPLE_TOPICS.map((topic) => (
              <li
                key={topic.title}
                className="rounded-[10px] border border-border bg-background p-3"
              >
                <p className="text-xs font-semibold text-foreground">{topic.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{topic.prompt}</p>
              </li>
            ))}
          </ul>

          <p className="text-[11px] leading-relaxed text-muted-foreground border-t border-border pt-3">
            Di luar topik stok, resep, dan pesanan, asisten akan menolak dengan sopan.
            Angka restock tetap dihitung sistem secara deterministik.
          </p>
        </section>
      </aside>
    </div>
  );
}
