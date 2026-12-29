import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  FilePlus2,
  Languages,
  LayoutGrid,
  List,
  Moon,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Search,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { DOCUMENT_TEMPLATES } from '../data/templates';
import type { UiStrings } from '../data/i18n';
import type {
  DocumentTemplate,
  FilterOption,
  SortOption,
  ThemeMode,
  TrashDocument,
  UiLanguage,
  WordDocument,
} from '../types';
import { extractSnippet, formatRelativeTime, getDocumentStats } from '../utils/text';
import { ConfirmDialog, TextInputDialog } from './ConfirmDialog';

interface HomeScreenProps {
  documents: WordDocument[];
  trashDocuments: TrashDocument[];
  uiLang: UiLanguage;
  theme: ThemeMode;
  strings: UiStrings;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onCreateBlank: (dir?: 'ltr' | 'rtl') => void;
  onCreateFromTemplate: (template: DocumentTemplate) => void;
  onOpenDocument: (id: string) => void;
  onRenameDocument: (id: string, newTitle: string) => void;
  onDuplicateDocument: (id: string) => void;
  onDeleteDocument: (id: string) => void;
  onRestoreFromTrash: (id: string) => void;
  onDeletePermanently: (id: string) => void;
  onEmptyTrash: () => void;
  onExportDocument: (doc: WordDocument) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  documents,
  trashDocuments,
  uiLang,
  theme,
  strings,
  onToggleLanguage,
  onToggleTheme,
  onCreateBlank,
  onCreateFromTemplate,
  onOpenDocument,
  onRenameDocument,
  onDuplicateDocument,
  onDeleteDocument,
  onRestoreFromTrash,
  onDeletePermanently,
  onEmptyTrash,
  onExportDocument,
  onExportBackup,
  onImportBackup,
}) => {
  const [filter, setFilter] = useState<FilterOption>('all');
  const [showTrash, setShowTrash] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('updated');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<WordDocument | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WordDocument | null>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const enrichedDocs = useMemo(() => {
    return documents.map((doc) => ({
      doc,
      stats: getDocumentStats(doc.content),
      snippet: extractSnippet(doc.content, 160),
    }));
  }, [documents]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = enrichedDocs.filter(({ doc, snippet }) => {
      if (filter !== 'all' && doc.settings.direction !== filter) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        snippet.toLowerCase().includes(q) ||
        doc.content.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'title') return a.doc.title.localeCompare(b.doc.title);
      if (sortBy === 'words') return b.stats.words - a.stats.words;
      return b.doc.updatedAt - a.doc.updatedAt;
    });
  }, [enrichedDocs, filter, searchQuery, sortBy]);

  const scrollToTemplates = () => {
    document.getElementById('templates-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div
      className="flex min-h-screen flex-col bg-[#f4f5f7] text-slate-900 transition-colors dark:bg-[#0d1117] dark:text-slate-100"
      onClick={() => setOpenMenuId(null)}
    >
      {/* Strict 3-zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#13171f]/95 pt-safe">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setSearchQuery('');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="whitespace-nowrap shrink-0 text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
          >
            {strings.brand}
          </button>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-400">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-slate-900 dark:hover:text-slate-100 ${
                filter === 'all'
                  ? 'border-b-2 border-[#1e40af] text-slate-900 dark:border-blue-400 dark:text-slate-100'
                  : ''
              }`}
            >
              {strings.navAll}
            </button>
            <button
              type="button"
              onClick={() => setFilter('rtl')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-slate-900 dark:hover:text-slate-100 ${
                filter === 'rtl'
                  ? 'border-b-2 border-[#1e40af] text-slate-900 dark:border-blue-400 dark:text-slate-100'
                  : ''
              }`}
            >
              {strings.navArabic}
            </button>
            <button
              type="button"
              onClick={() => setFilter('ltr')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-slate-900 dark:hover:text-slate-100 ${
                filter === 'ltr'
                  ? 'border-b-2 border-[#1e40af] text-slate-900 dark:border-blue-400 dark:text-slate-100'
                  : ''
              }`}
            >
              {strings.navEnglish}
            </button>
            <button
              type="button"
              onClick={scrollToTemplates}
              className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-slate-900 dark:hover:text-slate-100"
            >
              {strings.navTemplates}
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onCreateBlank(uiLang === 'ar' ? 'rtl' : 'ltr')}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg bg-[#1e40af] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <FilePlus2 className="h-4 w-4 shrink-0" />
              <span>{strings.newDocument}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {/* Templates Strip */}
        <section id="templates-section" className="mb-10">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {strings.templatesHeading}
            </h1>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleLanguage}
                className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-[#161b22] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Languages className="h-3.5 w-3.5" />
                <span>{uiLang === 'en' ? 'العربية (RTL)' : 'English (LTR)'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-[#161b22] dark:text-slate-200 dark:hover:bg-slate-800"
                aria-label={theme === 'dark' ? strings.lightMode : strings.darkMode}
              >
                {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                <span>{theme === 'dark' ? strings.lightMode : strings.darkMode}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {DOCUMENT_TEMPLATES.map((tpl) => {
              const title = uiLang === 'ar' ? tpl.nameAr : tpl.nameEn;
              const desc = uiLang === 'ar' ? tpl.descAr : tpl.descEn;
              const isRtl = tpl.direction === 'rtl';
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onCreateFromTemplate(tpl)}
                  className="group flex flex-col rounded-xl border border-slate-200 bg-white p-3 text-start transition-all hover:border-[#1e40af] hover:shadow-sm dark:border-slate-800 dark:bg-[#161b22] dark:hover:border-blue-500"
                >
                  {/* Mini A4 paper preview */}
                  <div
                    dir={tpl.direction}
                    className="mb-3 flex h-24 w-full flex-col gap-1.5 overflow-hidden rounded-md border border-slate-200 bg-white p-2.5 text-slate-400 dark:border-slate-700 dark:bg-[#0d1117]"
                  >
                    {tpl.category === 'blank' ? (
                      <div className="flex h-full items-center justify-center text-slate-300 transition-colors group-hover:text-[#1e40af] dark:text-slate-600 dark:group-hover:text-blue-400">
                        <FilePlus2 className="h-6 w-6 stroke-[1.5]" />
                      </div>
                    ) : (
                      <>
                        <div className="h-1.5 w-3/4 rounded-xs bg-slate-800 dark:bg-slate-200" />
                        <div className="h-1 w-full rounded-xs bg-slate-200 dark:bg-slate-700" />
                        <div className="h-1 w-5/6 rounded-xs bg-slate-200 dark:bg-slate-700" />
                        <div className="mt-1 h-1 w-1/2 rounded-xs bg-[#1e40af]/60 dark:bg-blue-400/60" />
                        <div className="grid grid-cols-3 gap-0.5 pt-0.5">
                          <div className="h-2.5 bg-slate-100 dark:bg-slate-800" />
                          <div className="h-2.5 bg-slate-100 dark:bg-slate-800" />
                          <div className="h-2.5 bg-slate-100 dark:bg-slate-800" />
                        </div>
                      </>
                    )}
                  </div>
                  <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                    {title}
                  </div>
                  <div className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                    {isRtl ? 'RTL' : 'LTR'} · {desc}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Library / Trash Controls */}
        <section>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowTrash(false)}
                className={`text-lg font-semibold tracking-tight transition-colors ${
                  !showTrash
                    ? 'text-slate-900 dark:text-slate-100'
                    : 'text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-300'
                }`}
              >
                {strings.libraryHeading}{' '}
                <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                  {filteredDocs.length}
                </span>
              </button>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <button
                type="button"
                onClick={() => setShowTrash(true)}
                className={`inline-flex items-center gap-1.5 text-sm font-semibold tracking-tight transition-colors ${
                  showTrash
                    ? 'text-[#1e40af] dark:text-blue-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{strings.navTrash}</span>
                {trashDocuments.length > 0 && (
                  <span className="text-xs font-medium tabular-nums opacity-80">
                    ({trashDocuments.length})
                  </span>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Mobile filter buttons */}
              <div className="flex items-center rounded-lg bg-slate-200/70 p-0.5 md:hidden dark:bg-slate-800">
                {(['all', 'rtl', 'ltr'] as FilterOption[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setFilter(opt)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      filter === opt
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-[#161b22] dark:text-slate-100'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {opt === 'all' ? strings.navAll : opt === 'rtl' ? 'عربي' : 'EN'}
                  </button>
                ))}
              </div>

              <div className="relative min-w-[200px] flex-1 sm:w-64 sm:flex-initial">
                <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={strings.searchPlaceholder}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white ps-9 pe-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-[#1e40af] dark:border-slate-800 dark:bg-[#161b22] dark:text-slate-100 dark:focus:border-blue-500"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort documents"
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-[#1e40af] dark:border-slate-800 dark:bg-[#161b22] dark:text-slate-200"
              >
                <option value="updated">{strings.sortRecent}</option>
                <option value="title">{strings.sortTitle}</option>
                <option value="words">{strings.sortWords}</option>
              </select>

              <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-[#161b22]">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`flex h-9 w-9 items-center justify-center rounded-md transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                  aria-label="Grid view"
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`flex h-9 w-9 items-center justify-center rounded-md transition-colors ${
                    viewMode === 'list'
                      ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                  aria-label="List view"
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {showTrash ? (
            <div className="space-y-3">
              {trashDocuments.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onEmptyTrash}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:bg-[#161b22] dark:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{strings.trashEmptyBtn}</span>
                  </button>
                </div>
              )}
              {trashDocuments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-[#161b22] dark:text-slate-400">
                  {strings.trashEmpty}
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 dark:border-slate-800 dark:bg-[#161b22] dark:divide-slate-800">
                  {trashDocuments.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                    >
                      <div className="min-w-0 flex-1">
                        <h3
                          dir={item.settings.direction}
                          className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100"
                        >
                          {item.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {formatRelativeTime(item.deletedAt, uiLang)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onRestoreFromTrash(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#1e40af] hover:text-[#1e40af] dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>{strings.trashRestore}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePermanently(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50/70 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{strings.trashDeletePerm}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#161b22]">
              <p className="text-base font-medium text-slate-900 dark:text-slate-100">
                {strings.emptyTitle}
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {strings.emptySubtitle}
              </p>
              <button
                type="button"
                onClick={() => onCreateBlank(uiLang === 'ar' ? 'rtl' : 'ltr')}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#1e40af] px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <FilePlus2 className="h-4 w-4" />
                <span>{strings.newDocument}</span>
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredDocs.map(({ doc, stats, snippet }) => (
                <article
                  key={doc.id}
                  onClick={() => onOpenDocument(doc.id)}
                  className="group relative flex cursor-pointer flex-col rounded-xl border border-slate-200 bg-white transition-all hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-[#161b22] dark:hover:border-slate-700"
                >
                  {/* Live mini paper snippet */}
                  <div
                    dir={doc.settings.direction}
                    style={{ fontFamily: doc.settings.defaultFont }}
                    className="h-36 overflow-hidden rounded-t-xl border-b border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#0d1117]/60"
                  >
                    <div className="mx-auto h-full w-full rounded-sm border border-slate-200/80 bg-white p-3.5 text-[11px] leading-relaxed text-slate-600 shadow-2xs dark:border-slate-800 dark:bg-[#161b22] dark:text-slate-300">
                      <div className="mb-1.5 line-clamp-1 font-semibold text-slate-900 dark:text-slate-100">
                        {doc.title}
                      </div>
                      <p className="line-clamp-4">{snippet || '—'}</p>
                    </div>
                  </div>

                  {/* Card body */}
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3
                        dir={doc.settings.direction}
                        className="line-clamp-1 text-sm font-semibold text-slate-900 dark:text-slate-100"
                      >
                        {doc.title}
                      </h3>
                      <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setOpenMenuId(openMenuId === doc.id ? null : doc.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                          aria-label="Document actions"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                        {openMenuId === doc.id && (
                          <div className="absolute end-0 top-9 z-20 w-44 rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-[#1c2128]">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setRenameTarget(doc);
                              }}
                              className="flex w-full items-center gap-2.5 px-3 py-2 text-start text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              {strings.rename}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onDuplicateDocument(doc.id);
                              }}
                              className="flex w-full items-center gap-2.5 px-3 py-2 text-start text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              {strings.duplicate}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onExportDocument(doc);
                              }}
                              className="flex w-full items-center gap-2.5 px-3 py-2 text-start text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <Download className="h-3.5 w-3.5" />
                              {strings.export}
                            </button>
                            <div className="my-1 border-t border-slate-100 dark:border-slate-700" />
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setDeleteTarget(doc);
                              }}
                              className="flex w-full items-center gap-2.5 px-3 py-2 text-start text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              {strings.delete}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Clean unboxed metadata */}
                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      <span>{doc.settings.direction === 'rtl' ? 'RTL' : 'LTR'}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {stats.words} {stats.words === 1 ? strings.word : strings.words}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTime(doc.updatedAt, uiLang)}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 dark:border-slate-800 dark:bg-[#161b22] dark:divide-slate-800">
              {filteredDocs.map(({ doc, stats }) => (
                <div
                  key={doc.id}
                  onClick={() => onOpenDocument(doc.id)}
                  className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <div className="min-w-0 flex-1">
                    <h3
                      dir={doc.settings.direction}
                      className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100"
                    >
                      {doc.title}
                    </h3>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      <span>{doc.settings.direction === 'rtl' ? 'RTL' : 'LTR'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{doc.settings.pageSize}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {stats.words} {stats.words === 1 ? strings.word : strings.words}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTime(doc.updatedAt, uiLang)}</span>
                    </div>
                  </div>

                  <div
                    className="flex shrink-0 items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => setRenameTarget(doc)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
                      title={strings.rename}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateDocument(doc.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
                      title={strings.duplicate}
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportDocument(doc)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
                      title={strings.export}
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(doc)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                      title={strings.delete}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#13171f]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8 dark:text-slate-400">
          <span>{strings.footerNote}</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-1.5 font-medium text-slate-600 transition-colors hover:text-[#1e40af] dark:text-slate-300 dark:hover:text-blue-400"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{strings.backupExport}</span>
            </button>
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 font-medium text-slate-600 transition-colors hover:text-[#1e40af] dark:text-slate-300 dark:hover:text-blue-400"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{strings.backupImport}</span>
            </button>
            <input
              ref={backupInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportBackup(file);
                  e.target.value = '';
                }
              }}
            />
          </div>
        </div>
      </footer>

      <TextInputDialog
        open={Boolean(renameTarget)}
        title={strings.renameTitle}
        label={strings.documentTitleLabel}
        initialValue={renameTarget?.title || ''}
        confirmLabel={strings.save}
        cancelLabel={strings.cancel}
        onSubmit={(val) => {
          if (renameTarget) onRenameDocument(renameTarget.id, val);
        }}
        onClose={() => setRenameTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={strings.confirmDeleteTitle}
        description={
          deleteTarget
            ? `${deleteTarget.title} — ${strings.confirmTrashDesc}`
            : strings.confirmTrashDesc
        }
        confirmLabel={strings.delete}
        cancelLabel={strings.cancel}
        destructive
        onConfirm={() => {
          if (deleteTarget) onDeleteDocument(deleteTarget.id);
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};
