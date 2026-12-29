import type { FontOption } from '../types';

const ONLINE_DB_NAME = 'qalam_online_fonts_db';
const ONLINE_DB_VERSION = 1;
const ONLINE_STORE = 'cached_fonts';

export interface CachedFontSubset {
  family: string;
  weight: string;
  style: string;
  unicodeRange?: string;
  data: ArrayBuffer;
}

interface StoredOnlineFont {
  id: string; // matches googleFamily
  familyName: string;
  subsets: CachedFontSubset[];
  cachedAt: number;
}

export const ONLINE_FONT_OPTIONS: FontOption[] = [
  // Downloadable Arabic Fonts (Google Fonts cached into IndexedDB for offline use)
  {
    label: 'Almarai',
    value: "'Almarai', 'Noto Sans Arabic', sans-serif",
    script: 'arabic',
    group: 'online_ar',
    googleFamily: 'Almarai',
    familyName: 'Almarai',
    isOnline: true,
  },
  {
    label: 'Changa',
    value: "'Changa', 'Noto Sans Arabic', sans-serif",
    script: 'arabic',
    group: 'online_ar',
    googleFamily: 'Changa',
    familyName: 'Changa',
    isOnline: true,
  },
  {
    label: 'El Messiri',
    value: "'El Messiri', 'Amiri', serif",
    script: 'arabic',
    group: 'online_ar',
    googleFamily: 'El+Messiri',
    familyName: 'El Messiri',
    isOnline: true,
  },
  {
    label: 'Readex Pro',
    value: "'Readex Pro', 'Noto Sans Arabic', sans-serif",
    script: 'arabic',
    group: 'online_ar',
    googleFamily: 'Readex+Pro',
    familyName: 'Readex Pro',
    isOnline: true,
  },
  {
    label: 'Vazirmatn',
    value: "'Vazirmatn', 'Noto Sans Arabic', sans-serif",
    script: 'arabic',
    group: 'online_ar',
    googleFamily: 'Vazirmatn',
    familyName: 'Vazirmatn',
    isOnline: true,
  },
  {
    label: 'Rubik',
    value: "'Rubik', 'Noto Sans Arabic', sans-serif",
    script: 'arabic',
    group: 'online_ar',
    googleFamily: 'Rubik',
    familyName: 'Rubik',
    isOnline: true,
  },
  {
    label: 'Harmattan',
    value: "'Harmattan', 'Noto Naskh Arabic', sans-serif",
    script: 'arabic',
    group: 'online_ar',
    googleFamily: 'Harmattan',
    familyName: 'Harmattan',
    isOnline: true,
  },
  {
    label: 'Mada',
    value: "'Mada', 'Noto Sans Arabic', sans-serif",
    script: 'arabic',
    group: 'online_ar',
    googleFamily: 'Mada',
    familyName: 'Mada',
    isOnline: true,
  },
  {
    label: 'Lalezar',
    value: "'Lalezar', 'Cairo', sans-serif",
    script: 'arabic',
    group: 'online_ar',
    googleFamily: 'Lalezar',
    familyName: 'Lalezar',
    isOnline: true,
  },
  {
    label: 'Mirza',
    value: "'Mirza', 'Amiri', serif",
    script: 'arabic',
    group: 'online_ar',
    googleFamily: 'Mirza',
    familyName: 'Mirza',
    isOnline: true,
  },
  {
    label: 'Katibeh',
    value: "'Katibeh', 'Amiri', serif",
    script: 'arabic',
    group: 'online_ar',
    googleFamily: 'Katibeh',
    familyName: 'Katibeh',
    isOnline: true,
  },
  {
    label: 'Rakkas',
    value: "'Rakkas', 'Amiri', serif",
    script: 'arabic',
    group: 'online_ar',
    googleFamily: 'Rakkas',
    familyName: 'Rakkas',
    isOnline: true,
  },
  {
    label: 'Baloo Bhaijaan 2',
    value: "'Baloo Bhaijaan 2', 'Cairo', sans-serif",
    script: 'arabic',
    group: 'online_ar',
    googleFamily: 'Baloo+Bhaijaan+2',
    familyName: 'Baloo Bhaijaan 2',
    isOnline: true,
  },
  {
    label: 'Kufam',
    value: "'Kufam', 'Reem Kufi', sans-serif",
    script: 'arabic',
    group: 'online_ar',
    googleFamily: 'Kufam',
    familyName: 'Kufam',
    isOnline: true,
  },
  {
    label: 'Lemonada',
    value: "'Lemonada', 'Tajawal', sans-serif",
    script: 'arabic',
    group: 'online_ar',
    googleFamily: 'Lemonada',
    familyName: 'Lemonada',
    isOnline: true,
  },
  {
    label: 'Marhey',
    value: "'Marhey', 'Cairo', sans-serif",
    script: 'arabic',
    group: 'online_ar',
    googleFamily: 'Marhey',
    familyName: 'Marhey',
    isOnline: true,
  },
  {
    label: 'Gulzar',
    value: "'Gulzar', 'Amiri', serif",
    script: 'arabic',
    group: 'online_ar',
    googleFamily: 'Gulzar',
    familyName: 'Gulzar',
    isOnline: true,
  },

  // Downloadable English / Latin Fonts
  {
    label: 'Inter',
    value: "'Inter', 'Noto Sans Arabic', Arial, sans-serif",
    script: 'latin',
    group: 'online_en',
    googleFamily: 'Inter',
    familyName: 'Inter',
    isOnline: true,
  },
  {
    label: 'Roboto',
    value: "'Roboto', 'Noto Sans Arabic', Arial, sans-serif",
    script: 'latin',
    group: 'online_en',
    googleFamily: 'Roboto',
    familyName: 'Roboto',
    isOnline: true,
  },
  {
    label: 'Open Sans',
    value: "'Open Sans', 'Noto Sans Arabic', Arial, sans-serif",
    script: 'latin',
    group: 'online_en',
    googleFamily: 'Open+Sans',
    familyName: 'Open Sans',
    isOnline: true,
  },
  {
    label: 'Lato',
    value: "'Lato', 'Noto Sans Arabic', Arial, sans-serif",
    script: 'latin',
    group: 'online_en',
    googleFamily: 'Lato',
    familyName: 'Lato',
    isOnline: true,
  },
  {
    label: 'Poppins',
    value: "'Poppins', 'Noto Sans Arabic', sans-serif",
    script: 'latin',
    group: 'online_en',
    googleFamily: 'Poppins',
    familyName: 'Poppins',
    isOnline: true,
  },
  {
    label: 'Montserrat',
    value: "'Montserrat', 'Noto Sans Arabic', sans-serif",
    script: 'latin',
    group: 'online_en',
    googleFamily: 'Montserrat',
    familyName: 'Montserrat',
    isOnline: true,
  },
  {
    label: 'Nunito',
    value: "'Nunito', 'Noto Sans Arabic', sans-serif",
    script: 'latin',
    group: 'online_en',
    googleFamily: 'Nunito',
    familyName: 'Nunito',
    isOnline: true,
  },
  {
    label: 'Merriweather',
    value: "'Merriweather', 'Amiri', Georgia, serif",
    script: 'latin',
    group: 'online_en',
    googleFamily: 'Merriweather',
    familyName: 'Merriweather',
    isOnline: true,
  },
  {
    label: 'Playfair Display',
    value: "'Playfair Display', 'Amiri', Georgia, serif",
    script: 'latin',
    group: 'online_en',
    googleFamily: 'Playfair+Display',
    familyName: 'Playfair Display',
    isOnline: true,
  },
  {
    label: 'Lora',
    value: "'Lora', 'Amiri', Georgia, serif",
    script: 'latin',
    group: 'online_en',
    googleFamily: 'Lora',
    familyName: 'Lora',
    isOnline: true,
  },
  {
    label: 'Source Serif 4',
    value: "'Source Serif 4', 'Amiri', Georgia, serif",
    script: 'latin',
    group: 'online_en',
    googleFamily: 'Source+Serif+4',
    familyName: 'Source Serif 4',
    isOnline: true,
  },
  {
    label: 'JetBrains Mono',
    value: "'JetBrains Mono', 'Courier New', monospace",
    script: 'mono',
    group: 'online_en',
    googleFamily: 'JetBrains+Mono',
    familyName: 'JetBrains Mono',
    isOnline: true,
  },
];

function openOnlineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(ONLINE_DB_NAME, ONLINE_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(ONLINE_STORE)) {
        db.createObjectStore(ONLINE_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open online fonts cache'));
  });
}

async function registerSubsets(subsets: CachedFontSubset[]): Promise<void> {
  if (typeof FontFace === 'undefined' || !document.fonts) return;
  for (const s of subsets) {
    try {
      const face = new FontFace(s.family, s.data.slice(0), {
        weight: s.weight || '400',
        style: s.style || 'normal',
        ...(s.unicodeRange ? { unicodeRange: s.unicodeRange } : {}),
      });
      const loaded = await face.load();
      document.fonts.add(loaded);
    } catch {
      // Skip unsupported subset silently
    }
  }
}

export async function loadCachedOnlineFonts(): Promise<string[]> {
  try {
    const db = await openOnlineDb();
    const entries = await new Promise<StoredOnlineFont[]>((resolve, reject) => {
      const tx = db.transaction(ONLINE_STORE, 'readonly');
      const req = tx.objectStore(ONLINE_STORE).getAll();
      req.onsuccess = () => resolve((req.result as StoredOnlineFont[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();

    const cachedIds: string[] = [];
    for (const entry of entries) {
      await registerSubsets(entry.subsets);
      cachedIds.push(entry.id);
    }
    return cachedIds;
  } catch {
    return [];
  }
}

interface ParsedFaceRule {
  weight: string;
  style: string;
  url: string;
  unicodeRange?: string;
}

function parseGoogleFontCss(cssText: string): ParsedFaceRule[] {
  const blocks = cssText.match(/@font-face\s*\{[^}]+\}/g) || [];
  const rules: ParsedFaceRule[] = [];
  for (const block of blocks) {
    const urlMatch = block.match(/src:\s*url\(([^)]+)\)\s*format\(['"]woff2['"]\)/i)
      || block.match(/url\((https?:\/\/[^)]+)\)/i);
    if (!urlMatch) continue;
    const url = urlMatch[1].replace(/['"]/g, '').trim();
    const weightMatch = block.match(/font-weight:\s*([^;]+);/i);
    const styleMatch = block.match(/font-style:\s*([^;]+);/i);
    const rangeMatch = block.match(/unicode-range:\s*([^;]+);/i);
    rules.push({
      weight: weightMatch ? weightMatch[1].trim() : '400',
      style: styleMatch ? styleMatch[1].trim() : 'normal',
      url,
      unicodeRange: rangeMatch ? rangeMatch[1].trim() : undefined,
    });
  }
  return rules;
}

export async function downloadAndCacheOnlineFont(option: FontOption): Promise<string> {
  if (!option.googleFamily || !option.familyName) {
    throw new Error('Not a downloadable font.');
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('OFFLINE');
  }

  // Try 400;700 first; fall back to single default weight (for display fonts like Lalezar/Rakkas/Gulzar)
  const urls = [
    `https://fonts.googleapis.com/css2?family=${option.googleFamily}:wght@400;700&display=swap`,
    `https://fonts.googleapis.com/css2?family=${option.googleFamily}&display=swap`,
  ];

  let cssText = '';
  for (const url of urls) {
    const res = await fetch(url);
    if (res.ok) {
      cssText = await res.text();
      break;
    }
  }
  if (!cssText) {
    throw new Error('FETCH_FAILED');
  }

  const parsedRules = parseGoogleFontCss(cssText);
  if (parsedRules.length === 0) {
    throw new Error('PARSE_FAILED');
  }

  // Keep Arabic + Latin subsets (avoid downloading unused Cyrillic/Greek/Vietnamese subsets to stay fast & light)
  const filtered = parsedRules.filter((r) => {
    if (!r.unicodeRange) return true;
    const range = r.unicodeRange.toLowerCase();
    return (
      range.includes('0600') || // Arabic
      range.includes('06ff') ||
      range.includes('fb50') || // Arabic Presentation Forms
      range.includes('fe70') ||
      range.includes('0000-00ff') || // Basic Latin
      range.includes('0020-007f') ||
      range.includes('0100-02') // Latin-Ext
    );
  });
  const toDownload = filtered.length > 0 ? filtered : parsedRules.slice(0, 4);

  const subsets: CachedFontSubset[] = [];
  for (const rule of toDownload) {
    const fontRes = await fetch(rule.url);
    if (!fontRes.ok) continue;
    const buf = await fontRes.arrayBuffer();
    subsets.push({
      family: option.familyName,
      weight: rule.weight,
      style: rule.style,
      unicodeRange: rule.unicodeRange,
      data: buf,
    });
  }

  if (subsets.length === 0) {
    throw new Error('DOWNLOAD_FAILED');
  }

  await registerSubsets(subsets);

  const entry: StoredOnlineFont = {
    id: option.googleFamily,
    familyName: option.familyName,
    subsets,
    cachedAt: Date.now(),
  };

  try {
    const db = await openOnlineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ONLINE_STORE, 'readwrite');
      tx.objectStore(ONLINE_STORE).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Font is still active in-memory for this session even if storage quota is full
  }

  return option.googleFamily;
}
