import React, { useState } from 'react';
import { Check, Copy, Loader2, Replace, Send, X } from 'lucide-react';
import type { UiStrings } from '../data/i18n';
import type { AiAction, UiLanguage } from '../types';

interface AiAssistantPanelProps {
  open: boolean;
  uiLang: UiLanguage;
  strings: UiStrings;
  selectedText: string;
  documentPlainText: string;
  onReplaceSelection: (text: string) => void;
  onInsertBelow: (text: string) => void;
  onClose: () => void;
}

export const AiAssistantPanel: React.FC<AiAssistantPanelProps> = ({
  open,
  uiLang,
  strings,
  selectedText,
  documentPlainText,
  onReplaceSelection,
  onInsertBelow,
  onClose,
}) => {
  const [customPrompt, setCustomPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const hasSelection = selectedText.trim().length > 0;
  const activeText = hasSelection ? selectedText.trim() : documentPlainText.trim();

  const quickActions: { id: AiAction; label: string }[] = [
    { id: 'proofread', label: strings.aiProofread },
    { id: 'rewrite_formal', label: strings.aiFormal },
    { id: 'summarize', label: strings.aiSummarize },
    { id: 'translate_ar', label: strings.aiToArabic },
    { id: 'translate_en', label: strings.aiToEnglish },
    { id: 'tashkeel', label: strings.aiTashkeel },
    { id: 'expand', label: strings.aiExpand },
  ];

  const runAssistant = async (action: AiAction, instruction?: string) => {
    setError('');
    setResult('');
    if (!activeText) {
      setError(strings.aiEmptyText);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          text: activeText,
          instruction,
          language: uiLang,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.error || 'Assistant request failed.');
      }
      setResult(data.result || '');
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Assistant is unavailable offline. Local editing still works normally.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <aside className="no-print fixed inset-x-0 bottom-0 z-40 flex max-h-[75vh] flex-col rounded-t-2xl border-t border-slate-200 bg-white shadow-2xl md:static md:max-h-none md:w-80 md:shrink-0 md:rounded-none md:border-s md:border-t-0 md:shadow-none dark:border-slate-800 dark:bg-[#13171f]">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {strings.aiTitle}
          </h2>
          <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
            {strings.aiSubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          aria-label={strings.cancel}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="thin-scroll flex-1 space-y-4 overflow-y-auto p-4">
        {/* Scope line (unboxed metadata) */}
        <div className="text-xs text-slate-500 dark:text-slate-400">
          <span>{hasSelection ? strings.aiScopeSelection : strings.aiScopeDocument}</span>
          <span aria-hidden="true"> · </span>
          <span className="tabular-nums">{activeText.length} {strings.chars}</span>
        </div>

        {/* Quick action buttons */}
        <div className="flex flex-wrap gap-1.5">
          {quickActions.map((act) => (
            <button
              key={act.id}
              type="button"
              disabled={loading}
              onClick={() => runAssistant(act.id)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:border-[#1e40af] hover:bg-blue-50 hover:text-[#1e40af] disabled:opacity-50 dark:border-slate-700 dark:bg-[#161b22] dark:text-slate-200 dark:hover:border-blue-500 dark:hover:bg-blue-950/40 dark:hover:text-blue-400"
            >
              {act.label}
            </button>
          ))}
        </div>

        {/* Custom prompt */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (customPrompt.trim()) {
              runAssistant('custom', customPrompt.trim());
            }
          }}
          className="space-y-2"
        >
          <textarea
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            rows={2}
            placeholder={strings.aiCustomPlaceholder}
            className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#1e40af] dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-100 dark:focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={loading || !customPrompt.trim()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1e40af] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            <span>{strings.aiSend}</span>
          </button>
        </form>

        {/* Error */}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs leading-relaxed text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Result */}
        {result && (
          <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-[#0d1117]">
            <div
              dir="auto"
              className="whitespace-pre-wrap text-xs leading-relaxed text-slate-800 dark:text-slate-200"
            >
              {result}
            </div>
            <div className="flex flex-wrap gap-1.5 border-t border-slate-200 pt-2.5 dark:border-slate-800">
              {hasSelection && (
                <button
                  type="button"
                  onClick={() => onReplaceSelection(result)}
                  className="inline-flex items-center gap-1 rounded-md bg-[#1e40af] px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <Replace className="h-3 w-3" />
                  <span>{strings.aiReplace}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onInsertBelow(result)}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#161b22] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {strings.aiInsert}
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#161b22] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? strings.aiCopied : strings.aiCopy}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
