import React, { useState } from 'react';
import {
  Check,
  Copy,
  FileCode,
  FileDown,
  FileText,
  FileType,
  Loader2,
  MessageCircle,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import type { UiStrings } from '../data/i18n';
import type { UiLanguage, WordDocument } from '../types';
import {
  exportDocumentAsDoc,
  exportDocumentAsHtml,
  exportDocumentAsPdf,
  exportDocumentAsTxt,
  type ExportedFileResult,
} from '../utils/export';
import { htmlToPlainText } from '../utils/text';

interface ExportDialogProps {
  open: boolean;
  doc: WordDocument | null;
  uiLang: UiLanguage;
  strings: UiStrings;
  onPrintPdf: (doc: WordDocument) => void;
  onClose: () => void;
}

export const ExportDialog: React.FC<ExportDialogProps> = ({
  open,
  doc,
  uiLang,
  strings,
  onPrintPdf,
  onClose,
}) => {
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<ExportedFileResult | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open || !doc) return null;

  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function';

  const handleDirectPdf = async () => {
    setPdfError(null);
    setPdfLoading(true);
    try {
      const result = await exportDocumentAsPdf(doc, uiLang);
      setLastExport(result);
    } catch (err) {
      console.error('[PDF Export]', err);
      setPdfError(strings.pdfError);
    } finally {
      setPdfLoading(false);
    }
  };

  const handleShareExported = async (target: ExportedFileResult) => {
    try {
      if (canShareFiles && navigator.canShare({ files: [target.file] })) {
        await navigator.share({
          title: doc.title,
          text: doc.title,
          files: [target.file],
        });
        return;
      }
      if (typeof navigator.share === 'function') {
        await navigator.share({
          title: doc.title,
          text: htmlToPlainText(doc.content).slice(0, 500),
        });
      }
    } catch {
      // User cancelled share sheet
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(htmlToPlainText(doc.content));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard error
    }
  };

  const plainSnippet = htmlToPlainText(doc.content).slice(0, 450);
  const whatsAppHref = `https://wa.me/?text=${encodeURIComponent(
    `${doc.title}\n\n${plainSnippet}`
  )}`;

  const handleClose = () => {
    setLastExport(null);
    setPdfError(null);
    setCopied(false);
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={handleClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#161b22]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {strings.exportTitle}
            </h2>
            <p className="mt-0.5 truncate text-sm text-slate-500 dark:text-slate-400">
              {doc.title}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            aria-label={strings.cancel}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="thin-scroll overflow-y-auto px-6 py-2">
          {/* Quick Share Bar shown immediately after exporting any file */}
          {lastExport && (
            <div className="my-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/40">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                <span className="truncate">
                  {strings.shareHeading}: {lastExport.filename}
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                  <button
                    type="button"
                    onClick={() => handleShareExported(lastExport)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1e40af] px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>{strings.shareFile}</span>
                  </button>
                )}
                <a
                  href={whatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    if (canShareFiles && navigator.canShare({ files: [lastExport.file] })) {
                      e.preventDefault();
                      handleShareExported(lastExport);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803d] px-3 py-1.5 text-xs font-medium text-white hover:bg-green-800"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>{strings.shareWhatsApp}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyText}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-[#0d1117] dark:text-emerald-200"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? strings.shareCopied : strings.shareCopyText}</span>
                </button>
              </div>
            </div>
          )}

          {pdfError && (
            <div className="my-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {pdfError}
            </div>
          )}

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {/* Direct PDF Export */}
            <div className="flex items-center justify-between gap-4 py-3.5">
              <div className="flex min-w-0 items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#1e40af] dark:bg-blue-950/50 dark:text-blue-400">
                  <FileDown className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {strings.exportPdfDirect}
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {strings.exportPdfDirectDesc}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={pdfLoading}
                onClick={handleDirectPdf}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1e40af] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
              >
                {pdfLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>{strings.exportingPdf}</span>
                  </>
                ) : (
                  <span>{strings.exportPdfBtn}</span>
                )}
              </button>
            </div>

            {/* Word (.doc) */}
            <div className="flex items-center justify-between gap-4 py-3.5">
              <div className="flex min-w-0 items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Word Document (.doc)
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {strings.exportDocDesc}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLastExport(exportDocumentAsDoc(doc, uiLang))}
                className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:border-[#1e40af] hover:text-[#1e40af] dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
              >
                {strings.download}
              </button>
            </div>

            {/* Web Page (.html) */}
            <div className="flex items-center justify-between gap-4 py-3.5">
              <div className="flex min-w-0 items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <FileCode className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Web Page (.html)
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {strings.exportHtmlDesc}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLastExport(exportDocumentAsHtml(doc, uiLang))}
                className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:border-[#1e40af] hover:text-[#1e40af] dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
              >
                {strings.download}
              </button>
            </div>

            {/* Plain Text (.txt) */}
            <div className="flex items-center justify-between gap-4 py-3.5">
              <div className="flex min-w-0 items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <FileType className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Plain Text (.txt)
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {strings.exportTxtDesc}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLastExport(exportDocumentAsTxt(doc))}
                className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:border-[#1e40af] hover:text-[#1e40af] dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
              >
                {strings.download}
              </button>
            </div>

            {/* Native Print / PDF fallback */}
            <div className="flex items-center justify-between gap-4 py-3.5">
              <div className="flex min-w-0 items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <Printer className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {strings.printPdf}
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {strings.exportPrintDesc}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onPrintPdf(doc);
                }}
                className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:border-[#1e40af] hover:text-[#1e40af] dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
              >
                {strings.openPrint}
              </button>
            </div>
          </div>
        </div>

        {/* Always-accessible WhatsApp text share footer */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-6 py-3 dark:border-slate-800 dark:bg-[#0d1117]">
          <button
            type="button"
            onClick={handleCopyText}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? strings.shareCopied : strings.shareCopyText}</span>
          </button>
          <a
            href={whatsAppHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803d] px-3 py-1.5 text-xs font-medium text-white hover:bg-green-800"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>{strings.shareWhatsApp}</span>
          </a>
        </div>
      </div>
    </div>
  );
};
