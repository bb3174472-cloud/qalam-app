import React, { useEffect, useRef, useState } from 'react';
import { PenTool, Stamp, Trash2, Upload, X } from 'lucide-react';
import type { UiStrings } from '../data/i18n';
import type { VaultItem } from '../types';
import {
  deleteVaultItem,
  loadVaultItems,
  processVaultImageFile,
  saveVaultItem,
} from '../utils/vault';

interface VaultDialogProps {
  open: boolean;
  strings: UiStrings;
  onInsertItem: (item: VaultItem) => void;
  onClose: () => void;
}

const SIGN_COLORS = ['#0f172a', '#1e40af', '#b91c1c', '#0f766e'];

export const VaultDialog: React.FC<VaultDialogProps> = ({
  open,
  strings,
  onInsertItem,
  onClose,
}) => {
  const [items, setItems] = useState<VaultItem[]>([]);
  const [tab, setTab] = useState<'library' | 'sign' | 'upload'>('library');
  const [name, setName] = useState('');
  const [kind, setKind] = useState<'stamp' | 'signature'>('stamp');
  const [removeWhiteBg, setRemoveWhiteBg] = useState(true);
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [signColor, setSignColor] = useState('#0f172a');
  const [hasSigned, setHasSigned] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      loadVaultItems().then(setItems);
    }
  }, [open]);

  if (!open) return null;

  const getCanvasPt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return { x: 0, y: 0 };
    const r = c.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * c.width,
      y: ((e.clientY - r.top) / r.height) * c.height,
    };
  };

  const handleSignDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    try {
      c.setPointerCapture(e.pointerId);
    } catch {
      // Safe fallback
    }
    const pt = getCanvasPt(e);
    ctx.strokeStyle = signColor;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    drawingRef.current = true;
    setHasSigned(true);
  };

  const handleSignMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    e.preventDefault();
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPt(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handleSignUp = () => {
    drawingRef.current = false;
  };

  const clearSignaturePad = () => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    setHasSigned(false);
  };

  const handleSaveSignature = async () => {
    const c = canvasRef.current;
    if (!c || !hasSigned) return;
    const dataUrl = c.toDataURL('image/png');
    const saved = await saveVaultItem(name || strings.vaultKindSignature, 'signature', dataUrl);
    setItems((prev) => [saved, ...prev]);
    setName('');
    clearSignaturePad();
    setTab('library');
  };

  const handleFileChange = async (file: File) => {
    try {
      const processed = await processVaultImageFile(file, removeWhiteBg);
      setUploadPreview(processed);
      if (!name) {
        setName(file.name.replace(/\.[^.]+$/, ''));
      }
    } catch {
      // Ignore bad image
    }
  };

  const handleSaveUpload = async () => {
    if (!uploadPreview) return;
    const saved = await saveVaultItem(
      name || (kind === 'stamp' ? strings.vaultKindStamp : strings.vaultKindSignature),
      kind,
      uploadPreview
    );
    setItems((prev) => [saved, ...prev]);
    setUploadPreview(null);
    setName('');
    setTab('library');
  };

  const handleDelete = async (id: string) => {
    await deleteVaultItem(id);
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#161b22]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Stamp className="h-4 w-4 text-[#1e40af] dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {strings.vaultTitle}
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

        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-slate-100 px-4 py-2 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setTab('library')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === 'library'
                ? 'bg-blue-50 text-[#1e40af] dark:bg-blue-950/50 dark:text-blue-300'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            {strings.vaultTitle} ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('sign')}
            className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === 'sign'
                ? 'bg-blue-50 text-[#1e40af] dark:bg-blue-950/50 dark:text-blue-300'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            <PenTool className="h-3 w-3" />
            <span>{strings.vaultAddSign}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('upload')}
            className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === 'upload'
                ? 'bg-blue-50 text-[#1e40af] dark:bg-blue-950/50 dark:text-blue-300'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            <Upload className="h-3 w-3" />
            <span>{strings.vaultAddUpload}</span>
          </button>
        </div>

        <div className="thin-scroll flex-1 overflow-y-auto p-5">
          {tab === 'library' && (
            items.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 px-4 py-12 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                <p>{strings.vaultEmpty}</p>
                <div className="mt-4 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('sign')}
                    className="rounded-lg bg-[#1e40af] px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                  >
                    {strings.vaultAddSign}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('upload')}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                  >
                    {strings.vaultAddUpload}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-700 dark:bg-[#0d1117]"
                  >
                    <div
                      className="flex h-24 items-center justify-center rounded-md border border-slate-200/80 p-2 dark:border-slate-700"
                      style={{
                        backgroundImage:
                          'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
                        backgroundSize: '12px 12px',
                        backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
                        backgroundColor: '#ffffff',
                      }}
                    >
                      <img
                        src={item.dataUrl}
                        alt={item.name}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="mt-2 truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                      {item.name}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {item.kind === 'stamp' ? strings.vaultKindStamp : strings.vaultKindSignature}
                    </div>
                    <div className="mt-2 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onInsertItem(item);
                          onClose();
                        }}
                        className="flex-1 rounded-md bg-[#1e40af] px-2 py-1 text-[11px] font-medium text-white hover:bg-blue-800"
                      >
                        {strings.vaultInsert}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:border-slate-700"
                        title={strings.delete}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'sign' && (
            <div className="space-y-3">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={strings.vaultNamePlaceholder}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs outline-none focus:border-[#1e40af] dark:border-slate-700 dark:bg-[#0d1117]"
              />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {SIGN_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setSignColor(hex)}
                      className={`h-6 w-6 rounded-full border ${
                        signColor === hex ? 'ring-2 ring-[#1e40af] ring-offset-1' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={hex}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={clearSignaturePad}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300"
                >
                  {strings.vaultClearPad}
                </button>
              </div>
              <canvas
                ref={canvasRef}
                width={520}
                height={210}
                onPointerDown={handleSignDown}
                onPointerMove={handleSignMove}
                onPointerUp={handleSignUp}
                onPointerCancel={handleSignUp}
                className="w-full touch-none rounded-lg border border-slate-300 bg-white shadow-inner dark:border-slate-700"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleSaveSignature}
                  disabled={!hasSigned}
                  className="rounded-lg bg-[#1e40af] px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-40"
                >
                  {strings.vaultSave}
                </button>
              </div>
            </div>
          )}

          {tab === 'upload' && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setKind('stamp')}
                  className={`flex-1 rounded-lg border py-1.5 text-xs font-medium ${
                    kind === 'stamp'
                      ? 'border-[#1e40af] bg-blue-50 text-[#1e40af] dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-300'
                      : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {strings.vaultKindStamp}
                </button>
                <button
                  type="button"
                  onClick={() => setKind('signature')}
                  className={`flex-1 rounded-lg border py-1.5 text-xs font-medium ${
                    kind === 'signature'
                      ? 'border-[#1e40af] bg-blue-50 text-[#1e40af] dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-300'
                      : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {strings.vaultKindSignature}
                </button>
              </div>

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={strings.vaultNamePlaceholder}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs outline-none focus:border-[#1e40af] dark:border-slate-700 dark:bg-[#0d1117]"
              />

              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={removeWhiteBg}
                  onChange={(e) => setRemoveWhiteBg(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#1e40af]"
                />
                <span>{strings.vaultRemoveWhiteBg}</span>
              </label>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 py-5 text-xs font-medium text-slate-700 hover:border-[#1e40af] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800/50"
              >
                <Upload className="h-4 w-4" />
                <span>{strings.vaultAddUpload}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    handleFileChange(file);
                    e.target.value = '';
                  }
                }}
              />

              {uploadPreview && (
                <div className="space-y-3">
                  <div
                    className="flex h-36 items-center justify-center rounded-lg border border-slate-200 p-3"
                    style={{
                      backgroundImage:
                        'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
                      backgroundSize: '12px 12px',
                      backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
                      backgroundColor: '#ffffff',
                    }}
                  >
                    <img
                      src={uploadPreview}
                      alt="Preview"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveUpload}
                      className="rounded-lg bg-[#1e40af] px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
                    >
                      {strings.vaultSave}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
