import React, { useState } from 'react';

interface Props {
  onAsk: (question: string) => Promise<string>;
}

export const AssistantDrawer: React.FC<Props> = ({ onAsk }) => {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    { role: 'assistant', text: 'Namaste! Ask me about snack stock, pending store orders, or wholesale bills.' },
  ]);
  const [loading, setLoading] = useState(false);

  const handleSend = async (textToSend?: string) => {
    const q = (textToSend ?? question).trim();
    if (!q || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setQuestion('');
    setLoading(true);
    try {
      const answer = await onAsk(q);
      setMessages((prev) => [...prev, { role: 'assistant', text: answer }]);
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', text: 'Unable to fetch an answer right now. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-40 rounded-full px-5 py-3 text-sm font-semibold text-white shadow-lg"
        style={{ backgroundColor: 'var(--jn-primary)' }}
      >
        Ask Assistant
      </button>
    );
  }

  return (
    <div className="fixed bottom-5 right-5 z-40 flex h-[480px] w-full max-w-sm flex-col rounded-2xl border shadow-2xl" style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}>
      <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: 'var(--jn-outline)' }}>
        <span className="font-display text-base">Jaydev Assistant</span>
        <button type="button" onClick={() => setOpen(false)} className="text-xs font-semibold opacity-70">Close</button>
      </div>
      <div className="flex-1 space-y-2.5 overflow-y-auto p-4 text-sm">
        {messages.map((m, i) => (
          <div key={i} className={`rounded-xl px-3.5 py-2.5 ${m.role === 'user' ? 'ml-8 text-white' : 'mr-6'}`} style={m.role === 'user' ? { backgroundColor: 'var(--jn-primary)' } : { background: 'var(--jn-surface-low)' }}>
            {m.text}
          </div>
        ))}
        {loading && <p className="text-xs opacity-65">Checking your latest records...</p>}
      </div>
      <div className="flex gap-2 border-t p-3" style={{ borderColor: 'var(--jn-outline)' }}>
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void handleSend()}
          placeholder="Ask about stock, orders, or bills..."
          className="flex-1 rounded-xl border px-3 py-2 text-xs"
          style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }}
        />
        <button type="button" onClick={() => void handleSend()} className="rounded-xl px-3.5 py-2 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--jn-primary)' }}>
          Send
        </button>
      </div>
    </div>
  );
};
