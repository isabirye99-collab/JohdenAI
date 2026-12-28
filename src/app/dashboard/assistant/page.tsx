"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { ArrowLeft, Bot, CheckCircle2, LoaderCircle, Send, ShieldCheck, Sparkles } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string };
const welcome: Message = {
  role: "assistant",
  content: "Hello! I’m JohdenAI, your business assistant. I can help you think through business plans, marketing, operations, customer service, and practical next steps. What would you like to work on?"
};

const suggestions = [
  "Help me create a marketing plan for Johden.",
  "Draft a professional follow-up message for a potential client.",
  "Help me plan this week's business priorities."
];

export default function AssistantPage() {
  const [messages, setMessages] = useState<Message[]>([welcome]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, busy]);

  async function sendMessage(event?: FormEvent, suggested?: string) {
    event?.preventDefault();
    const content = (suggested ?? draft).trim();
    if (!content || busy) return;
    const next: Message[] = [...messages, { role: "user", content }];
    setMessages(next);
    setDraft("");
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: (() => { try { return localStorage.getItem("johdenai-cloudflare-model") || "@cf/google/gemma-4-26b-a4b-it"; } catch { return "@cf/google/gemma-4-26b-a4b-it"; } })(),
          messages: next.slice(1).map(({ role, content: text }) => ({ role, content: text }))
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "JohdenAI could not respond.");
      setMessages((current) => [...current, { role: "assistant", content: result.reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="assistant-page">
      <div style={{ marginBottom: 20 }}>
        <Link href="/dashboard" className="inquiries-back"><ArrowLeft size={15} /> Back to AI Business Manager</Link>
      </div>
      <header className="assistant-hero">
        <div>
          <p className="assistant-kicker">JOHDENAI / BUSINESS WORKSPACE</p>
          <h1>Your AI Assistant</h1>
          <p>Work through business questions, prepare plans, and draft customer communications in one place. Your conversations stay within this signed-in workspace.</p>
        </div>
        <span className="assistant-trust"><ShieldCheck size={15} /> Approval-first workspace</span>
      </header>

      <div className="assistant-shell">
        <section className="assistant-chat-card" aria-label="JohdenAI conversation">
          <header className="assistant-chat-head">
            <span className="assistant-chat-avatar"><Sparkles size={21} /></span>
            <div><strong>JohdenAI Assistant</strong><span><i className="assistant-status-dot" /> Ready to help · Private session</span></div>
          </header>
          <div className="assistant-messages" aria-live="polite">
            {messages.map((message, index) => (
              <div key={index} className={"assistant-message " + (message.role === "user" ? "user" : "agent")}>{message.content}</div>
            ))}
            {busy && <div className="assistant-message agent"><LoaderCircle size={15} className="inquiries-spin" style={{ verticalAlign: "middle", marginRight: 7 }} />Thinking…</div>}
            <div ref={endRef} />
          </div>
          {error && <p className="assistant-error" role="alert">{error}</p>}
          <form className="assistant-composer" onSubmit={(event) => void sendMessage(event)}>
            <textarea aria-label="Message JohdenAI" rows={2} maxLength={3000} placeholder="Ask a business question or describe what you need…" value={draft} onChange={(event) => setDraft(event.target.value)} disabled={busy} />
            <button className="assistant-send" type="submit" disabled={busy || !draft.trim()}>{busy ? <LoaderCircle size={17} className="inquiries-spin" /> : <Send size={17} />}<span>Send</span></button>
          </form>
          <div className="assistant-chat-foot">AI can make mistakes. Verify important details. No external message is sent from this chat.</div>
        </section>

        <aside className="assistant-side-card">
          <h2><Bot size={17} style={{ verticalAlign: "middle", marginRight: 7 }} />Start with a task</h2>
          <p>Choose a prompt to begin. You can adjust the result before using it.</p>
          {suggestions.map((suggestion) => <button key={suggestion} type="button" className="assistant-suggestion" onClick={() => void sendMessage(undefined, suggestion)} disabled={busy}>{suggestion}</button>)}
          <div className="assistant-guidance"><CheckCircle2 size={16} /><span>Plans and messages are drafts for your review. Nothing is sent automatically.</span></div>
          <div className="assistant-guidance"><ShieldCheck size={16} /><span>This assistant does not yet read private Finance, prospect, or inquiry records automatically.</span></div>
        </aside>
      </div>
    </main>
  );
}
