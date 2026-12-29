import type { CustomFontRecord } from '../types';
import { generateId } from './text';

const DB_NAME = 'qalam_fonts_db';
const DB_VERSION = 1;
const STORE_NAME = 'fonts';

interface StoredFontEntry extends CustomFontRecord {
  data: ArrayBuffer;
}

function openFontDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable on this device.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open font store.'));
  });
}

function cleanFontLabel(fileName: string): string {
  return fileName
    .replace(/\.(ttf|otf|woff2?|TTF|OTF|WOFF2?)$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || 'Custom Font';
}

export async function registerFontFace(family: string, data: ArrayBuffer): Promise<void> {
  if (typeof FontFace === 'undefined' || !document.fonts) return;
  // Clone buffer so IndexedDB keeps its own untouched ArrayBuffer if needed
  const face = new FontFace(family, data.slice(0));
  const loaded = await face.load();
  document.fonts.add(loaded);
}

export async function loadAndRegisterCustomFonts(): Promise<CustomFontRecord[]> {
  try {
    const db = await openFontDb();
    const entries = await new Promise<StoredFontEntry[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as StoredFontEntry[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();

    const loadedRecords: CustomFontRecord[] = [];
    for (const entry of entries) {
      try {
        await registerFontFace(entry.family, entry.data);
        loadedRecords.push({
          id: entry.id,
          label: entry.label,
          family: entry.family,
          value: entry.value,
          fileName: entry.fileName,
          createdAt: entry.createdAt,
        });
      } catch (err) {
        console.warn('[customFonts] Failed to register font:', entry.label, err);
      }
    }
    return loadedRecords.sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    console.warn('[customFonts] IndexedDB load skipped:', err);
    return [];
  }
}

export async function importCustomFontFile(file: File): Promise<CustomFontRecord> {
  const validExt = /\.(ttf|otf|woff2?)$/i;
  if (!validExt.test(file.name)) {
    throw new Error('Please choose a .ttf, .otf, or .woff2 font file.');
  }

  const buffer = await file.arrayBuffer();
  const label = cleanFontLabel(file.name);
  const id = generateId();
  const family = `QalamCustom_${id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)}`;
  const value = `'${family}', 'Noto Sans Arabic', Arial, sans-serif`;

  // Load via FontFace first so invalid font binaries fail loudly before saving
  await registerFontFace(family, buffer);

  const entry: StoredFontEntry = {
    id,
    label,
    family,
    value,
    fileName: file.name,
    createdAt: Date.now(),
    data: buffer,
  };

  const db = await openFontDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(entry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to store font offline.'));
  });
  db.close();

  return {
    id: entry.id,
    label: entry.label,
    family: entry.family,
    value: entry.value,
    fileName: entry.fileName,
    createdAt: entry.createdAt,
  };
}

export async function deleteCustomFont(id: string): Promise<void> {
  const db = await openFontDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
