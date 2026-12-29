import React, { useRef, useState } from 'react';
import { Camera, ImagePlus, Loader2, ScanText, WifiOff, X } from 'lucide-react';
import type { UiStrings } from '../data/i18n';
import type { UiLanguage } from '../types';

interface OcrDialogProps {
  open: boolean;
  uiLang: UiLanguage;
  strings: UiStrings;
  onInsertText: (text: string) => void;
  onInsertImageDataUrl: (dataUrl: string, alt: string) => void;
  onClose: () => void;
}

function readCompressedImage(file: File, maxDim = 1600): Promise<{ dataUrl: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () =>
        resolve({ dataUrl: String(reader.result), mimeType: file.type || 'image/jpeg' });
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ dataUrl: String(reader.result), mimeType: file.type || 'image/jpeg' });
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.86),
          mimeType: 'image/jpeg',
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const OcrDialog: React.FC<OcrDialogProps> = ({
  open,
  uiLang,
  strings,
  onInsertText,
  onInsertImageDataUrl,
  onClose,
}) => {
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState('image/jpeg');
  const [loading, setLoading] = useState(false);
  const [extractedText, setExtractedText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [offlineFallback, setOfflineFallback] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleSelectFile = async (file: File) => {
    setErrorMsg(null);
    setExtractedText('');
    setOfflineFallback(false);
    try {
      const result = await readCompressedImage(file);
      setImageDataUrl(result.dataUrl);
      setMimeType(result.mimeType);
    } catch {
      setErrorMsg(strings.ocrError);
    }
  };

  const handleExtract = async () => {
    if (!imageDataUrl) return;
    setErrorMsg(null);
    setOfflineFallback(false);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setOfflineFallback(true);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/ai/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageData: imageDataUrl,
          mimeType,
          language: uiLang,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        // Standalone offline APK without backend server
        setOfflineFallback(true);
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 503 || data?.code === 'NOT_CONFIGURED') {
          setOfflineFallback(true);
        } else {
          setErrorMsg(data?.error || strings.ocrError);
        }
        return;
      }

      if (data?.text) {
        setExtractedText(data.text);
      } else {
        setErrorMsg(strings.ocrNoText);
      }
    } catch {
      setOfflineFallback(true);
    } finally {
      setLoading(false);
    }
  };

  const resetAndClose = () => {
    setImageDataUrl(null);
    setExtractedText('');
    setErrorMsg(null);
    setOfflineFallback(false);
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={resetAndClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#161b22]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ScanText className="h-4 w-4 text-[#1e40af] dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {strings.ocrTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={strings.cancel}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="thin-scroll flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-xs font-medium text-slate-800 hover:border-[#1e40af] hover:bg-blue-50/50 dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
            >
              <Camera className="h-4 w-4 text-[#1e40af] dark:text-blue-400" />
              <span>{strings.ocrCamera}</span>
            </button>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-xs font-medium text-slate-800 hover:border-[#1e40af] hover:bg-blue-50/50 dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
            >
              <ImagePlus className="h-4 w-4 text-[#1e40af] dark:text-blue-400" />
              <span>{strings.ocrGallery}</span>
            </button>
          </div>

          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                handleSelectFile(file);
                e.target.value = '';
              }
            }}
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                handleSelectFile(file);
                e.target.value = '';
              }
            }}
          />

          {imageDataUrl && (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-[#0d1117]">
                <img
                  src={imageDataUrl}
                  alt="Scan preview"
                  className="mx-auto max-h-48 rounded object-contain"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onInsertImageDataUrl(imageDataUrl, 'Scanned image');
                    resetAndClose();
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  {strings.ocrInsertPhoto}
                </button>
                <button
                  type="button"
                  onClick={handleExtract}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1e40af] px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>{strings.ocrExtracting}</span>
                    </>
                  ) : (
                    <>
                      <ScanText className="h-3.5 w-3.5" />
                      <span>{strings.ocrExtract}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {offlineFallback && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <WifiOff className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{strings.ocrOfflineNote}</p>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {extractedText && (
            <div className="space-y-2">
              <textarea
                value={extractedText}
                onChange={(e) => setExtractedText(e.target.value)}
                rows={6}
                dir="auto"
                className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs leading-relaxed text-slate-900 outline-none focus:border-[#1e40af] dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-100"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onInsertText(extractedText);
                    resetAndClose();
                  }}
                  className="rounded-lg bg-[#1e40af] px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
                >
                  {strings.ocrInsert}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
