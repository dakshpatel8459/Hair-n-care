import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Send, Sparkles, Trash2, Bot, User } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import { useToast } from '../hooks/useToast';
import { usePageMetadata } from '../hooks/usePageMetadata';
import { aiApi, analysisApi } from '../services/api';
import { formatShortDate, getErrorMessage } from '../utils/formatters';

const STARTER_PROMPTS = [
  'Explain my selected hair analysis report in plain English.',
  'Suggest a gentle weekly routine for dry-looking hair.',
  'What scalp-care habits support balanced scalp hygiene?',
  'Explain common moisturizing ingredients like panthenol and ceramides.',
];

export default function Assistant() {
  usePageMetadata(
    'AI Hair Assistant',
    'Ask HairVision AI about your reports, hair types, scalp care, and routines.'
  );

  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const [messages, setMessages] = useState([]);
  const [reports, setReports] = useState([]);
  const [selectedReportId, setSelectedReportId] = useState(searchParams.get('reportId') || '');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const bottomRef = useRef(null);

  useEffect(() => {
    let active = true;
    Promise.all([aiApi.getHistory(), analysisApi.getHistory()])
      .then(([chatRes, historyRes]) => {
        if (!active) return;
        setMessages(chatRes.messages || []);
        setReports(historyRes.analyses || []);
      })
      .catch((err) => {
        if (active) showToast(getErrorMessage(err, 'Failed to load AI assistant.'), 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textToSend) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setInput('');
    try {
      const res = await aiApi.chat({
        message: trimmed,
        reportId: selectedReportId || undefined,
      });
      setMessages(res.messages || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to get AI response.'), 'error');
      setInput(trimmed);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleClear = async () => {
    try {
      await aiApi.clearHistory();
      setMessages([]);
      showToast('Chat history cleared.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to clear chat history.'), 'error');
    }
  };

  return (
    <DashboardLayout
      title="AI Hair Care Assistant"
      subtitle="General hair-care routines, ingredient explanations, and report guidance (not medical advice)."
      actions={
        messages.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear Chat</span>
          </button>
        )
      }
    >
      <div className="flex h-[68vh] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Controls */}
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3">
          <div className="flex items-center gap-2">
            <label htmlFor="report-context" className="text-xs font-semibold text-slate-600">
              Report Context:
            </label>
            <select
              id="report-context"
              value={selectedReportId}
              onChange={(e) => setSelectedReportId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-purple-500"
            >
              <option value="">General questions (no report)</option>
              {reports.map((r) => (
                <option key={r._id} value={r._id}>
                  {formatShortDate(r.analysisDate)} — {r.hairTexture} (
                  {r.hairHealthScore ?? 'Unclear'})
                </option>
              ))}
            </select>
          </div>

          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
            <Sparkles className="h-3.5 w-3.5" />
            <span>HairVision Custom AI (On-Device)</span>
          </span>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {loading ? (
            <LoadingSpinner label="Loading conversation..." />
          ) : messages.length === 0 ? (
            <div className="mx-auto max-w-xl py-8 text-center">
              <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-50 text-purple-600">
                <Sparkles className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-slate-900">
                Ask anything about hair care or your reports
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Try one of these prompts to get started:
              </p>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-left text-xs font-medium text-slate-700 transition hover:border-purple-300 hover:bg-purple-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={msg._id || idx}
                className={`flex items-start gap-3 ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-purple-600 to-blue-600 text-white">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-800'
                  }`}
                >
                  {msg.content}
                </div>

                {msg.role === 'user' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Sparkles className="h-4 w-4 animate-pulse text-purple-600" />
              <span>HairVision Assistant is thinking...</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3 border-t border-slate-200 p-4"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your report, hair texture, ingredients, or gentle routines..."
            className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
