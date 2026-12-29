import React from 'react';
import { History, RotateCcw, Save, X } from 'lucide-react';
import type { UiStrings } from '../data/i18n';
import type { DocumentVersion, UiLanguage } from '../types';
import { extractSnippet, formatRelativeTime, getDocumentStats } from '../utils/text';

interface VersionHistoryDialogProps {
  open: boolean;
  versions: DocumentVersion[];
  uiLang: UiLanguage;
  strings: UiStrings;
  onSaveSnapshot: () => void;
  onRestoreVersion: (version: DocumentVersion) => void;
  onClose: () => void;
}

export const VersionHistoryDialog: React.FC<VersionHistoryDialogProps> = ({
  open,
  versions,
  uiLang,
  strings,
  onSaveSnapshot,
  onRestoreVersion,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="flex max-h-[84vh] w-full max-w-md flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#161b22]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#1e40af] dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {strings.versionsTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={strings.cancel}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-5 py-2.5 dark:border-slate-800 dark:bg-[#0d1117]">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {strings.versionsNote}
          </span>
          <button
            type="button"
            onClick={onSaveSnapshot}
            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#1e40af] px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-blue-800"
          >
            <Save className="h-3 w-3" />
            <span>{strings.versionsSaveNow}</span>
          </button>
        </div>

        <div className="thin-scroll flex-1 overflow-y-auto p-4">
          {versions.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              {strings.versionsEmpty}
            </div>
          ) : (
            <div className="space-y-2.5">
              {versions.map((v, idx) => {
                const stats = getDocumentStats(v.content);
                const snippet = extractSnippet(v.content, 90);
                return (
                  <div
                    key={v.id}
                    className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-[#0d1117]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {v.label || `#${versions.length - idx} · ${v.title}`}
                        </div>
                        <div className="mt-0.5 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                          {formatRelativeTime(v.createdAt, uiLang)} · {stats.words}{' '}
                          {stats.words === 1 ? strings.word : strings.words}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onRestoreVersion(v);
                          onClose();
                        }}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-[#1e40af] hover:text-[#1e40af] dark:border-slate-700 dark:text-slate-200"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>{strings.versionsRestore}</span>
                      </button>
                    </div>
                    {snippet && (
                      <p
                        dir={v.settings.direction}
                        className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400"
                      >
                        {snippet}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
