import { useState } from 'react';
import { ArrowRight, Bot, Send, Sparkles } from 'lucide-react';

const QUICK_PROMPTS = [
  'Cek stok yang menipis hari ini',
  'Kalau sirup karamel habis, menu apa yang kena?',
  'Buatkan ringkasan restock besok',
];

export default function AssistantChatPanel({
  onSendMessage,
  isSending = false,
  onNavigateAction,
}) {
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Halo! Saya Asisten Stok Hidji. Tanyakan sisa bahan baku, dampak menu dari resep/SOP, atau rekomendasi restock.',
      sources: [],
      actions: [],
    },
  ]);

  async function submitQuery(textToSend) {
    const trimmed = String(textToSend || '').trim();
    if (!trimmed || isSending) return;

    const userMsgId = `u-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, sender: 'user', text: trimmed },
    ]);
    setInputText('');

    try {
      const reply = await onSendMessage(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text: reply?.answer || 'Tidak ada jawaban dari asisten.',
          intent: reply?.intent,
          confidence: reply?.confidence,
          sources: reply?.sources || [],
          actions: reply?.actions || [],
          fallbackUsed: reply?.fallback_used,
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          isError: true,
          text:
            error?.message ||
            'Asisten stok sedang tidak dapat dihubungi. Coba lagi sebentar.',
          sources: [],
          actions: [],
        },
      ]);
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    submitQuery(inputText);
  }

  return (
    <section className="bg-surface border border-line rounded-lg p-4 sm:p-5 shadow-sm flex flex-col">
      <div className="flex items-center gap-2.5 mb-3">
        <div className="w-9 h-9 rounded-md bg-espresso text-on-primary flex items-center justify-center shrink-0">
          <Bot className="w-4 h-4" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-ink">
            Asisten Stok Hidji
          </h2>
          <p className="text-xs text-muted-foreground">
            NLP Intent Classifier &amp; RAG Resep/SOP
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-3">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={isSending}
            onClick={() => submitQuery(prompt)}
            className="text-xs px-2.5 py-1.5 rounded-full border border-line bg-cream hover:bg-surface-warm text-ink transition-colors cursor-pointer"
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="flex-1 max-h-80 overflow-y-auto space-y-3 rounded-md bg-cream border border-line p-3 mb-3">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${
              msg.sender === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div
              className={`max-w-[90%] rounded-lg px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-espresso text-on-primary'
                  : msg.isError
                  ? 'bg-error-bg border border-error/30 text-error'
                  : 'bg-surface border border-line text-ink'
              }`}
            >
              <p>{msg.text}</p>

              {msg.intent && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cream border border-line">
                    <Sparkles className="w-3 h-3 text-sage" />
                    {msg.intent}
                    {typeof msg.confidence === 'number'
                      ? ` (${Math.round(msg.confidence * 100)}%)`
                      : ''}
                  </span>
                  {msg.sources?.map((src) => (
                    <span
                      key={src}
                      className="px-2 py-0.5 rounded-full bg-cream border border-line font-mono"
                    >
                      {src}
                    </span>
                  ))}
                </div>
              )}

              {msg.actions?.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {msg.actions.map((action, idx) => (
                    <button
                      key={`${action.target}-${idx}`}
                      type="button"
                      onClick={() => onNavigateAction?.(action)}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-sage hover:bg-sage-dark text-on-primary text-xs font-semibold cursor-pointer"
                    >
                      {action.label || 'Buka'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {isSending && (
          <div className="text-xs text-muted-foreground italic px-1">
            Asisten sedang memproses pertanyaan...
          </div>
        )}
      </div>

      <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={inputText}
          maxLength={1000}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Tanya stok bahan atau resep menu..."
          className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 text-sm rounded-md border border-line-strong bg-surface text-ink placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-focus"
        />
        <button
          type="submit"
          disabled={isSending || !inputText.trim()}
          aria-label="Kirim pertanyaan ke asisten"
          className="min-h-[44px] min-w-[44px] px-4 rounded-md bg-espresso hover:bg-espresso-dark disabled:opacity-50 text-on-primary inline-flex items-center justify-center gap-1.5 text-sm font-semibold cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Kirim</span>
        </button>
      </form>
    </section>
  );
}
