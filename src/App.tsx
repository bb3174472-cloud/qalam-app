import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExportDialog } from './components/ExportDialog';
import { EditorScreen } from './components/EditorScreen';
import { HomeScreen } from './components/HomeScreen';
import { getStrings } from './data/i18n';
import type {
  DocumentSettings,
  DocumentTemplate,
  DrawingStroke,
  ThemeMode,
  TrashDocument,
  UiLanguage,
  WordDocument,
} from './types';
import { DEFAULT_SETTINGS, DEFAULT_WATERMARK } from './types';
import {
  deleteDocumentVersions,
  exportBackupJson,
  loadDocuments,
  loadTheme,
  loadTrash,
  loadUiLanguage,
  parseBackupJson,
  saveDocuments,
  saveTheme,
  saveTrash,
  saveUiLanguage,
} from './utils/storage';
import { generateId } from './utils/text';

export default function App() {
  const [documents, setDocuments] = useState<WordDocument[]>(() => loadDocuments());
  const [trashDocuments, setTrashDocuments] = useState<TrashDocument[]>(() => loadTrash());
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [openInPreview, setOpenInPreview] = useState(false);
  const [uiLang, setUiLang] = useState<UiLanguage>(() => loadUiLanguage());
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<number>(() => Date.now());
  const [exportTarget, setExportTarget] = useState<WordDocument | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const saveTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const strings = useMemo(() => getStrings(uiLang), [uiLang]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Sync UI language & RTL direction on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.lang = uiLang;
    root.dir = uiLang === 'ar' ? 'rtl' : 'ltr';
    saveUiLanguage(uiLang);
  }, [uiLang]);

  // Debounced auto-save to localStorage
  useEffect(() => {
    setSaveState('saving');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      const ok = saveDocuments(documents);
      if (ok) {
        setSaveState('saved');
        setLastSavedAt(Date.now());
      } else {
        setSaveState('error');
      }
    }, 350);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [documents]);

  useEffect(() => {
    saveTrash(trashDocuments);
  }, [trashDocuments]);

  const activeDoc = useMemo(
    () => documents.find((d) => d.id === activeDocId) || null,
    [documents, activeDocId]
  );

  const handleCreateBlank = useCallback(
    (dir: 'ltr' | 'rtl' = 'ltr') => {
      const now = Date.now();
      const doc: WordDocument = {
        id: generateId(),
        title: dir === 'rtl' ? 'مستند بدون عنوان' : 'Untitled Document',
        content: dir === 'rtl' ? '<p dir="rtl"></p>' : '<p></p>',
        settings: {
          ...DEFAULT_SETTINGS,
          direction: dir,
          defaultFont:
            dir === 'rtl'
              ? "'Noto Sans Arabic', Arial, 'Segoe UI', sans-serif"
              : "'Noto Sans Arabic', Calibri, Arial, 'Segoe UI', sans-serif",
          pageBorder: { ...DEFAULT_SETTINGS.pageBorder },
        },
        createdAt: now,
        updatedAt: now,
      };
      setDocuments((prev) => [doc, ...prev]);
      setOpenInPreview(false);
      setActiveDocId(doc.id);
    },
    []
  );

  const handleCreateFromTemplate = useCallback(
    (template: DocumentTemplate) => {
      const now = Date.now();
      const doc: WordDocument = {
        id: generateId(),
        title: uiLang === 'ar' ? template.titleAr : template.titleEn,
        content: template.content,
        settings: {
          ...DEFAULT_SETTINGS,
          direction: template.direction,
          defaultFont: template.defaultFont,
          pageBorder: { ...DEFAULT_SETTINGS.pageBorder },
          showHeader: Boolean(template.headerText),
          headerText: template.headerText || '',
          showFooter: true,
          footerText: template.footerText || '',
          showPageNumbers: true,
        },
        createdAt: now,
        updatedAt: now,
      };
      setDocuments((prev) => [doc, ...prev]);
      setOpenInPreview(false);
      setActiveDocId(doc.id);
    },
    [uiLang]
  );

  const handleUpdateDocument = useCallback(
    (
      id: string,
      patch: Partial<Pick<WordDocument, 'title' | 'content' | 'drawings'>> & {
        settings?: Partial<DocumentSettings>;
      }
    ) => {
      setDocuments((prev) =>
        prev.map((d) => {
          if (d.id !== id) return d;
          const nextSettings = patch.settings
            ? {
                ...d.settings,
                ...patch.settings,
                pageBorder: patch.settings.pageBorder
                  ? { ...d.settings.pageBorder, ...patch.settings.pageBorder }
                  : d.settings.pageBorder,
                watermark: patch.settings.watermark
                  ? { ...DEFAULT_WATERMARK, ...(d.settings.watermark || {}), ...patch.settings.watermark }
                  : d.settings.watermark || { ...DEFAULT_WATERMARK },
              }
            : d.settings;
          return {
            ...d,
            ...(patch.title !== undefined ? { title: patch.title } : {}),
            ...(patch.content !== undefined ? { content: patch.content } : {}),
            ...(patch.drawings !== undefined ? { drawings: patch.drawings as DrawingStroke[] } : {}),
            settings: nextSettings,
            updatedAt: Date.now(),
          };
        })
      );
    },
    []
  );

  const handleRenameDocument = useCallback((id: string, newTitle: string) => {
    setDocuments((prev) =>
      prev.map((d) => (d.id === id ? { ...d, title: newTitle, updatedAt: Date.now() } : d))
    );
  }, []);

  const handleDuplicateDocument = useCallback(
    (id: string) => {
      const original = documents.find((d) => d.id === id);
      if (!original) return;
      const now = Date.now();
      const copy: WordDocument = {
        ...original,
        id: generateId(),
        title: `${original.title} (${strings.copySuffix})`,
        settings: { ...original.settings },
        createdAt: now,
        updatedAt: now,
      };
      setDocuments((prev) => [copy, ...prev]);
    },
    [documents, strings.copySuffix]
  );

  const handleDeleteDocument = useCallback(
    (id: string) => {
      const target = documents.find((d) => d.id === id);
      if (target) {
        const trashed: TrashDocument = { ...target, deletedAt: Date.now() };
        setTrashDocuments((prev) => [trashed, ...prev.filter((t) => t.id !== id)]);
        showToast(strings.trashMoved);
      }
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      if (activeDocId === id) {
        setActiveDocId(null);
      }
    },
    [activeDocId, documents, showToast, strings.trashMoved]
  );

  const handleRestoreFromTrash = useCallback(
    (id: string) => {
      const target = trashDocuments.find((t) => t.id === id);
      if (!target) return;
      const { deletedAt: _ignored, ...restored } = target;
      setTrashDocuments((prev) => prev.filter((t) => t.id !== id));
      setDocuments((prev) => [{ ...restored, updatedAt: Date.now() }, ...prev]);
    },
    [trashDocuments]
  );

  const handleDeletePermanently = useCallback((id: string) => {
    setTrashDocuments((prev) => prev.filter((t) => t.id !== id));
    deleteDocumentVersions(id);
  }, []);

  const handleEmptyTrash = useCallback(() => {
    trashDocuments.forEach((t) => deleteDocumentVersions(t.id));
    setTrashDocuments([]);
  }, [trashDocuments]);

  const handleImportBackup = useCallback(
    async (file: File) => {
      try {
        const imported = await parseBackupJson(file);
        if (imported.length === 0) throw new Error('Empty backup');
        setDocuments((prev) => [...imported, ...prev]);
        showToast(`${strings.backupImported}: ${imported.length}`);
      } catch {
        showToast(strings.backupError);
      }
    },
    [showToast, strings.backupError, strings.backupImported]
  );

  const handlePrintPdf = useCallback((doc: WordDocument) => {
    setActiveDocId(doc.id);
    setOpenInPreview(true);
    setTimeout(() => window.print(), 280);
  }, []);

  return (
    <>
      {activeDoc ? (
        <EditorScreen
          doc={activeDoc}
          uiLang={uiLang}
          theme={theme}
          strings={strings}
          saveState={saveState}
          lastSavedAt={lastSavedAt}
          initialPreview={openInPreview}
          onBack={() => {
            setOpenInPreview(false);
            setActiveDocId(null);
          }}
          onUpdateDocument={handleUpdateDocument}
          onOpenExport={() => setExportTarget(activeDoc)}
          onToggleLanguage={() => setUiLang((l) => (l === 'en' ? 'ar' : 'en'))}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        />
      ) : (
        <HomeScreen
          documents={documents}
          trashDocuments={trashDocuments}
          uiLang={uiLang}
          theme={theme}
          strings={strings}
          onToggleLanguage={() => setUiLang((l) => (l === 'en' ? 'ar' : 'en'))}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onCreateBlank={handleCreateBlank}
          onCreateFromTemplate={handleCreateFromTemplate}
          onOpenDocument={(id) => {
            setOpenInPreview(false);
            setActiveDocId(id);
          }}
          onRenameDocument={handleRenameDocument}
          onDuplicateDocument={handleDuplicateDocument}
          onDeleteDocument={handleDeleteDocument}
          onRestoreFromTrash={handleRestoreFromTrash}
          onDeletePermanently={handleDeletePermanently}
          onEmptyTrash={handleEmptyTrash}
          onExportDocument={(doc) => setExportTarget(doc)}
          onExportBackup={() => exportBackupJson(documents)}
          onImportBackup={handleImportBackup}
        />
      )}

      <ExportDialog
        open={Boolean(exportTarget)}
        doc={exportTarget}
        uiLang={uiLang}
        strings={strings}
        onPrintPdf={handlePrintPdf}
        onClose={() => setExportTarget(null)}
      />

      {toast && (
        <div
          role="status"
          className="no-print fixed inset-x-0 bottom-5 z-50 mx-auto w-fit rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg dark:bg-slate-100 dark:text-slate-900"
        >
          {toast}
        </div>
      )}
    </>
  );
}
