import type {
  DocumentVersion,
  ThemeMode,
  TrashDocument,
  UiLanguage,
  WordDocument,
} from '../types';
import { DEFAULT_SETTINGS, DEFAULT_WATERMARK } from '../types';
import { createSeedDocuments } from '../data/templates';
import { generateId } from './text';

const DOCS_KEY = 'qalam_documents_v1';
const TRASH_KEY = 'qalam_trash_v1';
const VERSIONS_KEY = 'qalam_versions_v1';
const MAX_VERSIONS_PER_DOC = 5;
const THEME_KEY = 'qalam_theme';
const LANG_KEY = 'qalam_ui_lang';

function isValidDocument(item: unknown): item is WordDocument {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Partial<WordDocument>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.content === 'string' &&
    typeof candidate.createdAt === 'number' &&
    typeof candidate.updatedAt === 'number'
  );
}

export function loadDocuments(): WordDocument[] {
  try {
    const raw = localStorage.getItem(DOCS_KEY);
    if (!raw) {
      const seeds = createSeedDocuments();
      saveDocuments(seeds);
      return seeds;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return createSeedDocuments();
    return parsed
      .filter(isValidDocument)
      .map((doc) => ({
        ...doc,
        settings: {
          ...DEFAULT_SETTINGS,
          ...(doc.settings || {}),
          pageBorder: {
            ...DEFAULT_SETTINGS.pageBorder,
            ...(doc.settings?.pageBorder || {}),
          },
          watermark: {
            ...DEFAULT_WATERMARK,
            ...(doc.settings?.watermark || {}),
          },
        },
        drawings: Array.isArray(doc.drawings) ? doc.drawings : [],
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return createSeedDocuments();
  }
}

export function saveDocuments(docs: WordDocument[]): boolean {
  try {
    localStorage.setItem(DOCS_KEY, JSON.stringify(docs));
    return true;
  } catch (err) {
    console.error('[storage] Failed to save documents (quota exceeded?):', err);
    return false;
  }
}

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage error
  }
}

export function loadUiLanguage(): UiLanguage {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'ar' || saved === 'en') return saved;
    return navigator.language.toLowerCase().startsWith('ar') ? 'ar' : 'en';
  } catch {
    return 'en';
  }
}

export function saveUiLanguage(lang: UiLanguage): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Ignore storage error
  }
}

const ZOOM_KEY = 'qalam_editor_zoom';

export function loadZoom(): number {
  try {
    const raw = localStorage.getItem(ZOOM_KEY);
    if (!raw) return 1;
    const val = Number(raw);
    if (Number.isFinite(val) && val >= 0.5 && val <= 1.5) return val;
    return 1;
  } catch {
    return 1;
  }
}

export function saveZoom(zoom: number): void {
  try {
    localStorage.setItem(ZOOM_KEY, String(zoom));
  } catch {
    // Ignore storage error
  }
}

export function exportBackupJson(docs: WordDocument[]): void {
  const payload = JSON.stringify(
    { app: 'Qalam', version: 1, exportedAt: new Date().toISOString(), documents: docs },
    null,
    2
  );
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `qalam_backup_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function parseBackupJson(file: File): Promise<WordDocument[]> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  const list: unknown[] | null = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.documents)
      ? parsed.documents
      : null;

  if (!list) {
    throw new Error('Invalid backup structure');
  }

  return list.filter(isValidDocument).map((doc) => ({
    ...doc,
    id: generateId(),
    settings: {
      ...DEFAULT_SETTINGS,
      ...(doc.settings || {}),
      pageBorder: {
        ...DEFAULT_SETTINGS.pageBorder,
        ...(doc.settings?.pageBorder || {}),
      },
      watermark: {
        ...DEFAULT_WATERMARK,
        ...(doc.settings?.watermark || {}),
      },
    },
    drawings: Array.isArray(doc.drawings) ? doc.drawings : [],
    updatedAt: Date.now(),
  }));
}

// ---- Trash (Recycle Bin) ----
export function loadTrash(): TrashDocument[] {
  try {
    const raw = localStorage.getItem(TRASH_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((d): d is TrashDocument => isValidDocument(d) && typeof (d as TrashDocument).deletedAt === 'number')
      .sort((a, b) => b.deletedAt - a.deletedAt);
  } catch {
    return [];
  }
}

export function saveTrash(items: TrashDocument[]): void {
  try {
    localStorage.setItem(TRASH_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage error
  }
}

// ---- Version History (last 5 snapshots per document) ----
function readAllVersions(): Record<string, DocumentVersion[]> {
  try {
    const raw = localStorage.getItem(VERSIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, DocumentVersion[]>) : {};
  } catch {
    return {};
  }
}

function writeAllVersions(map: Record<string, DocumentVersion[]>): void {
  try {
    localStorage.setItem(VERSIONS_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function getDocumentVersions(docId: string): DocumentVersion[] {
  const map = readAllVersions();
  return Array.isArray(map[docId]) ? map[docId] : [];
}

export function saveDocumentSnapshot(doc: WordDocument, label?: string): DocumentVersion[] {
  const map = readAllVersions();
  const existing = Array.isArray(map[doc.id]) ? map[doc.id] : [];
  const snap: DocumentVersion = {
    id: generateId(),
    createdAt: Date.now(),
    title: doc.title,
    content: doc.content,
    settings: {
      ...doc.settings,
      pageBorder: { ...doc.settings.pageBorder },
      watermark: { ...DEFAULT_WATERMARK, ...(doc.settings.watermark || {}) },
    },
    drawings: Array.isArray(doc.drawings) ? [...doc.drawings] : [],
    ...(label ? { label } : {}),
  };
  const next = [snap, ...existing].slice(0, MAX_VERSIONS_PER_DOC);
  map[doc.id] = next;
  writeAllVersions(map);
  return next;
}

export function deleteDocumentVersions(docId: string): void {
  const map = readAllVersions();
  if (docId in map) {
    delete map[docId];
    writeAllVersions(map);
  }
}
