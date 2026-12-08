import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import MessageBubble from '@/components/agents/MessageBubble';

const AGENT = 'evidence_guide';

const PROMPTS = [
  'What is still missing from my evidence pack?',
  'Explain what AI-SEC-1 requires.',
  'Which artifacts are expiring soon?',
  'Add a note to my model card submission.',
];

export default function EvidenceChat({
  agent = AGENT,
  prompts = PROMPTS,
  title = 'Evidence guide',
  subtitle = 'Answers are grounded in your own evidence records, never invented.',
  intro = 'Ask about a gap in your evidence pack, a requirement code, or a document that is about to expire.',
  placeholder = 'Ask the evidence guide…',
}) {
  const [conversation, setConversation] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [starting, setStarting] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const listed = await base44.agents.listConversations({ agent_name: agent });
      const existing = (Array.isArray(listed) ? listed : listed?.conversations || [])[0];
      const conv =
        existing ||
        (await base44.agents.createConversation({
          agent_name: agent,
          metadata: { name: title, description: subtitle },
        }));
      const full = await base44.agents.getConversation(conv.id);
      if (cancelled) return;
      setConversation(conv);
      setConversationId(conv.id);
      setMessages(full?.messages || conv.messages || []);
      setStarting(false);
    })().catch(() => setStarting(false));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!conversationId) return undefined;
    return base44.agents.subscribeToConversation(conversationId, (data) => setMessages(data.messages || []));
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, sending]);

  const send = async (text) => {
    const value = text.trim();
    if (!value || !conversation || sending) return;
    setSending(true);
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: value }]);
    await base44.agents.addMessage(conversation, { role: 'user', content: value });
    if (agent === 'readiness_advisor') {
      base44.analytics.track({ eventName: 'readiness_advisor_message_sent' });
    }
    setSending(false);
  };

  const waiting = sending || (messages.length > 0 && messages[messages.length - 1].role === 'user');

  return (
    <section className="flex h-[calc(100vh-260px)] min-h-[440px] flex-col rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div>
          <h2 className="text-[13px] font-medium text-foreground">{title}</h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">{subtitle}</p>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {starting && <p className="text-[12px] text-muted-foreground">Opening the guide…</p>}

        {!starting && messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-[12.5px] text-foreground">
              {intro}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {prompts.map((p) => (
                <button
                  key={p}
                  onClick={() => send(p)}
                  className="rounded-[3px] border border-border bg-muted px-2.5 py-1.5 text-[11.5px] text-muted-foreground hover:text-foreground"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message, i) => (
          <MessageBubble key={message.id || i} message={message} />
        ))}

        {waiting && (
          <div className="flex items-center gap-2 text-[11.5px] text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" /> Checking your evidence records…
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-border px-3 py-3">
        <div className="flex items-end gap-2 rounded-[3px] border border-border bg-white px-2.5 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder={placeholder}
            className="max-h-28 flex-1 resize-none bg-transparent text-[12.5px] text-foreground outline-none placeholder:text-muted-foreground"
          />
          <button
            onClick={() => send(input)}
            disabled={!input.trim() || sending}
            aria-label="Send message"
            className="flex h-7 w-7 items-center justify-center rounded-[3px] bg-primary text-primary-foreground disabled:opacity-40"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </div>
        <p className="mt-1.5 px-1 text-[10px] text-muted-foreground">
          Never paste PHI. Describe the artifact instead — evidence cites it, it does not reproduce records.
        </p>
      </div>
    </section>
  );
}