export type UiLanguage = 'en' | 'ar';
export type ThemeMode = 'light' | 'dark';
export type TextDirection = 'ltr' | 'rtl';
export type PageSize = 'A4' | 'Letter';
export type PageOrientation = 'portrait' | 'landscape';
export type MarginPreset = 'normal' | 'narrow' | 'wide' | 'academic';
export type PaperTone = 'white' | 'ivory' | 'auto';
export type PageBorderStyle = 'solid' | 'dashed' | 'dotted' | 'double';
export type ToolbarTab = 'home' | 'insert' | 'layout';
export type SortOption = 'updated' | 'title' | 'words';
export type FilterOption = 'all' | 'rtl' | 'ltr';

export type ImageLayerMode = 'inline' | 'behind' | 'overlap' | 'front';
export type DrawingTool = 'pen' | 'highlighter' | 'eraser';

export interface PageBorderSettings {
  enabled: boolean;
  style: PageBorderStyle;
  widthPt: number;
  color: string;
  paddingMm: number;
}

export interface WatermarkSettings {
  enabled: boolean;
  text: string;
  color: string;
  opacity: number;
  fontSizePt: number;
  angle: number;
}

export interface DrawingPoint {
  x: number; // normalized 0..1 relative to page width
  y: number; // normalized 0..1 relative to page height
}

export interface DrawingStroke {
  id: string;
  pageIndex: number;
  tool: 'pen' | 'highlighter';
  color: string;
  width: number; // in SVG 1000-unit page width coordinates
  opacity: number;
  points: DrawingPoint[];
}

export interface DocumentSettings {
  direction: TextDirection;
  pageSize: PageSize;
  orientation: PageOrientation;
  margins: MarginPreset;
  lineSpacing: number;
  paragraphSpacingAfterPt: number;
  defaultFont: string;
  defaultFontSize: number;
  paperTone: PaperTone;
  pageBorder: PageBorderSettings;
  watermark: WatermarkSettings;
  showHeader: boolean;
  headerText: string;
  showFooter: boolean;
  footerText: string;
  showPageNumbers: boolean;
}

export interface WordDocument {
  id: string;
  title: string;
  content: string;
  settings: DocumentSettings;
  drawings?: DrawingStroke[];
  createdAt: number;
  updatedAt: number;
}

export interface TrashDocument extends WordDocument {
  deletedAt: number;
}

export interface DocumentVersion {
  id: string;
  createdAt: number;
  title: string;
  content: string;
  settings: DocumentSettings;
  drawings?: DrawingStroke[];
  label?: string;
}

export interface VaultItem {
  id: string;
  name: string;
  kind: 'stamp' | 'signature';
  dataUrl: string;
  createdAt: number;
}

export interface DocumentTemplate {
  id: string;
  nameEn: string;
  nameAr: string;
  descEn: string;
  descAr: string;
  category: 'blank' | 'business' | 'academic' | 'personal';
  direction: TextDirection;
  defaultFont: string;
  titleEn: string;
  titleAr: string;
  headerText?: string;
  footerText?: string;
  content: string;
}

export interface FontOption {
  label: string;
  value: string;
  script: 'latin' | 'arabic' | 'mono' | 'custom';
  group?: 'arabic' | 'office' | 'online_ar' | 'online_en' | 'custom';
  googleFamily?: string;
  familyName?: string;
  isOnline?: boolean;
}

export interface CustomFontRecord {
  id: string;
  label: string;
  family: string;
  value: string;
  fileName: string;
  createdAt: number;
}

export const DEFAULT_ARABIC_FONT =
  "'Noto Sans Arabic', Arial, 'Segoe UI', sans-serif";

export const DEFAULT_LATIN_FONT =
  "'Noto Sans Arabic', Arial, 'Segoe UI', sans-serif";

export const FONT_OPTIONS: FontOption[] = [
  // Offline-bundled Arabic & Calligraphy / Editorial styles
  {
    label: 'Noto Sans Arabic (Default)',
    value: "'Noto Sans Arabic', Arial, 'Segoe UI', sans-serif",
    script: 'arabic',
    group: 'arabic',
  },
  {
    label: 'Noto Naskh Arabic',
    value: "'Noto Naskh Arabic', 'Amiri', serif",
    script: 'arabic',
    group: 'arabic',
  },
  {
    label: 'Amiri (Naskh / Traditional)',
    value: "'Amiri', 'Noto Naskh Arabic', serif",
    script: 'arabic',
    group: 'arabic',
  },
  {
    label: 'Cairo (Simplified Arabic)',
    value: "'Cairo', 'Noto Sans Arabic', sans-serif",
    script: 'arabic',
    group: 'arabic',
  },
  {
    label: 'Tajawal',
    value: "'Tajawal', 'Noto Sans Arabic', sans-serif",
    script: 'arabic',
    group: 'arabic',
  },
  {
    label: 'IBM Plex Sans Arabic',
    value: "'IBM Plex Sans Arabic', 'Noto Sans Arabic', sans-serif",
    script: 'arabic',
    group: 'arabic',
  },
  {
    label: 'Lateef',
    value: "'Lateef', 'Amiri', serif",
    script: 'arabic',
    group: 'arabic',
  },
  {
    label: 'Markazi Text',
    value: "'Markazi Text', 'Amiri', serif",
    script: 'arabic',
    group: 'arabic',
  },
  {
    label: 'Aref Ruqaa (Ruqaa Style)',
    value: "'Aref Ruqaa', 'Amiri', serif",
    script: 'arabic',
    group: 'arabic',
  },
  {
    label: 'Reem Kufi (Kufi Style)',
    value: "'Reem Kufi', 'Cairo', 'Noto Sans Arabic', sans-serif",
    script: 'arabic',
    group: 'arabic',
  },
  {
    label: 'Scheherazade New',
    value: "'Scheherazade New', 'Amiri', serif",
    script: 'arabic',
    group: 'arabic',
  },

  // Classic Microsoft Word / Office slots (mapped to compatible offline equivalents unless imported)
  {
    label: 'Calibri (≈ Noto Sans Arabic)',
    value: "Calibri, 'Noto Sans Arabic', Arial, sans-serif",
    script: 'latin',
    group: 'office',
  },
  {
    label: 'Arial (≈ Noto Sans Arabic)',
    value: "Arial, 'Noto Sans Arabic', sans-serif",
    script: 'latin',
    group: 'office',
  },
  {
    label: 'Times New Roman (≈ Amiri)',
    value: "'Amiri', 'Noto Naskh Arabic', 'Times New Roman', serif",
    script: 'latin',
    group: 'office',
  },
  {
    label: 'Cambria (≈ Noto Naskh)',
    value: "Cambria, 'Noto Naskh Arabic', 'Amiri', serif",
    script: 'latin',
    group: 'office',
  },
  {
    label: 'Georgia (≈ Amiri)',
    value: "Georgia, 'Amiri', 'Noto Naskh Arabic', serif",
    script: 'latin',
    group: 'office',
  },
  {
    label: 'Garamond (≈ Amiri)',
    value: "Garamond, 'Amiri', 'Noto Naskh Arabic', serif",
    script: 'latin',
    group: 'office',
  },
  {
    label: 'Tahoma (≈ Noto Sans Arabic)',
    value: "Tahoma, 'Segoe UI', 'Noto Sans Arabic', sans-serif",
    script: 'latin',
    group: 'office',
  },
  {
    label: 'Trebuchet MS (≈ Noto Sans)',
    value: "'Trebuchet MS', 'Noto Sans Arabic', Arial, sans-serif",
    script: 'latin',
    group: 'office',
  },
  {
    label: 'Verdana (≈ Noto Sans Arabic)',
    value: "Verdana, 'Noto Sans Arabic', sans-serif",
    script: 'latin',
    group: 'office',
  },
  {
    label: 'Courier New',
    value: "'Courier New', 'JetBrains Mono', monospace",
    script: 'mono',
    group: 'office',
  },
  {
    label: 'Consolas',
    value: "Consolas, 'Courier New', 'JetBrains Mono', monospace",
    script: 'mono',
    group: 'office',
  },
];

export const MARGIN_PRESETS: Record<MarginPreset, { top: number; right: number; bottom: number; left: number }> = {
  normal: { top: 24, right: 24, bottom: 24, left: 24 },
  narrow: { top: 13, right: 13, bottom: 13, left: 13 },
  wide: { top: 30, right: 36, bottom: 30, left: 36 },
  academic: { top: 25, right: 25, bottom: 25, left: 32 },
};

export const PAGE_DIMENSIONS_MM: Record<PageSize, { width: number; height: number }> = {
  A4: { width: 210, height: 297 },
  Letter: { width: 215.9, height: 279.4 },
};

export type AiAction =
  | 'proofread'
  | 'rewrite_formal'
  | 'summarize'
  | 'translate_ar'
  | 'translate_en'
  | 'tashkeel'
  | 'expand'
  | 'custom';

export const DEFAULT_PAGE_BORDER: PageBorderSettings = {
  enabled: false,
  style: 'solid',
  widthPt: 2,
  color: '#1e3a8a',
  paddingMm: 10,
};

export const DEFAULT_WATERMARK: WatermarkSettings = {
  enabled: false,
  text: 'CONFIDENTIAL',
  color: '#64748b',
  opacity: 0.14,
  fontSizePt: 56,
  angle: -40,
};

export const DEFAULT_SETTINGS: DocumentSettings = {
  direction: 'ltr',
  pageSize: 'A4',
  orientation: 'portrait',
  margins: 'normal',
  lineSpacing: 1.5,
  paragraphSpacingAfterPt: 8,
  defaultFont: DEFAULT_ARABIC_FONT,
  defaultFontSize: 15,
  paperTone: 'white',
  pageBorder: { ...DEFAULT_PAGE_BORDER },
  watermark: { ...DEFAULT_WATERMARK },
  showHeader: false,
  headerText: '',
  showFooter: true,
  footerText: '',
  showPageNumbers: true,
};
